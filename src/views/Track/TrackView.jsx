// src/views/Track/TrackView.jsx
import React, { useEffect, useState } from "react";
import Card from "../../components/common/Card.jsx";
import Button from "../../components/common/Button.jsx";
import { useAuth } from "../../context/AuthContext.jsx";

export default function TrackView() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [query, setQuery] = useState("");

  const fetchOrders = async () => {
    if (!user?.id) return;
    try {
      const res = await fetch(`http://localhost:3001/track/${user.id}`);
      const data = await res.json();
      setOrders(data.orders || []);
    } catch (err) {
      console.error("⚠️ Error cargando pedidos:", err);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [user]);

  const filtered = orders.filter((o) =>
    !query
      ? true
      : o.id.toString().toLowerCase().includes(query.toLowerCase())
  );

  const pillClass = (estado) => {
    switch (estado) {
      case "pendiente": return "pill pill-neutral";
      case "confirmado": return "pill pill-amber";
      case "listo": return "pill pill-blue";
      case "entregado": return "pill pill-green";
      case "cancelado": return "pill pill-red";
      default: return "pill pill-neutral";
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-4">
      <h1 className="text-2xl font-semibold mb-1">Rastreo de Pedido</h1>
      <p className="text-neutral-500">Aquí puedes ver el estado de tus pedidos</p>

      <Card className="p-4 grid gap-3 sm:grid-cols-[1fr_auto] items-end">
        <input
          placeholder="Buscar ID de pedido"
          className="border p-2 rounded-lg"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <Button onClick={fetchOrders}>Actualizar 🔄</Button>
      </Card>

      {filtered.length === 0 ? (
        <Card className="p-16 text-center text-neutral-500">
          <div className="text-4xl mb-3">📍</div>
          <div>No tienes pedidos en seguimiento</div>
        </Card>
      ) : (
        <Card className="p-0 overflow-hidden">
          <div className="px-4 py-3 border-b font-semibold">Tus pedidos</div>
          <ul className="p-4 space-y-3">
            {filtered.map((o) => (
              <li key={o.id} className="border rounded-xl p-3 bg-white/80">
                <div className="flex justify-between">
                  <div>ID: {o.id}</div>
                  <span className={pillClass(o.estado)}>{o.estado}</span>
                </div>

                <div className="text-sm text-neutral-500 mt-1">
                  {new Date(o.fecha_pedido).toLocaleString()}
                </div>

                <div className="mt-2 font-semibold">
                  Total: Q{Number(o.total).toFixed(2)}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
