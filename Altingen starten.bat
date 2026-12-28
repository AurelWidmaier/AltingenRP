@echo off
title Altingen (Fenster offen lassen)
cd /d "%~dp0"
start "" /min cmd /c "ping -n 2 127.0.0.1 >nul & start http://localhost:8420"
node game\server.mjs 8420
pause
