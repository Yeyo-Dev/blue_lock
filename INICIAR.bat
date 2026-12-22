@echo off
cd /d "%~dp0"
echo Iniciando servidor... abre http://localhost:3000 en el navegador
start "" http://localhost:3000
node servidor.js
pause
