@echo off
title Remotion Studio (Karim Studio)
cd /d "%~dp0"
echo.
echo  Remotion Studio: frame-by-frame view of your Karim Studio projects.
echo  Keep start.bat running too (it serves the videos). Close this window to stop.
echo.
call npx remotion studio --port=3123
if errorlevel 1 (
  echo.
  echo  Something went wrong. Is start.bat running? Did setup.bat finish?
  pause
)
