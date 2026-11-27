@echo off
title D.A.L. Tech SaaS - Servidor Local
echo ========================================================
echo   Iniciando Plataforma Web D.A.L. Tech (SaaS Tesis)
echo ========================================================
echo.
cd /d "%~dp0"
echo Abriendo aplicacion en el navegador web...
start http://localhost:5173/
echo.
echo Ejecutando servidor Vite en puerto 5173...
call npx vite --port 5173 --host
pause

