#!/bin/bash
cd "$(dirname "$0")/server"
echo "Servidor de La Senda del Ingeniero. Abre http://localhost:8080 en el navegador."
echo "No cierres esta ventana mientras juegas. Ctrl+C para apagar."
node server.js
