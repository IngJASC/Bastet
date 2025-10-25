// -----------------------------
// 🔧 CONFIGURACIÓN INICIAL
// -----------------------------
import express from "express";
import bodyParser from "body-parser";
import mysql from "mysql2/promise";
import OpenAI from "openai";
import dotenv from "dotenv";
import { SerialPort } from "serialport";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, ".env") });

const app = express();
const PORT = 3030;
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: false }));

// -----------------------------
// 🗄️ CONEXIÓN A LA BASE DE DATOS
// -----------------------------
const dbPool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "1234",
  database: process.env.DB_NAME || "restaurante_bastet",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

// -----------------------------
// 🤖 OPENAI CONFIG
// -----------------------------
if (!process.env.OPENAI_API_KEY) {
  console.error("❌ Falta la variable OPENAI_API_KEY en .env");
  process.exit(1);
}

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// -----------------------------
// 🔌 Conexión con Arduino (serial)
// Variables configurables desde BASTETOPENAI/.env o desde el entorno
// ARDUINO_PORT ejemplo: COM3 (Windows) o /dev/ttyUSB0 (Linux)
const ARDUINO_PORT = process.env.ARDUINO_PORT || "COM3";
const ARDUINO_BAUD = Number(process.env.ARDUINO_BAUD || 9600);
let arduinoPort = null;

try {
  arduinoPort = new SerialPort({ path: ARDUINO_PORT, baudRate: ARDUINO_BAUD });
  arduinoPort.on("open", () =>
    console.log(`🔌 Puerto serie abierto: ${ARDUINO_PORT} @ ${ARDUINO_BAUD}`)
  );
  arduinoPort.on("error", (err) =>
    console.error("❌ Error en puerto serie Arduino:", err?.message || err)
  );
} catch (err) {
  console.error("❌ No se pudo inicializar el puerto serie:", err?.message || err);
}

function sendOrderToArduino(orderNumber) {
  if (!arduinoPort) {
    console.log("⚠️ Puerto Arduino no inicializado — no se envía el número de orden");
    return;
  }

  const payload = `ORDER:${orderNumber}\n`;
  arduinoPort.write(payload, (err) => {
    if (err) console.error("❌ Error al enviar a Arduino:", err.message || err);
    else console.log("📤 Enviado a Arduino:", payload.trim());
  });
}

// -----------------------------
// 🍽️ CARGAR MENÚ DESDE LA BASE
// -----------------------------
let menuCache = "";

async function cargarMenu() {
  try {
    const [rows] = await dbPool.execute(
      "SELECT nombre, precio, descripcion FROM productos WHERE disponible = TRUE"
    );

    menuCache = rows
      .map(
        (p) =>
          `• ${p.nombre} - Q${parseFloat(p.precio).toFixed(2)}${
            p.descripcion ? " | " + p.descripcion : ""
          }`
      )
      .join("\n");

    console.log("✅ Menú cargado:", rows.length, "productos");
  } catch (err) {
    console.error("❌ Error al cargar el menú:", err);
  }
}

// -----------------------------
// 🧠 BASTET IA
// -----------------------------
async function obtenerRespuestaIA(mensajeUsuario, estadoActual, pedidoActualTexto) {
  const promptBase = `
Eres Bastet, asistente de pedidos de un restaurante.
⚠️ SOLO puedes usar productos del menú siguiente:

MENÚ:
${menuCache || "(vacío)"}

Tu respuesta SIEMPRE debe ser un JSON así:
{
  "respuesta": "Texto para el usuario",
  "nuevo_estado": "general | tomando_pedido | confirmando_pedido | finalizado",
  "accion": {
    "tipo": "AGREGAR | MODIFICAR | ELIMINAR | FINALIZAR_PEDIDO | CANCELAR_PEDIDO",
    "items": [{ "nombre_producto": "Nombre exacto del menú", "cantidad": 1 }]
  }
}

Pedido actual: ${pedidoActualTexto || "(vacío)"}
Estado actual: ${estadoActual}
`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: promptBase },
        { role: "user", content: mensajeUsuario },
      ],
      response_format: { type: "json_object" },
    });

    return JSON.parse(completion.choices[0].message.content);
  } catch (err) {
    console.log("⚠️ Error IA:", err.message);
    return {
      respuesta: "Lo siento, hubo un problema procesando tu pedido 😕",
      nuevo_estado: estadoActual,
    };
  }
}

