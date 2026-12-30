@echo off
title Practice Calls
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node from https://nodejs.org first, then open this again. & pause & exit /b 1)
node serve.js --open
pause
