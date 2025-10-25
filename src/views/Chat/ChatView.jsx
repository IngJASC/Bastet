// ✅ IMPORTANTE: agregar DELETE al server antes: /chat/:chatId (lo pongo abajo)
import React, { useEffect, useMemo, useState } from "react";
import Card from "../../components/common/Card.jsx";
import Input from "../../components/common/Input.jsx";
import Button from "../../components/common/Button.jsx";
import { useAuth } from "../../context/AuthContext.jsx";

function makeSlug(s) {
  return (s || "invitado")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}
function randomDigits(n = 6) {
  return Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join("");
}

export default function ChatView() {
  const { user } = useAuth();
  const key = useMemo(() => `app:chatId:${user?.id || "anon"}`, [user?.id]);
  const [chatId, setChatId] = useState("");
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  // ✅ Inicializar ChatID
  useEffect(() => {
    let saved = localStorage.getItem(key);
    if (!saved) {
      saved = `${makeSlug(user?.nombre)}-${randomDigits(6)}`;
      localStorage.setItem(key, saved);
    }
    setChatId(saved);
  }, [key, user?.nombre]);

  // ✅ Cargar historial
  useEffect(() => {
    if (!chatId) return;
    fetch(`http://localhost:3001/chat/${chatId}`)
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setMessages(
            data.mensajes.map(m => ({
              role: m.remitente === "usuario" ? "user" : "bot",
              text: m.mensaje,
            }))
          );
        }
      })
      .catch(err => console.error("⚠️ Error cargando historial", err));
  }, [chatId]);

  // ✅ Enviar mensaje
  const sendMessage = async () => {
    if (!input.trim()) return;
    setMessages(prev => [...prev, { role: "user", text: input }]);
    const messageBackup = input;
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("http://localhost:3001/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mensaje: messageBackup, chatId, usuarioId: user?.id }),
      });
      const data = await res.json();
      setMessages(prev => [...prev, { role: "bot", text: data.respuesta }]);
    } catch (err) {
      console.error("💥 Error chat:", err);
    }
    setLoading(false);
  };

  // ✅ NUEVO → Limpiar chat
  const clearChat = async () => {
    if (!window.confirm("¿Limpiar toda la conversación?")) return;

    try {
      await fetch(`http://localhost:3001/chat/${chatId}`, { method: "DELETE" });
      setMessages([]);
    } catch (e) {
      console.error("Error limpiando chat:", e);
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-6 space-y-4">
      <h1 className="text-2xl font-semibold mb-1">Chat</h1>
      <p className="text-neutral-500">Conversación con Bastet</p>

      <Card className="p-4 flex items-center justify-between">
        <span className="font-semibold">Tu chat</span>
        <div className="flex items-center gap-3">
          <span className="font-mono text-sm text-neutral-600">{chatId}</span>
          {/* ✅ Botón limpiar chat */}
          <Button variant="ghost" onClick={clearChat}>🧹 Limpiar</Button>
        </div>
      </Card>

      <Card className="p-6 space-y-4">
        <div className="h-80 overflow-y-auto border rounded-md p-3 bg-neutral-50">
          {messages.map((m, i) => (
            <div key={i} className={`flex mb-2 ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              <div
                className={`px-3 py-2 rounded-lg ${
                  m.role === "user" ? "bg-orange-500 text-white" : "bg-gray-200 text-gray-900"
                }`}>
                {m.text}
              </div>
            </div>
          ))}
        </div>

        <div className="flex gap-2">
          <Input
            placeholder="Escribe tu mensaje…"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === "Enter" && sendMessage()}
            disabled={loading}
          />
          <Button onClick={sendMessage} disabled={loading}>
            {loading ? "..." : "Enviar"}
          </Button>
        </div>
      </Card>
    </div>
  );
}
