#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

echo "=================================================="
echo "  F1 Career & AI Overhaul (LibreCorsa) - Launcher"
echo "=================================================="
echo

if ! command -v node >/dev/null 2>&1; then
  echo "[ERRO] Node.js nao encontrado neste sistema."
  echo "Instale o Node.js 22 LTS (ex.: https://nodejs.org/ ou via nvm) e execute ./play.sh novamente."
  exit 1
fi

if ! command -v npm >/dev/null 2>&1; then
  echo "[ERRO] npm nao encontrado. Reinstale o Node.js 22 LTS e tente novamente."
  exit 1
fi

if [ ! -d "node_modules" ]; then
  echo "[1/3] Instalando dependencias (primeira execucao)..."
  npm install
fi

if [ ! -d "public/tracks/rwanda_official_short" ]; then
  echo "[2/3] Baixando pistas e carros de desenvolvimento..."
  npm run fetch-dev-content || echo "[AVISO] Nao foi possivel baixar todos os assets agora. Continuando..."
fi

if [ ! -d ".next" ] && [ ! -f "out/f1-career.html" ]; then
  echo "[3/3] Gerando build de producao (pode levar alguns minutos na primeira vez)..."
  npm run build
fi

URL="http://localhost:3000/f1-career"

(
  for _ in $(seq 1 30); do
    if node -e "fetch('$URL', { method: 'HEAD' }).then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))" >/dev/null 2>&1; then
      break
    fi
    sleep 0.5
  done
  if command -v wslview >/dev/null 2>&1; then
    wslview "$URL" >/dev/null 2>&1 || true
  elif grep -qi microsoft /proc/version 2>/dev/null && command -v cmd.exe >/dev/null 2>&1; then
    cmd.exe /c start "" "$URL" >/dev/null 2>&1 || true
  elif command -v xdg-open >/dev/null 2>&1; then
    xdg-open "$URL" >/dev/null 2>&1 || true
  elif command -v open >/dev/null 2>&1; then
    open "$URL" >/dev/null 2>&1 || true
  else
    echo "Abra manualmente no navegador: $URL"
  fi
) &

echo "Iniciando servidor em $URL ..."
echo "Pressione Ctrl+C para encerrar."
echo
exec npm run start
