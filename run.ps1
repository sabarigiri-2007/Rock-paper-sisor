# Neon Duel launcher for PowerShell
# Usage: .\run   or   .\run.ps1

$ErrorActionPreference = "Stop"

# Move to the project directory
Set-Location $PSScriptRoot

$venvPython = Join-Path $PSScriptRoot ".venv\Scripts\python.exe"

if (-not (Test-Path $venvPython)) {
    Write-Host "Creating virtual environment (.venv)..." -ForegroundColor Cyan
    python -m venv .venv
}

# Check if Flask is installed without triggering stderr errors in PowerShell 5.1
& $venvPython -c "import importlib.util, sys; sys.exit(0 if importlib.util.find_spec('flask') else 1)"
if ($LASTEXITCODE -ne 0) {
    Write-Host "Installing dependencies from requirements.txt..." -ForegroundColor Magenta
    & $venvPython -m pip install -r requirements.txt
}

Write-Host "Starting Neon Duel at http://127.0.0.1:5000 ..." -ForegroundColor Green
& $venvPython app.py
