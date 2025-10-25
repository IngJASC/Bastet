// src/data/seedProducts.js
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs/promises';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Cargar variables de entorno
dotenv.config({ path: path.join(__dirname, '../../.env') });

// Productos de ejemplo con sus imágenes
const products = [
  {
    nombre: "Hamburguesa Clásica",
    descripcion: "Jugosa hamburguesa con queso cheddar, lechuga, tomate y nuestra salsa especial",
    precio: 12.99,
    imagen: "burger-classic.jpg",
    disponible: true
  },
  {
    nombre: "Pizza Margherita",
    descripcion: "Pizza tradicional italiana con salsa de tomate, mozzarella fresca y albahaca",
    precio: 15.99,
    imagen: "pizza-margherita.jpg",
    disponible: true
  },
  {
    nombre: "Ensalada César",
    descripcion: "Lechuga romana, crutones, parmesano y nuestra salsa césar casera",
    precio: 8.99,
    imagen: "salad-caesar.jpg",
    disponible: true
  },
  {
    nombre: "Pasta Alfredo",
    descripcion: "Fettuccine en cremosa salsa alfredo con pollo a la parrilla",
    precio: 13.99,
    imagen: "pasta-alfredo.jpg",
    disponible: true
  },
  {
    nombre: "Brownie con Helado",
    descripcion: "Brownie caliente de chocolate con helado de vainilla y salsa de chocolate",
    precio: 6.99,
    imagen: "brownie-icecream.jpg",
    disponible: true
  }
];

// URLs de imágenes de ejemplo (reemplazar con URLs reales o paths locales)
const imageUrls = {
  'burger-classic.jpg': 'https://example.com/images/burger.jpg',
  'pizza-margherita.jpg': 'https://example.com/images/pizza.jpg',
  'salad-caesar.jpg': 'https://example.com/images/salad.jpg',
  'pasta-alfredo.jpg': 'https://example.com/images/pasta.jpg',
  'brownie-icecream.jpg': 'https://example.com/images/brownie.jpg'
};

async function downloadImage(url, filename) {
  try {
    const response = await fetch(url);
    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const filepath = path.join(__dirname, '../../public/images/products', filename);
    await fs.writeFile(filepath, buffer);
    console.log(`✅ Imagen descargada: ${filename}`);
  } catch (err) {
    console.error(`❌ Error descargando imagen ${filename}:`, err);
  }
}

async function seedProducts() {
  let connection;
  try {
    // Conectar a la base de datos
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASS || process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'restaurante_bastet'
    });

    // Descargar imágenes
    console.log('📥 Descargando imágenes...');
    await Promise.all(
      Object.entries(imageUrls).map(([filename, url]) => downloadImage(url, filename))
    );

    // Insertar productos
    console.log('🌱 Insertando productos...');
    for (const product of products) {
      await connection.execute(
        'INSERT INTO productos (nombre, descripcion, precio, imagen, disponible) VALUES (?, ?, ?, ?, ?)',
        [
          product.nombre,
          product.descripcion,
          product.precio,
          `/images/products/${product.imagen}`,
          product.disponible
        ]
      );
      console.log(`✅ Producto insertado: ${product.nombre}`);
    }

    console.log('🎉 Seeding completado!');
  } catch (err) {
    console.error('❌ Error durante el seeding:', err);
  } finally {
    if (connection) await connection.end();
  }
}

// Ejecutar el seeder
seedProducts();