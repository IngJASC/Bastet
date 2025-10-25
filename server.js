// backend/server.js
import express from "express";
import cors from "cors";
import bcrypt from "bcrypt";
import fetch from "node-fetch";            // Para reenviar mensajes al bot Bastet (puerto 3030)
import { db } from "./db.js";              // Conexión MySQL (mysql2/promise)

const app = express();

/* ----------------------------- Middlewares ----------------------------- */
app.use(express.json());

app.use(
  cors({
    origin: "http://localhost:5173",
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type"],
    optionsSuccessStatus: 200,
  })
);

/* ------------------------ Utilidades de soporte ------------------------ */
async function recalcPedidoTotal(pedidoId) {
  const [[row]] = await db.execute(
    "SELECT COALESCE(SUM(subtotal),0) AS total FROM pedido_detalles WHERE pedido_id=?",
    [pedidoId]
  );
  const total = Number(row?.total || 0);
  await db.execute("UPDATE pedidos SET total=? WHERE id=?", [total, pedidoId]);
  return total;
}

/* ----------------------------- Auth (usuarios) ----------------------------- */
// Registro
app.post("/register", async (req, res) => {
  const { nombre, correo, contrasena } = req.body;
  if (!nombre || !correo || !contrasena) {
    return res.status(400).json({ error: "Faltan campos requeridos" });
  }
  try {
    const hashed = await bcrypt.hash(contrasena, 10);
    await db.execute(
      "INSERT INTO usuarios (nombre, correo, contrasena, rol) VALUES (?, ?, ?, ?)",
      [nombre, correo, hashed, "cliente"]
    );
    res.json({ success: true, message: "Usuario registrado correctamente" });
  } catch (err) {
    console.error("❌ /register:", err);
    res.status(500).json({ error: "Error al registrar usuario" });
  }
});

// Login
app.post("/login", async (req, res) => {
  const { correo, contrasena } = req.body;
  if (!correo || !contrasena) return res.status(400).json({ error: "Datos incompletos" });

  try {
    const [[user]] = await db.execute("SELECT * FROM usuarios WHERE correo = ?", [correo]);
    if (!user) return res.status(401).json({ error: "Usuario no encontrado" });

    const ok = await bcrypt.compare(contrasena, user.contrasena);
    if (!ok) return res.status(401).json({ error: "Contraseña incorrecta" });

    res.json({ success: true, usuario: user });
  } catch (err) {
    console.error("❌ /login:", err);
    res.status(500).json({ error: "Error interno del servidor" });
  }
});

