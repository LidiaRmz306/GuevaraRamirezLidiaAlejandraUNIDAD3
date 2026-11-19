# EduCursos — Plataforma de Aprendizaje Online
## Unidad 3 — Aplicación Web

> Plataforma de cursos desarrollada con Node.js, Express y SQLite, implementando mecanismos de seguridad, Web Services propios y de terceros.

---

## 🚀 Instalación y ejecución

```bash
# 1. Instalar dependencias
npm install

# 2. Configurar variables de entorno
# Editar .env y agregar tu API Key de OpenWeatherMap (gratuita en openweathermap.org)

# 3. Iniciar servidor
npm start
# O en modo desarrollo con auto-reinicio:
npm run dev

# El servidor corre en: http://localhost:3000
```

---

## 🔐 Mecanismos de Seguridad

| Mecanismo | Implementación |
|-----------|---------------|
| **Autenticación JWT** | Tokens firmados con `jsonwebtoken`, expiran en 2 horas |
| **Hashing de contraseñas** | `bcryptjs` con salt rounds = 12 |
| **Cabeceras HTTP seguras** | `helmet` (XSS, clickjacking, MIME sniffing, etc.) |
| **Rate Limiting** | `express-rate-limit`: 200 req/15min global, 10 req/15min en login |
| **CORS controlado** | Solo permite métodos y headers específicos |
| **Sanitización de inputs** | Limpieza de caracteres peligrosos `< > " '` |
| **Validación de roles** | Middleware `requireAdmin` para operaciones CRUD de cursos |
| **Límite de body** | `express.json({ limit: '10kb' })` evita ataques de payload |
| **Content Security Policy** | Configurado vía `helmet` para evitar XSS |
| **Respuestas genéricas** | Login no revela si el email existe o no |

---

## 🌐 Web Services de Terceros

### OpenWeatherMap API
- **Endpoint:** `GET /api/weather`
- **Descripción:** Consulta el clima en tiempo real de Ciudad de México
- **Funciones:** temperatura, humedad, viento, descripción, ícono
- **Cache:** 10 minutos en memoria para no exceder límite gratuito
- **API Key:** Regístrate gratis en [openweathermap.org](https://openweathermap.org/api)

---

## 🛠️ Web Services Propios (API REST)

### Autenticación
| Método | Endpoint | Descripción | Auth |
|--------|----------|-------------|------|
| POST | `/api/auth/register` | Registrar nuevo usuario | Público |
| POST | `/api/auth/login` | Iniciar sesión, retorna JWT | Público |
| GET | `/api/auth/me` | Perfil del usuario actual | JWT |

### Cursos
| Método | Endpoint | Descripción | Auth |
|--------|----------|-------------|------|
| GET | `/api/courses` | Listar todos los cursos (filtros: search, category, level) | Público |
| GET | `/api/courses/categories` | Listar categorías | Público |
| GET | `/api/courses/:id` | Detalle de un curso | Público |
| POST | `/api/courses` | Crear curso | Admin JWT |
| PUT | `/api/courses/:id` | Editar curso | Admin JWT |
| DELETE | `/api/courses/:id` | Eliminar curso | Admin JWT |
| POST | `/api/courses/:id/enroll` | Inscribirse en un curso | JWT |
| GET | `/api/courses/my/enrollments` | Mis cursos inscritos | JWT |

### Clima (terceros encapsulado)
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/weather` | Clima actual de la ciudad configurada |

---

## 🏗️ Arquitectura

```
cursos-app/
├── server.js              # Punto de entrada, configuración de middlewares
├── db/
│   └── database.js        # Inicialización de SQLite y seed de datos
├── routes/
│   ├── auth.js            # Rutas de autenticación
│   ├── courses.js         # Rutas CRUD de cursos e inscripciones
│   └── weather.js         # Ruta de Web Service de terceros
├── middleware/
│   └── auth.js            # Middlewares JWT y control de roles
├── public/
│   ├── index.html         # SPA frontend
│   ├── styles.css         # Estilos
│   └── app.js             # Lógica frontend
├── .env                   # Variables de entorno (no subir a git)
└── package.json
```

---

## 👤 Cuentas Demo

| Rol | Email | Contraseña |
|-----|-------|------------|
| Administrador | admin@cursos.com | Admin123! |
| Estudiante | student@cursos.com | Student123! |

---

## 🛡️ Stack Tecnológico

- **Backend:** Node.js + Express.js
- **Base de datos:** SQLite (better-sqlite3)
- **Autenticación:** JSON Web Tokens (JWT)
- **Seguridad:** Helmet, bcryptjs, express-rate-limit, CORS
- **API terceros:** OpenWeatherMap
- **Frontend:** HTML5 + CSS3 + JavaScript Vanilla (SPA)
- **Logging:** Morgan
