import SerialPort from 'serialport';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

const portPath = process.env.ARDUINO_PORT || 'COM3';
const baud = Number(process.env.ARDUINO_BAUD || 9600);

const port = new SerialPort({ path: portPath, baudRate: baud });

port.on('open', () => {
  console.log('Puerto abierto:', portPath, '@', baud);
  const testOrder = process.argv[2] || '1234';
  const payload = `ORDER:${testOrder}\n`;
  port.write(payload, (err) => {
    if (err) console.error('Error al escribir:', err.message);
    else console.log('Enviado:', payload.trim());
    port.close();
  });
});

port.on('error', (err) => console.error('Error puerto:', err.message));
