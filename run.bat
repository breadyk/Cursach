@echo off
title Cursach Launcher

echo ========================================
echo   Cursach - Backend ^& Frontend Launcher
echo ========================================
echo.

cd /d "%~dp0"

echo [1/2] Starting backend (dotnet)...
start "Cursach Backend" cmd /c "cd /d progs\serverside && dotnet run"

echo [2/2] Starting frontend (bun)...
start "Cursach Frontend" cmd /c "cd /d progs\cursach2-front && bun run dev"

echo.
echo Both processes started in separate windows.
echo Backend:  http://localhost:5117
echo Frontend: http://localhost:5173
echo.
echo Close this window or press any key to exit...
pause >nul
