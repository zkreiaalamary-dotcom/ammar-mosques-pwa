@echo off
title AMMAR — عمار (مساجد السعودية)
cd /d "%~dp0"
echo Starting AMMAR Offline-First 3D PWA on http://localhost:4173 ...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\serve-dist.ps1"
pause
