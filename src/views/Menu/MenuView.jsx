// ✅ src/views/Menu/MenuView.jsx
import React, { useEffect, useMemo, useState } from "react";
import Card from "../../components/common/Card.jsx";
import Button from "../../components/common/Button.jsx";
import Input from "../../components/common/Input.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useCart } from "../../context/CartContext.jsx";

export default function MenuView() {
  const { user } = useAuth();
  const { loadCart } = useCart(); // ✅ Recargar carrito tras agregar
  const [items, setItems] = useState([]);
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("Todas");

  // ✅ Cargar menú desde backend MySQL
  const fetchMenu = async () => {
    try {
      const res = await fetch("http://localhost:3001/menu");
      const data = await res.json();
      if (data.success) setItems(data.menu);
    } catch (err) {
      console.error("⚠️ Error cargando menú:", err);
    }
  };

  useEffect(() => {
    fetchMenu();
  }, []);

  const categories = useMemo(() => {
    const set = new Set(items.map(i => i.categoria || "Sin categoría"));
    return ["Todas", ...Array.from(set)];
  }, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((it) => {
      const okText =
        !q ||
        it.nombre.toLowerCase().includes(q) ||
        (it.descripcion || "").toLowerCase().includes(q);

      const okCat =
        cat === "Todas" ||
        (it.categoria || "Sin categoría") === cat;

      return okText && okCat;
    });
  }, [items, query, cat]);

  // ✅ Agregar al carrito REAL en MySQL
  const handleAdd = async (it) => {
    if (!user) return alert("Inicia sesión primero");

    try {
      const res = await fetch("http://localhost:3001/cart/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          usuarioId: user.id,
          productoId: it.id,
          cantidad: 1,
        }),
      });

      const data = await res.json();
      if (!data.success) throw new Error("No se pudo agregar al carrito");

      await loadCart(); // ✅ recargar carrito desde la BD
      alert(`${it.nombre} agregado al carrito ✅`);
    } catch (err) {
      console.error("❌ Error al agregar producto", err);
      alert("⚠️ No se pudo agregar al carrito");
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-4">
      <h1 className="text-2xl font-semibold mb-1">Menú</h1>
      <p className="text-neutral-500">
        Explora los platillos disponibles y agrégalos a tu pedido
      </p>

      <Card className="p-4 grid gap-3 md:grid-cols-[1fr_220px_140px] items-end">
        <Input
          label="Buscar"
          placeholder="Nombre o descripción…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <label className="block">
          <div className="mb-1 text-sm font-medium text-neutral-700">
            Categoría
          </div>
          <select
            className="w-full rounded-xl border border-neutral-300 px-3 py-2 focus:border-orange-500 transition"
            value={cat}
            onChange={(e) => setCat(e.target.value)}
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <div className="text-sm text-neutral-500 md:justify-self-end">
          {filtered.length} resultado(s)
        </div>
      </Card>

      {filtered.length === 0 ? (
        <Card className="p-16 text-center text-neutral-600">
          <div className="text-lg font-medium text-neutral-800 mb-1">
            No hay resultados
          </div>
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((it) => (
            <Card key={it.id} className="p-4 flex flex-col justify-between">
              <div>
                <div className="font-semibold truncate">{it.nombre}</div>
                <div className="text-sm text-neutral-600 line-clamp-2">
                  {it.descripcion || "Sin descripción"}
                </div>
                <div className="mt-2 font-semibold">
                  Q {Number(it.precio).toFixed(2)}
                </div>
              </div>
              <div className="mt-3">
                <Button onClick={() => handleAdd(it)} className="w-full">
                  Agregar al carrito 🛒
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
