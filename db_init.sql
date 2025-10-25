-- Esquema de base de datos para restaurante_bastet
CREATE DATABASE IF NOT EXISTS restaurante_bastet;
USE restaurante_bastet;

-- 🧍‍♂️ Tabla de usuarios
CREATE TABLE IF NOT EXISTS usuarios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  correo VARCHAR(100) UNIQUE NOT NULL,
  contrasena VARCHAR(255) NOT NULL,
  rol ENUM('cliente', 'admin') DEFAULT 'cliente',
  fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 🍔 Tabla de productos del restaurante
CREATE TABLE IF NOT EXISTS productos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  descripcion TEXT,
  precio DECIMAL(10,2) NOT NULL,
  imagen VARCHAR(255),
  disponible BOOLEAN DEFAULT TRUE
);

-- 🧾 Tabla de pedidos (hechos por usuarios o por IA Bastet)
CREATE TABLE IF NOT EXISTS pedidos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT,
  total DECIMAL(10,2) NOT NULL DEFAULT 0,
  estado ENUM('pendiente', 'preparando', 'listo', 'entregado', 'cancelado') DEFAULT 'pendiente',
  fecha_pedido TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);

-- 📦 Detalles de cada pedido
CREATE TABLE IF NOT EXISTS pedido_detalles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  pedido_id INT NOT NULL,
  producto_id INT NOT NULL,
  cantidad INT NOT NULL DEFAULT 1,
  subtotal DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (pedido_id) REFERENCES pedidos(id),
  FOREIGN KEY (producto_id) REFERENCES productos(id)
);

-- 💬 Historial de chat entre usuario e IA Bastet
CREATE TABLE IF NOT EXISTS chat_mensajes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  chat_id VARCHAR(50) NOT NULL,
  usuario_id INT NULL,
  remitente ENUM('usuario','bastet') NOT NULL,
  mensaje TEXT NOT NULL,
  fecha_envio TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);

-- 🤖 Tabla para registrar las interacciones automáticas de Bastet (opcional)
CREATE TABLE IF NOT EXISTS bastet_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tipo_accion VARCHAR(100),
  descripcion TEXT,
  datos_json JSON,
  fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