/* ----------------------------- Menú público ----------------------------- */
app.get("/menu", async (_req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT id, nombre, descripcion, precio, disponible
       FROM productos
       WHERE disponible = 1
       ORDER BY id DESC`
    );

    res.json({
      success: true,
      menu: rows.map((p) => ({
        id: p.id,
        nombre: p.nombre,
        descripcion: p.descripcion,
        precio: Number(p.precio),
        disponible: !!p.disponible,
        categoria: "Sin categoría",
      })),
    });
  } catch (err) {
    console.error("❌ /menu:", err);
    res.status(500).json({ error: "No se pudo cargar el menú." });
  }
});

/* ----------------------------- Admin: Productos ----------------------------- */
// Listar
app.get("/admin/productos", async (_req, res) => {
  try {
    const [rows] = await db.execute(
      "SELECT id, nombre, descripcion, precio, disponible FROM productos ORDER BY id DESC"
    );
    res.json({ success: true, productos: rows });
  } catch (err) {
    console.error("❌ GET /admin/productos:", err);
    res.status(500).json({ error: "Error al cargar productos" });
  }
});

// Crear
app.post("/admin/productos", async (req, res) => {
  const { nombre, descripcion, precio, disponible } = req.body;
  if (!nombre || precio == null) {
    return res.status(400).json({ error: "Nombre y precio son obligatorios" });
  }
  try {
    await db.execute(
      "INSERT INTO productos (nombre, descripcion, precio, disponible) VALUES (?, ?, ?, ?)",
      [nombre, descripcion || "", Number(precio), disponible ? 1 : 0]
    );
    res.json({ success: true });
  } catch (err) {
    console.error("❌ POST /admin/productos:", err);
    res.status(500).json({ error: "No se pudo crear el producto" });
  }
});

// Editar
app.put("/admin/productos/:id", async (req, res) => {
  const { id } = req.params;
  const { nombre, descripcion, precio, disponible } = req.body;
  try {
    await db.execute(
      "UPDATE productos SET nombre=?, descripcion=?, precio=?, disponible=? WHERE id=?",
      [nombre, descripcion || "", Number(precio), disponible ? 1 : 0, id]
    );
    res.json({ success: true });
  } catch (err) {
    console.error("❌ PUT /admin/productos/:id:", err);
    res.status(500).json({ error: "No se pudo actualizar el producto" });
  }
});

// Eliminar
app.delete("/admin/productos/:id", async (req, res) => {
  try {
    await db.execute("DELETE FROM productos WHERE id=?", [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    console.error("❌ DELETE /admin/productos/:id:", err);
    res.status(500).json({ error: "No se pudo eliminar producto" });
  }
});

/* ----------------------------- Carrito / Pedidos ----------------------------- */
// Obtener carrito pendiente
app.get("/cart/:usuarioId", async (req, res) => {
  const { usuarioId } = req.params;
  try {
    const [[pedido]] = await db.execute(
      "SELECT id, total FROM pedidos WHERE usuario_id=? AND estado='pendiente' LIMIT 1",
      [usuarioId]
    );

    if (!pedido) return res.json({ pedidoId: null, items: [], total: 0 });

    const [items] = await db.execute(
      `SELECT pd.id AS detalleId, pr.nombre, pr.precio, pd.cantidad, pd.subtotal
       FROM pedido_detalles pd
       JOIN productos pr ON pr.id = pd.producto_id
       WHERE pd.pedido_id = ?
       ORDER BY pd.id ASC`,
      [pedido.id]
    );

    res.json({ pedidoId: pedido.id, total: Number(pedido.total), items });
  } catch (err) {
    console.error("❌ GET /cart/:usuarioId:", err);
    res.status(500).json({ error: "Error cargando carrito" });
  }
});

// Agregar producto al carrito
app.post("/cart/add", async (req, res) => {
  const { usuarioId, productoId, cantidad } = req.body;
  if (!usuarioId || !productoId || !cantidad) {
    return res.status(400).json({ error: "Datos incompletos" });
  }

  try {
    // Buscar o crear pedido pendiente
    let pedidoId;
    const [[pedido]] = await db.execute(
      "SELECT id FROM pedidos WHERE usuario_id=? AND estado='pendiente' LIMIT 1",
      [usuarioId]
    );
    if (!pedido) {
      const [nuevo] = await db.execute(
        "INSERT INTO pedidos (usuario_id, total, estado) VALUES (?, 0, 'pendiente')",
        [usuarioId]
      );
      pedidoId = nuevo.insertId;
    } else {
      pedidoId = pedido.id;
    }

    // Agregar/actualizar detalle
    const [[exist]] = await db.execute(
      "SELECT id, cantidad FROM pedido_detalles WHERE pedido_id=? AND producto_id=? LIMIT 1",
      [pedidoId, productoId]
    );

    if (!exist) {
      await db.execute(
        `INSERT INTO pedido_detalles (pedido_id, producto_id, cantidad, subtotal)
         VALUES (?, ?, ?, ? * (SELECT precio FROM productos WHERE id = ?))`,
        [pedidoId, productoId, cantidad, cantidad, productoId]
      );
    } else {
      const nueva = Number(exist.cantidad) + Number(cantidad);
      await db.execute(
        `UPDATE pedido_detalles
         SET cantidad = ?, subtotal = ? * (SELECT precio FROM productos WHERE id = producto_id)
         WHERE id = ?`,
        [nueva, nueva, exist.id]
      );
    }

    await recalcPedidoTotal(pedidoId);
    res.json({ success: true });
  } catch (err) {
    console.error("❌ POST /cart/add:", err);
    res.status(500).json({ error: "Error agregando producto" });
  }
});

// Actualizar cantidad
app.put("/cart/update", async (req, res) => {
  const { detalleId, cantidad } = req.body;
  if (!detalleId || Number(cantidad) < 1) {
    return res.status(400).json({ error: "Cantidad inválida" });
  }
  try {
    await db.execute(
      `UPDATE pedido_detalles
       SET cantidad=?, subtotal=? * (SELECT precio FROM productos WHERE id = producto_id)
       WHERE id=?`,
      [cantidad, cantidad, detalleId]
    );

    const [[row]] = await db.execute(
      "SELECT pedido_id FROM pedido_detalles WHERE id=?",
      [detalleId]
    );
    if (row?.pedido_id) await recalcPedidoTotal(row.pedido_id);

    res.json({ success: true });
  } catch (err) {
    console.error("❌ PUT /cart/update:", err);
    res.status(500).json({ error: "Error actualizando cantidad" });
  }
});

// Eliminar item del carrito
app.delete("/cart/remove/:detalleId", async (req, res) => {
  const { detalleId } = req.params;
  try {
    const [[row]] = await db.execute(
      "SELECT pedido_id FROM pedido_detalles WHERE id=?",
      [detalleId]
    );
    await db.execute("DELETE FROM pedido_detalles WHERE id=?", [detalleId]);
    if (row?.pedido_id) await recalcPedidoTotal(row.pedido_id);
    res.json({ success: true });
  } catch (err) {
    console.error("❌ DELETE /cart/remove/:detalleId:", err);
    res.status(500).json({ error: "Error eliminando item" });
  }
});

// Vaciar carrito
app.delete("/cart/clear/:usuarioId", async (req, res) => {
  const { usuarioId } = req.params;
  try {
    const [[pedido]] = await db.execute(
      "SELECT id FROM pedidos WHERE usuario_id=? AND estado='pendiente' LIMIT 1",
      [usuarioId]
    );
    if (!pedido?.id) return res.json({ success: true });

    await db.execute("DELETE FROM pedido_detalles WHERE pedido_id=?", [pedido.id]);
    await db.execute("UPDATE pedidos SET total=0 WHERE id=?", [pedido.id]);

    res.json({ success: true });
  } catch (err) {
    console.error("❌ DELETE /cart/clear/:usuarioId:", err);
    res.status(500).json({ error: "Error al limpiar carrito" });
  }
});

// Confirmar pedido
app.post("/cart/confirm", async (req, res) => {
  const { usuarioId } = req.body;
  if (!usuarioId) return res.status(400).json({ error: "usuarioId requerido" });

  try {
    const [[pedido]] = await db.execute(
      "SELECT id FROM pedidos WHERE usuario_id=? AND estado='pendiente' LIMIT 1",
      [usuarioId]
    );
    if (!pedido?.id) return res.status(404).json({ error: "No hay pedido pendiente" });

    await recalcPedidoTotal(pedido.id);
    await db.execute("UPDATE pedidos SET estado='confirmado' WHERE id=?", [pedido.id]);

    res.json({ success: true, message: "Pedido confirmado" });
  } catch (err) {
    console.error("❌ POST /cart/confirm:", err);
    res.status(500).json({ error: "No se pudo confirmar pedido" });
  }
});

/* ----------------------------- Chat + Historial ----------------------------- */
// Enviar mensaje a Bastet y guardar ambos mensajes
app.post("/chat", async (req, res) => {
  const { mensaje, chatId, usuarioId } = req.body;
  try {
    const r = await fetch("http://localhost:3030/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mensaje, chatId, usuarioId }),
    });
    const data = await r.json();
    const respuesta = data?.respuesta || "No obtuve respuesta de Bastet.";

    await db.execute(
      "INSERT INTO chat_mensajes (chat_id, usuario_id, remitente, mensaje) VALUES (?, ?, 'usuario', ?)",
      [chatId, usuarioId || null, mensaje]
    );
    await db.execute(
      "INSERT INTO chat_mensajes (chat_id, usuario_id, remitente, mensaje) VALUES (?, ?, 'bastet', ?)",
      [chatId, usuarioId || null, respuesta]
    );

    res.json({ respuesta });
  } catch (err) {
    console.error("❌ POST /chat:", err);
    res.status(500).json({ error: "No se pudo obtener respuesta del servidor de IA." });
  }
});

// Historial de chat
app.get("/chat/:chatId", async (req, res) => {
  try {
    const [rows] = await db.execute(
      "SELECT remitente, mensaje, fecha_envio FROM chat_mensajes WHERE chat_id=? ORDER BY fecha_envio ASC",
      [req.params.chatId]
    );
    res.json({ success: true, mensajes: rows });
  } catch (err) {
    console.error("❌ GET /chat/:chatId:", err);
    res.status(500).json({ error: "No se pudo cargar el historial" });
  }
});

// Borrar historial de chat
app.delete("/chat/:chatId", async (req, res) => {
  try {
    await db.execute("DELETE FROM chat_mensajes WHERE chat_id=?", [req.params.chatId]);
    res.json({ success: true });
  } catch (err) {
    console.error("❌ DELETE /chat/:chatId:", err);
    res.status(500).json({ error: "No se pudo borrar el chat" });
  }
});

/* ----------------------------- Seguimiento / Historial / Recompensas ----------------------------- */
// Seguimiento (todos los pedidos del usuario)
app.get("/track/:usuarioId", async (req, res) => {
  try {
    const [orders] = await db.execute(
      `SELECT id, total, estado, fecha_pedido
       FROM pedidos
       WHERE usuario_id = ?
       ORDER BY fecha_pedido DESC`,
      [req.params.usuarioId]
    );
    res.json({ success: true, orders });
  } catch (err) {
    console.error("❌ GET /track/:usuarioId:", err);
    res.status(500).json({ error: "No se pudo cargar el seguimiento" });
  }
});

// Historial (entregados/cancelados)
app.get("/history/:usuarioId", async (req, res) => {
  try {
    const [orders] = await db.execute(
      `SELECT id, total, estado, fecha_pedido
       FROM pedidos
       WHERE usuario_id = ?
       AND estado IN ('entregado', 'cancelado')
       ORDER BY fecha_pedido DESC`,
      [req.params.usuarioId]
    );
    res.json({ success: true, orders });
  } catch (err) {
    console.error("❌ GET /history/:usuarioId:", err);
    res.status(500).json({ error: "No se pudo cargar el historial" });
  }
});

// Recompensas (suma de totales redondeados de pedidos entregados)
app.get("/rewards/:usuarioId", async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT total, fecha_pedido
       FROM pedidos
       WHERE usuario_id=? AND estado='entregado'
       ORDER BY fecha_pedido DESC`,
      [req.params.usuarioId]
    );
    const points = rows.reduce((acc, p) => acc + Math.round(Number(p.total || 0)), 0);
    res.json({
      success: true,
      points,
      history: rows.map((p) => ({
        type: "Compra",
        delta: Math.round(Number(p.total || 0)),
        note: "Pedido entregado",
        date: new Date(p.fecha_pedido).toLocaleDateString(),
      })),
    });
  } catch (err) {
    console.error("❌ GET /rewards/:usuarioId:", err);
    res.status(500).json({ error: "Error al cargar recompensas" });
  }
});

