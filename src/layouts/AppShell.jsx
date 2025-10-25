import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import Button from "../components/common/Button.jsx";

export default function AppShell({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const menuCliente = [
    { to: "/menu", icon: "🍽️", label: "Menú" },
    { to: "/carrito", icon: "🛒", label: "Carrito" },
    { to: "/chat", icon: "💬", label: "Chat" },
    { to: "/rastreo", icon: "📍", label: "Rastrear pedido" },
    { to: "/historial", icon: "🕘", label: "Historial" },
    { to: "/recompensas", icon: "🎁", label: "Recompensas" },
  ];

  const menuAdmin = [
    { to: "/admin/pedidos", icon: "🛠️", label: "Pedidos" },
    { to: "/admin/menu", icon: "📋", label: "Gestión de Menú" },
  ];

  const menu = user?.rol === "admin" ? menuAdmin : menuCliente;

  return (
    <div className="min-h-screen flex bg-neutral-100">
      {/* Sidebar */}
      <aside className="w-64 bg-white shadow-md flex flex-col">
        <div className="p-4 font-bold text-lg border-b">
          Restaurante Bastet 🍕
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {menu.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-2 px-3 py-2 rounded-lg transition ${
                  isActive
                    ? "bg-orange-500 text-white"
                    : "text-neutral-700 hover:bg-neutral-200"
                }`
              }
            >
              <span className="text-lg">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Footer & Logout */}
        <div className="border-t p-4 text-center">
          <div className="font-semibold">{user?.nombre}</div>
          <div className="text-xs text-neutral-500">{user?.rol}</div>
          <Button
            className="mt-3 w-full"
            onClick={() => {
              logout();
              navigate("/");
            }}
          >
            Cerrar sesión
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6">{children}</main>
    </div>
  );
}
