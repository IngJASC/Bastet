import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

(async function test() {
  console.log('Probando conexión MySQL con estos valores:');
  console.log('DB_HOST=', process.env.DB_HOST);
  console.log('DB_USER=', process.env.DB_USER);
  console.log('DB_NAME=', process.env.DB_NAME);

  try {
    const conn = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'restaurante_bastet',
    });

    const [rows] = await conn.query('SELECT NOW() AS now');
    console.log('Conectado correctamente. Server time:', rows[0].now);
    await conn.end();
    process.exit(0);
  } catch (err) {
    console.error('ERROR_DE_CONEXION:', err && err.message ? err.message : err);
    if (err && err.code) console.error('CODE:', err.code);
    if (err && err.errno) console.error('ERRNO:', err.errno);
    if (err && err.sqlMessage) console.error('SQL_MESSAGE:', err.sqlMessage);
    process.exit(1);
  }
})();
