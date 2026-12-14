@echo off
rem One-time install for Karim Studio. Needs Node.js 20+ and Python 3.10+ installed.
cd /d "%~dp0"
echo [1/4] Installing the web app (npm)...
call npm install || goto :err
echo [2/4] Creating the Python environment...
if not exist "server\.venv\Scripts\python.exe" python -m venv server\.venv || goto :err
echo [3/4] Installing Whisper + face tracking...
"server\.venv\Scripts\python.exe" -m pip install --upgrade pip
"server\.venv\Scripts\python.exe" -m pip install -r server\requirements.txt || goto :err
echo [4/4] Sound effects pack...
"server\.venv\Scripts\python.exe" server\py\make_sfx.py assets\sfx
if not exist ".env" copy .env.example .env >nul
echo.
echo Done. Put your Claude API key in .env (ANTHROPIC_API_KEY=...), then double-click start.bat
pause
exit /b 0
:err
echo.
echo Setup failed. Copy the error above and send it to Claude.
pause
exit /b 1
