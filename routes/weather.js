const express = require('express');
const axios = require('axios');

const router = express.Router();

// Cache simple en memoria para no exceder límite de API gratuita
let cachedWeather = null;
let cacheTime = 0;
const CACHE_TTL = 10 * 60 * 1000; // 10 minutos

// ── GET /api/weather  ────────────────────────────────────────────────────────
// WEB Service de terceros: OpenWeatherMap API
router.get('/', async (req, res) => {
  try {
    // Retornar cache si es válido
    if (cachedWeather && Date.now() - cacheTime < CACHE_TTL) {
      return res.json({ ...cachedWeather, cached: true });
    }

    const apiKey = process.env.OPENWEATHER_API_KEY;
    const city = process.env.OPENWEATHER_CITY || 'Mexico City';

    if (!apiKey || apiKey === 'TU_API_KEY_AQUI') {
      // Datos de demostración cuando no hay API Key configurada
      return res.json({
        demo: true,
        city: 'Ciudad de México',
        country: 'MX',
        temp: 22,
        feels_like: 21,
        description: 'Cielo despejado',
        humidity: 45,
        wind_speed: 3.5,
        icon: '01d',
        message: 'Configure OPENWEATHER_API_KEY en .env para datos reales.',
      });
    }

    const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${apiKey}&units=metric&lang=es`;
    const response = await axios.get(url, { timeout: 5000 });
    const data = response.data;

    cachedWeather = {
      city: data.name,
      country: data.sys.country,
      temp: Math.round(data.main.temp),
      feels_like: Math.round(data.main.feels_like),
      description: data.weather[0].description,
      humidity: data.main.humidity,
      wind_speed: data.wind.speed,
      icon: data.weather[0].icon,
    };
    cacheTime = Date.now();

    res.json(cachedWeather);
  } catch (err) {
    if (err.response?.status === 401) {
      return res.status(401).json({ error: 'API Key de OpenWeatherMap inválida.' });
    }
    if (err.response?.status === 404) {
      return res.status(404).json({ error: 'Ciudad no encontrada.' });
    }
    console.error('Weather API error:', err.message);
    res.status(500).json({ error: 'No se pudo obtener el clima.' });
  }
});

module.exports = router;
