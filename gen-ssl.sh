#!/bin/bash
# ════════════════════════════════════════════════════════
#  gen-ssl.sh — Genera certificado SSL auto-firmado para
#  pruebas locales con Docker.
#  En producción (Render), Let's Encrypt lo hace automático.
# ════════════════════════════════════════════════════════

echo "🔐 Generando certificado SSL auto-firmado para desarrollo local..."

mkdir -p ./nginx/ssl

openssl req -x509 -nodes -days 365 \
  -newkey rsa:2048 \
  -keyout ./nginx/ssl/key.pem \
  -out    ./nginx/ssl/cert.pem \
  -subj   "/C=MX/ST=Jalisco/L=Guadalajara/O=EduCursos/CN=localhost" \
  2>/dev/null

echo "✅ Certificados generados en ./nginx/ssl/"
echo "   cert.pem — Certificado público"
echo "   key.pem  — Llave privada"
echo ""
echo "⚠️  Este certificado es SOLO para desarrollo local."
echo "   En producción, Render provee TLS automático (Let's Encrypt)."
