$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$backendDir = Join-Path $projectRoot 'backend'
$envFile = Join-Path $backendDir '.env'
$exampleFile = Join-Path $backendDir '.env.example'

if (-not (Test-Path $envFile)) {
  Copy-Item $exampleFile $envFile
  Write-Host 'Created backend/.env. Please fill in database credentials before starting.' -ForegroundColor Yellow
  exit 1
}

$appPort = 8000
Get-Content $envFile | ForEach-Object {
  if ($_ -match '^ARTWHIMSY_APP_PORT=(\d+)$') {
    $appPort = [int]$matches[1]
  }
}

$listener = Get-NetTCPConnection -LocalPort $appPort -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
if ($listener) {
  $existingProcess = Get-Process -Id $listener.OwningProcess -ErrorAction SilentlyContinue
  if ($existingProcess) {
    if ($existingProcess.ProcessName -match '^python') {
      Write-Host "Stopping existing Python process on port $appPort (PID $($existingProcess.Id))..." -ForegroundColor Yellow
      Stop-Process -Id $existingProcess.Id -Force
      Start-Sleep -Seconds 1
    }
    else {
      Write-Host "Port $appPort is already used by process $($existingProcess.ProcessName) (PID $($existingProcess.Id)). Stop it first." -ForegroundColor Red
      exit 1
    }
  }
}

Set-Location $projectRoot
py -m uvicorn backend.main:app --host 0.0.0.0 --port $appPort --reload
