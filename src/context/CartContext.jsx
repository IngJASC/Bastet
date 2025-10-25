// ✅ src/context/CartContext.jsx
import React, { createContext, useContext, useEffect, useState } from "react";
import { useAuth } from "./AuthContext.jsx";

const CartContext = createContext();
export function useCart() {
  return useContext(CartContext);
}

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [pedidoId, setPedidoId] = useState(null);
  const [items, setItems] = useState([]); // productos del carrito
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);

  // ✅ Cargar carrito real al iniciar sesión
  const loadCart = async () => {
    if (!user) {
      setItems([]);
      setPedidoId(null);
      setTotal(0);
      return;
    }

    try {
      const res = await fetch(`http://localhost:3001/cart/${user.id}`);
      const data = await res.json();

      setPedidoId(data.pedidoId);
      setItems(data.items || []);

      const sum = (data.items || []).reduce(
        (acc, it) => acc + Number(it.subtotal || 0),
        0
      );
      setTotal(sum);
    } catch (err) {
      console.error("⚠️ Error cargando carrito:", err);
    }
  };

  useEffect(() => {
    if (user) loadCart();
  }, [user]);

  // ✅ Agregar producto
  const addItem = async (productoId, cantidad = 1) => {
    if (!user) return;

    setLoading(true);
    try {
      await fetch("http://localhost:3001/cart/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ usuarioId: user.id, productoId, cantidad }),
      });
      await loadCart();
    } catch (err) {
      console.error("❌ Error agregando producto:", err);
    }
    setLoading(false);
  };

  // ✅ Cambiar cantidad
  const updateQty = async (detalleId, cantidad) => {
    if (cantidad < 1) return;
    setLoading(true);

    try {
      await fetch("http://localhost:3001/cart/update", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ detalleId, cantidad }),
      });

      await loadCart();
    } catch (err) {
      console.error("❌ Error al actualizar cantidad:", err);
    }
    setLoading(false);
  };

  // ✅ Remover producto
  const removeItem = async (detalleId) => {
    setLoading(true);
    try {
      await fetch(`http://localhost:3001/cart/remove/${detalleId}`, {
        method: "DELETE",
      });

      await loadCart();
    } catch (err) {
      console.error("❌ Error al eliminar producto:", err);
    }
    setLoading(false);
  };

  // ✅ Limpiar carrito
  const clear = async () => {
    if (!user) return;

    setLoading(true);
    try {
      await fetch(`http://localhost:3001/cart/clear/${user.id}`, {
        method: "DELETE",
      });

      await loadCart();
    } catch (err) {
      console.error("❌ Error limpiando carrito:", err);
    }
    setLoading(false);
  };

  // ✅ Confirmar pedido
  const confirmOrder = async () => {
    if (!user || !pedidoId || items.length === 0) return;

    setLoading(true);
    try {
      await fetch("http://localhost:3001/cart/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ usuarioId: user.id }),
      });

      alert("✅ ¡Pedido confirmado!");

      await loadCart(); // carrito vacío y nuevo pedido pendiente al crear otro
    } catch (err) {
      console.error("❌ Error confirmando pedido:", err);
    }

    setLoading(false);
  };

  return (
    <CartContext.Provider
      value={{
        pedidoId,
        items,
        total,
        loading,
        addItem,
        updateQty,
        removeItem,
        clear,
        confirmOrder,
        loadCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}
