@echo off
rem Starts Karim Studio and opens it in your browser once it is ready.
cd /d "%~dp0"
title Karim Studio

where npm >nul 2>nul || (
  echo Node.js is not installed. Install it from https://nodejs.org then run this again.
  pause
  exit /b 1
)
if not exist "node_modules" (
  echo First start: installing, this takes a few minutes...
  call setup.bat
)

rem Already running? Just open it.
powershell -NoProfile -Command "try{(New-Object Net.Sockets.TcpClient('localhost',5173)).Close();exit 0}catch{exit 1}"
if %errorlevel%==0 (
  echo Karim Studio is already running. Opening it...
  start "" http://localhost:5173
  timeout /t 3 >nul
  exit /b 0
)

echo Starting Karim Studio... the browser opens by itself when it is ready.
echo Keep this window open while you edit. Close it to stop the studio.
echo.
start "" /b powershell -NoProfile -WindowStyle Hidden -Command "for($i=0;$i -lt 90;$i++){try{(New-Object Net.Sockets.TcpClient('localhost',8790)).Close();(New-Object Net.Sockets.TcpClient('localhost',5173)).Close();Start-Sleep 1;Start-Process 'http://localhost:5173';break}catch{Start-Sleep 1}}"
call npm run dev

echo.
echo Karim Studio stopped. If you see a red error above, take a screenshot and send it to Claude.
pause
