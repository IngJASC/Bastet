import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext.jsx";

import LoginView from "./views/Login/LoginView.jsx";
import MenuView from "./views/Menu/MenuView.jsx";
import CartView from "./views/Cart/CartView.jsx";
import ChatView from "./views/Chat/ChatView.jsx";
import TrackView from "./views/Track/TrackView.jsx";
import HistoryView from "./views/History/HistoryView.jsx";
import RewardsView from "./views/Rewards/RewardsView.jsx";

import AdminPedidosView from "./views/Admin/AdminPedidosView.jsx";
import AdminMenuView from "./views/Admin/AdminMenuView.jsx";

import AppShell from "./layouts/AppShell.jsx";

function RequireAuth({ children }) {
  const { user } = useAuth();
  return user ? <AppShell>{children}</AppShell> : <Navigate to="/" replace />;
}

function OnlyAdmin({ children }) {
  const { user } = useAuth();
  return user?.rol === "admin" ? (
    <AppShell>{children}</AppShell>
  ) : (
    <Navigate to="/menu" replace />
  );
}

export default function App() {
  return (
    <Routes>
      {/* LOGIN - público */}
      <Route path="/" element={<LoginView />} />

      {/* CLIENTE */}
      <Route
        path="/menu"
        element={
          <RequireAuth>
            <MenuView />
          </RequireAuth>
        }
      />
      <Route
        path="/carrito"
        element={
          <RequireAuth>
            <CartView />
          </RequireAuth>
        }
      />
      <Route
        path="/chat"
        element={
          <RequireAuth>
            <ChatView />
          </RequireAuth>
        }
      />
      <Route
        path="/rastreo"
        element={
          <RequireAuth>
            <TrackView />
          </RequireAuth>
        }
      />
      <Route
        path="/historial"
        element={
          <RequireAuth>
            <HistoryView />
          </RequireAuth>
        }
      />
      <Route
        path="/recompensas"
        element={
          <RequireAuth>
            <RewardsView />
          </RequireAuth>
        }
      />

      {/* ADMIN */}
      <Route
        path="/admin/pedidos"
        element={
          <OnlyAdmin>
            <AdminPedidosView />
          </OnlyAdmin>
        }
      />
      <Route
        path="/admin/menu"
        element={
          <OnlyAdmin>
            <AdminMenuView />
          </OnlyAdmin>
        }
      />

      {/* Rutas desconocidas → home */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
