@echo off
cd /d "%~dp0backend"
call npm install
start "" cmd /c "timeout /t 20 >nul & start http://localhost:5000"
npm start
pause
