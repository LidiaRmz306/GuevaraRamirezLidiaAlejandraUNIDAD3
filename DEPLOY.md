# 🚀 Guía de Despliegue en la Nube — EduCursos Unidad 4

## Arquitectura de la infraestructura

```
Internet
   │
   ▼
┌─────────────────────────────────────┐
│  NGINX — Balanceador de Cargas      │  ← puerto 80 (HTTP→HTTPS) / 443 (HTTPS)
│  Certificado SSL/TLS (Let's Encrypt)│
└──────────────┬──────────────────────┘
               │  Round-Robin
       ┌───────┴───────┐
       ▼               ▼
 ┌──────────┐    ┌──────────┐
 │  app1    │    │  app2    │   ← Instancias Node.js (puerto 3000 interno)
 │ Node.js  │    │ Node.js  │
 └────┬─────┘    └────┬─────┘
      │               │
      └───────┬───────┘
              ▼
    ┌──────────────────┐
    │  SQLite / Disco  │   ← Volumen persistente compartido
    │  /app/data/      │
    └──────────────────┘
```

---

## Opción A — Despliegue en Render.com (recomendado)

### Pasos:

1. **Haz push del proyecto a GitHub** (con todos los archivos nuevos)

2. **Ve a [render.com](https://render.com)** → New → Blueprint

3. **Conecta tu repositorio** de GitHub

4. Render detectará el `render.yaml` automáticamente y configurará:
   - ✅ Servidor de aplicaciones (Docker)
   - ✅ Disco persistente (base de datos)
   - ✅ Certificado SSL/TLS automático (Let's Encrypt)
   - ✅ Dominio: `https://educursos-app.onrender.com`

5. **Agrega las variables de entorno** en el dashboard de Render:
   - `OPENWEATHER_API_KEY` = tu key de openweathermap.org
   - `JWT_SECRET` = cadena aleatoria larga (Render la puede generar)

6. ¡Listo! La app estará disponible en `https://educursos-app.onrender.com`

> **SSL/TLS:** Render gestiona automáticamente certificados Let's Encrypt
> para el dominio `.onrender.com` y para dominios personalizados.

---

## Opción B — Docker local (simula la nube)

### Requisitos previos
- Docker Desktop instalado
- OpenSSL instalado (para el certificado local)

### Pasos:

```bash
# 1. Clonar el repositorio
git clone https://github.com/TU_USUARIO/TU_REPO.git
cd cursos-app

# 2. Generar certificado SSL local (auto-firmado)
bash gen-ssl.sh

# 3. Crear archivo de entorno de producción
cp .env.example .env.production
# Edita .env.production y agrega tus valores reales

# 4. Construir y levantar toda la infraestructura
docker compose up --build -d

# 5. Ver logs del balanceador y las instancias
docker compose logs -f

# 6. Verificar que todo está corriendo
docker compose ps
```

La aplicación estará disponible en:
- `http://localhost` → redirige automáticamente a HTTPS
- `https://localhost` → app con SSL (acepta la advertencia del cert. auto-firmado)

```bash
# Verificar balanceo de cargas (ver que alterna entre app1 y app2):
for i in 1 2 3 4 5 6; do
  curl -sk https://localhost/api/courses/categories | head -c 50
  echo ""
done

# Detener todo
docker compose down

# Detener y eliminar volúmenes (borra la BD)
docker compose down -v
```

---

## Componentes de la infraestructura

| Componente | Tecnología | Descripción |
|-----------|-----------|-------------|
| **Servidor de aplicaciones** | Node.js + Express en Docker | 2 instancias en contenedor |
| **Servidor de base de datos** | SQLite en volumen Docker | Persistente en `/app/data/` |
| **Balanceo de cargas** | Nginx upstream round-robin | Distribuye entre app1 y app2 |
| **Configuración de dominio** | Render.com / nginx `server_name` | `educursos-app.onrender.com` |
| **Certificados de seguridad** | Let's Encrypt (Render) / OpenSSL local | TLS 1.2/1.3 automático |

---

## Variables de entorno requeridas en producción

| Variable | Descripción |
|----------|-------------|
| `NODE_ENV` | `production` |
| `PORT` | `10000` (Render lo asigna automáticamente) |
| `JWT_SECRET` | Secreto largo y aleatorio para firmar tokens |
| `JWT_EXPIRES_IN` | Duración de los tokens (`2h`) |
| `DB_PATH` | `/app/data/cursos.db` |
| `OPENWEATHER_API_KEY` | Key de openweathermap.org |
| `OPENWEATHER_CITY` | Ciudad para el widget del clima |
