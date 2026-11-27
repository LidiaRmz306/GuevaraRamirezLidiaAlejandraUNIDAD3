# ════════════════════════════════════════════════════════
#  STAGE 1 — Dependencias de producción
# ════════════════════════════════════════════════════════
FROM node:20-alpine AS deps

# Herramientas necesarias para compilar módulos nativos (better-sqlite3)
RUN apk add --no-cache python3 make g++

WORKDIR /app

# Copiar solo los manifiestos primero (cache layer)
COPY package*.json ./

# Instalar SOLO dependencias de producción
RUN npm ci --omit=dev

# ════════════════════════════════════════════════════════
#  STAGE 2 — Imagen final de producción
# ════════════════════════════════════════════════════════
FROM node:20-alpine AS runner

# Metadatos
LABEL maintainer="EduCursos App"
LABEL description="Plataforma de cursos online - Unidad 4"
LABEL version="1.0.0"

# Usuario no-root por seguridad
RUN addgroup -S appgroup && adduser -S appuser -G appgroup

WORKDIR /app

# Copiar dependencias compiladas desde la etapa anterior
COPY --from=deps /app/node_modules ./node_modules

# Copiar código fuente (excluyendo lo que está en .dockerignore)
COPY --chown=appuser:appgroup . .

# Crear directorio para la base de datos con permisos correctos
RUN mkdir -p /app/data && chown appuser:appgroup /app/data

# Cambiar al usuario sin privilegios
USER appuser

# Variables de entorno por defecto (se sobreescriben en producción)
ENV NODE_ENV=production
ENV PORT=3000
ENV DB_PATH=/app/data/cursos.db

# Puerto que expone la aplicación
EXPOSE 3000

# Health-check: verifica que el servidor responde
HEALTHCHECK --interval=30s --timeout=10s --start-period=15s --retries=3 \
  CMD wget -qO- http://localhost:3000/api/courses/categories || exit 1

# Comando de inicio
CMD ["node", "server.js"]
