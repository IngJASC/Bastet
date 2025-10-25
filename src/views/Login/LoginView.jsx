import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import Card from "../../components/common/Card.jsx";
import Input from "../../components/common/Input.jsx";
import Button from "../../components/common/Button.jsx";
import { useAuth } from "../../context/AuthContext.jsx";

export default function LoginView() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [isRegister, setIsRegister] = useState(false);
  const [nombre, setNombre] = useState("");
  const [correo, setCorreo] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [err, setErr] = useState("");

  const submitForm = async (e) => {
    e.preventDefault();
    setErr("");

    if (!correo || !contrasena || (isRegister && !nombre)) {
      setErr("⚠️ Completa todos los campos");
      return;
    }

    if (isRegister) {
      try {
        const res = await fetch("http://localhost:3001/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ nombre, correo, contrasena }),
        });

        const data = await res.json();
        if (data.error) return setErr(data.error);

        alert("✅ Registro exitoso. Ahora inicia sesión.");
        setIsRegister(false);
      } catch (error) {
        setErr("❌ Error al registrar usuario");
      }
      return;
    }

    // ✅ Iniciar sesión
    try {
      const res = await fetch("http://localhost:3001/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ correo, contrasena }),
      });
      const data = await res.json();

      if (data.error) return setErr("❌ " + data.error);

      login(data.usuario);

      if (data.usuario.rol === "admin") {
        navigate("/admin/pedidos");
      } else {
        navigate("/menu");
      }

    } catch (error) {
      setErr("❌ Error al conectar al servidor");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-orange-50 p-6">
      <Card className="w-full max-w-md p-6">
        <h1 className="text-2xl font-semibold mb-1">
          {isRegister ? "Crear cuenta" : "Iniciar sesión"}
        </h1>
        <p className="text-neutral-500 mb-4">Bienvenido al Restaurante Bastet 🐱</p>

        <form onSubmit={submitForm} className="space-y-4">
          {isRegister && (
            <Input
              label="Nombre"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
            />
          )}

          <Input
            label="Correo"
            type="email"
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
          />

          <Input
            label="Contraseña"
            type="password"
            value={contrasena}
            onChange={(e) => setContrasena(e.target.value)}
          />

          {err && (
            <div className="text-red-600 text-sm font-medium">{err}</div>
          )}

          <Button type="submit" className="w-full">
            {isRegister ? "Registrarse" : "Ingresar"}
          </Button>
        </form>

        <div className="mt-4 text-center text-sm text-neutral-600">
          {isRegister ? (
            <>
              ¿Ya tienes cuenta?{" "}
              <button className="text-orange-500 underline"
                onClick={() => setIsRegister(false)}>
                Inicia sesión
              </button>
            </>
          ) : (
            <>
              ¿No tienes cuenta?{" "}
              <button className="text-orange-500 underline"
                onClick={() => setIsRegister(true)}>
                Regístrate
              </button>
            </>
          )}
        </div>
      </Card>
    </div>
  );
}
