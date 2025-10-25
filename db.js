// backend/db.js
import mysql from "mysql2/promise";
import dotenv from "dotenv";

// Cargar las variables del archivo .env
dotenv.config();

let db;

try {
  db = await mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    // Support both DB_PASS and DB_PASSWORD environment variable names
    password: process.env.DB_PASS || process.env.DB_PASSWORD || "root",
    database: process.env.DB_NAME || "restaurante_bastet",
  });

  console.log("✅ Conectado a la base de datos MySQL:", process.env.DB_NAME);
} catch (error) {
  console.error("❌ Error al conectar con MySQL:", error.message);
}

export { db };
