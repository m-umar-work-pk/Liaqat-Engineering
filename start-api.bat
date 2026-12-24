@echo off
title Liaqat Engineering API
cd /d "%~dp0server"
echo Starting API on http://localhost:5000 ...
node index.js
echo.
echo Server stopped. Press any key to close.
pause >nul
