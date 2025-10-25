// src/views/Rewards/RewardsView.jsx
import React, { useEffect, useState } from "react";
import Card from "../../components/common/Card.jsx";
import Button from "../../components/common/Button.jsx";
import { useAuth } from "../../context/AuthContext.jsx";

export default function RewardsView() {
  const { user } = useAuth();
  const [points, setPoints] = useState(0);
  const [history, setHistory] = useState([]);

  const fetchRewards = async () => {
    if (!user?.id) return;

    try {
      const res = await fetch(`http://localhost:3001/rewards/${user.id}`);
      const data = await res.json();

      if (data.success) {
        setPoints(data.points);
        setHistory(data.history || []);
      }
    } catch (err) {
      console.error("⚠️ Error cargando recompensas:", err);
    }
  };

  useEffect(() => {
    fetchRewards();
  }, [user]);

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-4">
      <h1 className="text-2xl font-semibold mb-1">Recompensas</h1>
      <p className="text-neutral-500">Tus puntos acumulados por compras entregadas</p>

      <Card className="p-4 flex items-center justify-between">
        <div className="font-semibold">Puntos acumulados</div>
        <div className="flex items-center gap-3">
          <div className="text-sm text-neutral-600">Puntos:</div>
          <div className="text-lg font-semibold">{points}</div>
        </div>
      </Card>

      {history.length === 0 ? (
        <Card className="p-16 text-center text-neutral-600">
          <div className="text-4xl mb-3">🎁</div>
          <div>No tienes recompensas todavía.</div>
        </Card>
      ) : (
        <Card className="p-0 overflow-hidden">
          <div className="px-4 py-3 border-b border-neutral-200 font-semibold">
            Movimientos
          </div>
          <ul className="p-4 space-y-2">
            {history.map((h, i) => (
              <li key={i} className="rounded-xl border p-3 bg-white/80">
                <div className="flex items-center justify-between">
                  <div className="font-medium">{h.type}</div>
                  <div className="text-sm text-neutral-600">{h.date}</div>
                </div>
                <div className="text-sm text-neutral-700 mt-1">
                  +{h.delta} pts — {h.note}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
