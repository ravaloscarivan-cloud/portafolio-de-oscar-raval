@echo off
title NEMI OPTIMIZER
color 0A
cd /d "%~dp0"
echo ==========================================
echo         N E M I   O P T I M I Z E R
echo ==========================================
if not exist "%~dp0python\pythonw.exe" ( echo [X] Falta la carpeta "python". Copie la carpeta completa. & pause & exit /b 1 )

:: Clave de acceso (3 intentos). Se compara su huella SHA-256, la clave no se guarda en este archivo
set /a INTENTOS=0
:pedir_clave
set /a INTENTOS+=1
set "CLAVE="
for /f "delims=" %%K in ('powershell -NoProfile -Command "$s=Read-Host '  Clave de acceso' -AsSecureString; $c=[Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($s)); $h=-join ([Security.Cryptography.SHA256]::Create().ComputeHash([Text.Encoding]::UTF8.GetBytes('nemi-optimizer-v3'+$c.Trim())) | ForEach-Object { $_.ToString('x2') }); if ($h -eq '9927a5d175b8c221caf26da5946fc74ec1d06eb8b6de19bfd75bcf3f6428ab91') { $c.Trim() }"') do set "CLAVE=%%K"
if not defined CLAVE (
  if %INTENTOS% GEQ 3 ( echo [X] Demasiados intentos. & pause & exit /b 1 )
  echo [!] Clave incorrecta, intente de nuevo.
  goto pedir_clave
)
echo [OK] Clave correcta.

:: Python portable (firmado por Python Software Foundation): pide Administrador (UAC) y abre la ventana
echo [OK] Iniciando NEMI OPTIMIZER...
start "" "%~dp0python\pythonw.exe" "%~dp0server.py" --portable --llave %CLAVE%
exit /b