/* ----------------------------- Panel Admin: Pedidos ----------------------------- */
// Listado de pedidos
app.get("/pedidos", async (_req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT p.id, u.nombre AS cliente, p.estado, p.total, p.fecha_pedido
       FROM pedidos p
       LEFT JOIN usuarios u ON u.id = p.usuario_id
       ORDER BY p.fecha_pedido DESC`
    );
    res.json({ success: true, pedidos: rows });
  } catch (err) {
    console.error("❌ GET /pedidos:", err);
    res.status(500).json({ error: "Error al obtener pedidos" });
  }
});

// Detalles de un pedido
app.get("/pedidos/:id", async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT pr.nombre, pd.cantidad, pd.subtotal
       FROM pedido_detalles pd
       INNER JOIN productos pr ON pr.id = pd.producto_id
       WHERE pd.pedido_id = ?`,
      [req.params.id]
    );
    res.json({ success: true, items: rows });
  } catch (err) {
    console.error("❌ GET /pedidos/:id:", err);
    res.status(500).json({ error: "Error al obtener detalles" });
  }
});

// Actualizar estado del pedido
app.put("/pedidos/:id/estado", async (req, res) => {
  const { estado } = req.body;
  const valid = ["pendiente", "preparando", "listo", "entregado", "cancelado"];
  if (!valid.includes(estado)) {
    return res.status(400).json({ error: "Estado inválido" });
  }
  try {
    await db.execute("UPDATE pedidos SET estado=? WHERE id=?", [estado, req.params.id]);
    res.json({ success: true, message: "Estado actualizado" });
  } catch (err) {
    console.error("❌ PUT /pedidos/:id/estado:", err);
    res.status(500).json({ error: "Error al actualizar estado" });
  }
});

/* ----------------------------- Healthcheck ----------------------------- */
app.get("/health", (_req, res) => res.json({ ok: true }));

/* ----------------------------- Servidor ----------------------------- */
app.listen(3001, () => {
  console.log("✅ Servidor backend corriendo en http://localhost:3001");
});
