@echo off
REM Neon Duel launcher for Windows Command Prompt
REM Usage: run   or   run.bat

cd /d "%~dp0"

if not exist ".venv\Scripts\python.exe" (
    echo Creating virtual environment ^(.venv^)...
    python -m venv .venv
)

".venv\Scripts\python.exe" -c "import flask" >nul 2>&1
if errorlevel 1 (
    echo Installing dependencies from requirements.txt...
    ".venv\Scripts\python.exe" -m pip install -r requirements.txt
)

echo Starting Neon Duel at http://127.0.0.1:5000 ...
".venv\Scripts\python.exe" app.py
