@echo off
setlocal
cd /d "%~dp0frontend"

if not exist "node_modules" (
    echo Installing frontend dependencies...
    call npm install
)

echo Starting Property Rental Frontend on http://localhost:4200 ...
call npm start
pause
