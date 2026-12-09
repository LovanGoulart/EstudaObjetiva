@echo off
chcp 65001 >nul
cd /d "%~dp0"
where py >nul 2>nul
if %errorlevel% equ 0 (
    py -3 scripts\start_local.py
) else (
    python scripts\start_local.py
)
if errorlevel 1 (
    echo.
    echo Se o Python nao foi encontrado, instale Python 3.10 ou superior e marque Add Python to PATH.
    pause
)