// -----------------------------
// 💬 CHAT ROUTE
// -----------------------------
app.post("/chat", async (req, res) => {
  const { mensaje, chatId, usuarioId } = req.body;
  if (!mensaje || !chatId)
    return res.status(400).json({ error: "Datos faltantes" });

  let connection = await dbPool.getConnection();

  try {
    const [detalles] = await connection.execute(
      `SELECT p.id, pd.cantidad, pr.nombre 
       FROM pedidos p
       LEFT JOIN pedido_detalles pd ON pd.pedido_id = p.id
       LEFT JOIN productos pr ON pr.id = pd.producto_id
       WHERE p.usuario_id = ? AND p.estado = 'pendiente'`,
      [usuarioId || null]
    );

    const pedidoActualTexto = detalles
      .map((d) => `${d.cantidad}x ${d.nombre}`)
      .join(", ");

    const respuestaIA = await obtenerRespuestaIA(
      mensaje,
      "general",
      pedidoActualTexto
    );

    const { respuesta, accion } = respuestaIA;

    await connection.execute(
      "INSERT INTO chat_mensajes(chat_id, usuario_id, remitente, mensaje) VALUES (?, ?, 'usuario', ?)",
      [chatId, usuarioId || null, mensaje]
    );

    // ✅ Aplicar la acción
    if (accion?.tipo === "AGREGAR") {
      let pedidoId;

      const [pedidoExist] = await connection.execute(
        "SELECT id FROM pedidos WHERE usuario_id = ? AND estado = 'pendiente'",
        [usuarioId || null]
      );

      if (pedidoExist.length === 0) {
        const [newPedido] = await connection.execute(
          "INSERT INTO pedidos(usuario_id,total) VALUES (?,0)",
          [usuarioId || null]
        );
        pedidoId = newPedido.insertId;
        // Enviar número de orden al Arduino (si está conectado)
        try {
          sendOrderToArduino(pedidoId);
        } catch (err) {
          console.error("❌ Error al intentar notificar Arduino:", err?.message || err);
        }
      } else pedidoId = pedidoExist[0].id;

      for (const item of accion.items) {
        const [productos] = await connection.execute(
          "SELECT id, nombre, precio FROM productos WHERE nombre LIKE CONCAT('%', ?, '%')",
          [item.nombre_producto]
        );

        if (productos.length === 0) {
          return res.json({
            respuesta: `😕 No encontré el producto "${item.nombre_producto}" en el menú.`,
          });
        }

        if (productos.length > 1) {
          const opciones = productos.map((p) => p.nombre).join(" • ");
          return res.json({
            respuesta: `Tenemos varias opciones: ${opciones}. ¿Cuál deseas exactamente?`,
          });
        }

        const prod = productos[0];
        const subtotal = prod.precio * item.cantidad;

        await connection.execute(
          "INSERT INTO pedido_detalles(pedido_id,producto_id,cantidad,subtotal) VALUES (?, ?, ?, ?)",
          [pedidoId, prod.id, item.cantidad, subtotal]
        );

        await connection.execute(
          "UPDATE pedidos SET total = total + ? WHERE id = ?",
          [subtotal, pedidoId]
        );
      }
    }

    await connection.execute(
      "INSERT INTO chat_mensajes(chat_id,usuario_id,remitente,mensaje) VALUES (?,?,'bastet',?)",
      [chatId, usuarioId || null, respuesta]
    );

    res.json({ respuesta });
  } catch (err) {
    console.error("❌ Error /chat:", err);
    res.status(500).json({ error: "Error interno" });
  } finally {
    connection.release();
  }
});

// -----------------------------
// 🚀 INIT SERVER
// -----------------------------
app.listen(PORT, async () => {
  console.log(`🚀 Bastet activa en http://localhost:${PORT}`);
  await cargarMenu();
  setInterval(cargarMenu, 1000 * 60 * 5);
});
