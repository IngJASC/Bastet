import React, { useEffect, useState } from "react";
import Card from "../../components/common/Card.jsx";
import Button from "../../components/common/Button.jsx";

export default function AdminPedidosView() {
  const [pedidos, setPedidos] = useState([]);
  const [detalles, setDetalles] = useState([]);
  const [selectedPedido, setSelectedPedido] = useState(null);
  const [showModal, setShowModal] = useState(false);

  const ESTADOS = ["pendiente", "preparando", "listo", "entregado", "cancelado"];

  const loadPedidos = async () => {
    const res = await fetch("http://localhost:3001/pedidos");
    const data = await res.json();
    if (data.success) setPedidos(data.pedidos);
  };

  const loadDetalles = async (pedidoId) => {
    const res = await fetch(`http://localhost:3001/pedidos/${pedidoId}`);
    const data = await res.json();
    if (data.success) {
      setDetalles(data.items);
      setSelectedPedido(pedidoId);
      setShowModal(true);
    }
  };

  const cambiarEstado = async (pedidoId, estado) => {
    const res = await fetch(`http://localhost:3001/pedidos/${pedidoId}/estado`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ estado: estado.toLowerCase() })
    });

    const data = await res.json();
    if (data.success) {
      loadPedidos();
    }
  };

  useEffect(() => { loadPedidos(); }, []);

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-4">
      <h1 className="text-2xl font-semibold mb-1">📦 Pedidos</h1>

      <Card className="p-0">
        <table className="w-full text-sm">
          <thead className="bg-neutral-100">
            <tr>
              <th className="px-3 py-2 text-left">ID</th>
              <th className="px-3 py-2 text-left">Cliente</th>
              <th className="px-3 py-2 text-left">Estado</th>
              <th className="px-3 py-2 text-left">Total</th>
              <th className="px-3 py-2 text-left">Acciones</th>
            </tr>
          </thead>

          <tbody>
            {pedidos.map((p) => (
              <tr key={p.id} className="border-t">
                <td className="px-3 py-2">{p.id}</td>
                <td className="px-3 py-2">{p.cliente}</td>
                <td className="px-3 py-2 capitalize">{p.estado}</td>
                <td className="px-3 py-2">Q{Number(p.total).toFixed(2)}</td>
                <td className="px-3 py-2 flex gap-1">
                  <Button variant="ghost" onClick={() => loadDetalles(p.id)}>👁️ Ver</Button>

                  <select
                    className="border rounded px-2 py-1"
                    value={p.estado.toLowerCase()}
                    onChange={(e) => cambiarEstado(p.id, e.target.value)}
                  >
                    {ESTADOS.map((e) => (
                      <option key={e} value={e}>
                        {e.charAt(0).toUpperCase() + e.slice(1)}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {/* 🌟 MODAL DETALLES 🌟 */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-50">
          <Card className="p-6 w-[400px] relative">
            <h2 className="text-lg font-semibold mb-3">
              Detalles del pedido #{selectedPedido}
            </h2>

            <ul className="space-y-1 text-sm mb-4">
              {detalles.map((d, i) => (
                <li key={i} className="border-b py-1">
                  {d.nombre} × {d.cantidad} — Q{Number(d.subtotal).toFixed(2)}
                </li>
              ))}
            </ul>

            <div className="flex justify-end">
              <Button onClick={() => setShowModal(false)}>Cerrar</Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
