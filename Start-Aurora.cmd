@echo off
cd /d "%~dp0"
where.exe node >nul 2>nul
if errorlevel 1 (
 echo Can cai Node.js 22 hoac moi hon de ket noi Zalo. Co the mo index.html de choi ngoai tuyen.
 pause
 exit /b 1
)
node bridge/server.mjs --open
if errorlevel 1 pause
