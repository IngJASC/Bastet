import React, { useEffect, useState } from "react";
import Card from "../../components/common/Card.jsx";
import Button from "../../components/common/Button.jsx";
import Input from "../../components/common/Input.jsx";

export default function AdminMenuView() {
  const [productos, setProductos] = useState([]);
  const [sel, setSel] = useState({
    id: null,
    nombre: "",
    descripcion: "",
    precio: "",
    disponible: true,
  });

  // ✅ Obtener todos los productos
  const fetchProductos = async () => {
    try {
      const res = await fetch("http://localhost:3001/admin/productos");
      const data = await res.json();

      if (data.success) {
        setProductos(data.productos);
      }
    } catch (err) {
      console.error("❌ Error cargando productos:", err);
    }
  };

  useEffect(() => {
    fetchProductos();
  }, []);

  // ✅ Guardar nuevo o existente producto
  const handleSave = async () => {
    try {
      const method = sel.id ? "PUT" : "POST";
      const url = sel.id
        ? `http://localhost:3001/admin/productos/${sel.id}`
        : "http://localhost:3001/admin/productos";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sel),
      });

      if (!res.ok) throw new Error("No se pudo guardar");

      alert("✅ Producto guardado correctamente");

      setSel({
        id: null,
        nombre: "",
        descripcion: "",
        precio: "",
        disponible: true,
      });

      fetchProductos(); // ✅ refrescar
    } catch (err) {
      console.error("❌ Error al guardar producto:", err);
      alert("❌ Error al guardar el producto");
    }
  };

  // ✅ Editar producto
  const handleEdit = (p) => {
    setSel({
      id: p.id,
      nombre: p.nombre,
      descripcion: p.descripcion || "",
      precio: p.precio,
      disponible: !!p.disponible,
    });
  };

  // ✅ Eliminar producto
  const handleDelete = async (id) => {
    if (!confirm("¿Eliminar este producto definitivamente?")) return;

    try {
      const res = await fetch(
        `http://localhost:3001/admin/productos/${id}`,
        { method: "DELETE" }
      );

      if (!res.ok) throw new Error("No se pudo eliminar");

      alert("🗑️ Producto eliminado");
      fetchProductos(); // ✅ refrescar
    } catch (err) {
      console.error("❌ Error eliminando producto:", err);
      alert("❌ Error al eliminar");
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      <h1 className="text-2xl font-semibold flex items-center gap-2">
        🍕 Gestión del Menú
      </h1>

      {/* 📝 Formulario */}
      <Card className="p-6 space-y-4">
        <h2 className="font-semibold text-lg">🖊️ {sel.id ? "Editar producto" : "Nuevo producto"}</h2>

        <Input
          label="Nombre"
          value={sel.nombre}
          onChange={(e) => setSel({ ...sel, nombre: e.target.value })}
          placeholder="Ej. Pizza pepperoni"
        />

        <label className="block">
          <div className="mb-1 text-sm font-medium">Descripción</div>
          <textarea
            className="w-full border rounded-xl p-2"
            rows={2}
            value={sel.descripcion || ""}
            onChange={(e) => setSel({ ...sel, descripcion: e.target.value })}
            placeholder="Ingredientes, detalles…"
          />
        </label>

        <Input
          label="Precio (Q)"
          type="number"
          min="0"
          value={sel.precio}
          onChange={(e) => setSel({ ...sel, precio: e.target.value })}
          placeholder="Ej. 55.00"
        />

        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={sel.disponible}
            onChange={(e) =>
              setSel({ ...sel, disponible: e.target.checked })
            }
          />
          Disponible
        </label>

        <Button className="w-full" onClick={handleSave}>
          Guardar cambios ✅
        </Button>
      </Card>

      {/* 📋 Lista de productos */}
      <div>
        <h2 className="text-lg font-semibold mb-2">📋 Listado de productos</h2>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {productos.map((p) => (
            <Card key={p.id} className="p-4 flex flex-col justify-between">
              <div>
                <div className="font-semibold text-lg">{p.nombre}</div>
                <div className="text-sm text-neutral-600">
                  {p.descripcion || "Sin descripción"}
                </div>
                <div className="mt-2 font-semibold text-orange-600">
                  Q {Number(p.precio).toFixed(2)}
                </div>

                <span
                  className={`mt-2 inline-block text-xs px-2 py-1 rounded-lg ${
                    p.disponible
                      ? "bg-green-200 text-green-700"
                      : "bg-gray-300 text-gray-600"
                  }`}
                >
                  {p.disponible ? "Disponible" : "No disponible"}
                </span>
              </div>

              <div className="flex gap-2 mt-3">
                <Button
                  variant="ghost"
                  onClick={() => handleEdit(p)}
                >
                  ✏️ Editar
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => handleDelete(p.id)}
                >
                  🗑 Eliminar
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
