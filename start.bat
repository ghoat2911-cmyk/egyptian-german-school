@echo off
title Egyptian German School - Learning Platform
cd /d "%~dp0"
echo.
echo   Egyptian German School - Learning Platform
echo   Starting server... your browser will open automatically.
echo.
python server.py
if errorlevel 1 (
  echo.
  echo   Could not start the server. Make sure Python 3.11+ is installed
  echo   and available as "python" in your PATH.
  echo.
  pause
)
