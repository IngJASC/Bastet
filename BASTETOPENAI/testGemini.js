require('dotenv').config();
const axios = require('axios');

(async () => {
  try {
    const response = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        contents: [
          {
            role: 'user',
            parts: [{ text: 'Hola, Gemini. Esto es una prueba desde Node.js.' }]
          }
        ]
      }
    );
    console.log('Respuesta de Gemini:', response.data.candidates[0].content.parts[0].text);
  } catch (error) {
    console.error('Error al probar Gemini:', error.response?.data || error.message);
  }
})();
