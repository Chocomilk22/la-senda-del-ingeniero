#!/bin/bash
# Prepara la carpeta que se publica en Netlify: solo lo que el navegador necesita
# (sin código fuente, servidor de salas ni app de escritorio). El game.js ya viene firmado.
set -e
cd "$(dirname "$0")"
rm -rf dist && mkdir dist
cp -r index.html game.js lib assets CREDITS.txt 404.html _headers dist/
echo "dist listo: $(find dist -type f | wc -l) archivos"
