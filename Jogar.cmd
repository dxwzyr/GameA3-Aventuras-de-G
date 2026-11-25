@echo off
setlocal
title Aventuras de G
where node.exe >nul 2>nul
if errorlevel 1 (
    echo Instale o Node.js 22.12 ou 24 para iniciar Aventuras de G.
    pause
    exit /b 1
)
rem Atualiza o jogo com a versao mais recente do GitHub antes de abrir.
where git.exe >nul 2>nul
if errorlevel 1 (
    echo Git nao encontrado. Abrindo a versao instalada sem atualizar.
) else (
    echo Procurando atualizacoes do jogo...
    git -C "%~dp0." pull --ff-only origin main
    if errorlevel 1 echo Nao foi possivel atualizar agora. Abrindo a versao instalada.
)
node "%~dp0scripts\launcher.mjs"
if errorlevel 1 (
    pause
    exit /b 1
)
