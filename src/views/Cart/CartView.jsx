// src/views/Cart/CartView.jsx
import React from "react";
import Card from "../../components/common/Card.jsx";
import Button from "../../components/common/Button.jsx";
import { useCart } from "../../context/CartContext.jsx";
import { useAuth } from "../../context/AuthContext.jsx";

export default function CartView() {
  const { user } = useAuth();
  const {
    items,
    pedidoId,
    loading,
    updateQty,
    removeItem,
    clear,
    confirmOrder,
    total,
  } = useCart();

  if (!user) {
    return (
      <div className="max-w-lg mx-auto p-6">
        <Card className="p-6 text-center text-neutral-600">
          Por favor inicia sesión para ver tu carrito.
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-4 space-y-4">
      <Card className="p-4">
        <h2 className="text-lg font-semibold mb-2">Tu Carrito</h2>
        <p className="text-sm text-neutral-600">
          Productos de tu pedido pendiente
        </p>
      </Card>

      <Card className="p-0 overflow-hidden">
        <div className="px-4 py-3 border-b border-neutral-200 font-semibold">
          Carrito de {user.nombre}
        </div>

        <div className="p-4 space-y-2">
          {items.length === 0 ? (
            <div className="text-neutral-500">Tu carrito está vacío.</div>
          ) : (
            <ul className="space-y-2">
              {items.map((it) => (
                <li
                  key={it.detalleId}
                  className="flex items-center justify-between rounded-xl border p-3 bg-white/80"
                >
                  <div>
                    <div className="font-medium">{it.nombre}</div>
                    <div className="text-sm text-neutral-600">
                      {/* ✅ Precio unitario correcto desde la BD */}
                      Q {Number(it.subtotal / it.cantidad).toFixed(2)}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        disabled={loading || it.cantidad <= 1}
                        onClick={() => updateQty(it.detalleId, it.cantidad - 1)}
                      >
                        -
                      </Button>
                      <span className="font-semibold">{it.cantidad}</span>
                      <Button
                        variant="ghost"
                        disabled={loading}
                        onClick={() => updateQty(it.detalleId, it.cantidad + 1)}
                      >
                        +
                      </Button>
                    </div>

                    {/* ✅ Subtotal correcto */}
                    <div className="font-semibold">
                      Q {Number(it.subtotal).toFixed(2)}
                    </div>

                    <Button
                      onClick={() => removeItem(it.detalleId)}
                      variant="ghost"
                      disabled={loading}
                    >
                      🗑
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* ✅ Total recalculado desde backend */}
        <div className="px-4 py-3 border-t border-neutral-200 flex items-center justify-between">
          <div className="text-sm text-neutral-600">Total</div>
          <div className="text-lg font-semibold">
            Q {Number(total).toFixed(2)}
          </div>
        </div>

        <div className="px-4 py-3 border-t border-neutral-200 flex gap-2">
          <Button
            onClick={clear}
            variant="ghost"
            className="flex-1"
            disabled={loading}
          >
            Vaciar
          </Button>
          <Button
            className="flex-1"
            onClick={confirmOrder}
            disabled={loading || items.length === 0}
          >
            Confirmar pedido ✅
          </Button>
        </div>
      </Card>
    </div>
  );
}
