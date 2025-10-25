// src/views/History/HistoryView.jsx
import React, { useEffect, useState } from "react";
import Card from "../../components/common/Card.jsx";
import { useAuth } from "../../context/AuthContext.jsx";

export default function HistoryView() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);

  const fetchHistory = async () => {
    if (!user?.id) return;

    try {
      const res = await fetch(`http://localhost:3001/history/${user.id}`);
      const data = await res.json();
      setItems(data.orders || []);
    } catch (err) {
      console.error("⚠️ Error cargando historial:", err);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [user]);

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-4">
      <h1 className="text-2xl font-semibold mb-1">Historial</h1>
      <p className="text-neutral-500">Pedidos completados o cancelados</p>

      {items.length === 0 ? (
        <Card className="p-16 text-center text-neutral-600">
          <div className="text-4xl mb-3">🗒️</div>
          <div>No hay historial de pedidos todavía.</div>
        </Card>
      ) : (
        <Card className="p-0 overflow-hidden">
          <ul className="p-4 space-y-2">
            {items.map((o) => (
              <li key={o.id} className="rounded-xl border p-3 bg-white/80">
                <div className="font-medium">
                  Pedido #{o.id} — Q{Number(o.total).toFixed(2)}
                </div>
                <div className="text-sm text-neutral-600">
                  {new Date(o.fecha_pedido).toLocaleString()} • {o.estado}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
