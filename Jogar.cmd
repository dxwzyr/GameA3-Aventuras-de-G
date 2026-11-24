@echo off
setlocal
title Aventuras de G
where node.exe >nul 2>nul
if errorlevel 1 (
    echo Instale o Node.js 22.12 ou 24 para iniciar Aventuras de G.
    pause
    exit /b 1
)
node "%~dp0scripts\launcher.mjs"
if errorlevel 1 (
    pause
    exit /b 1
)
