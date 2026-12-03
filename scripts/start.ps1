# Starts DataShare after install.ps1 has been run once.
# Usage, from the project folder:  .\scripts\start.ps1
# Starts PostgreSQL, applies the migrations, then opens the API and the front
# in two PowerShell windows and the browser on http://localhost:4200.

$ErrorActionPreference = 'Continue'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

if (-not (Test-Path (Join-Path $root '.env'))) {
    throw '.env not found. Run .\scripts\install.ps1 first.'
}
if (-not (Test-Path (Join-Path $root 'vendor')) -or -not (Test-Path (Join-Path $root 'frontend\node_modules'))) {
    throw 'Dependencies missing. Run .\scripts\install.ps1 first.'
}

# 1. PostgreSQL, then wait until its healthcheck passes (60 seconds at most)
docker compose up -d db
if ($LASTEXITCODE -ne 0) { throw 'docker compose up failed. Is Docker Desktop running?' }

$ready = $false
for ($i = 0; $i -lt 60; $i++) {
    if ((docker inspect -f '{{.State.Health.Status}}' datashare-php-db 2>$null) -eq 'healthy') { $ready = $true; break }
    Start-Sleep -Seconds 1
}
if (-not $ready) { throw 'PostgreSQL did not become healthy after 60 seconds.' }
Write-Host 'PostgreSQL: ready'

# 2. Tables
php artisan migrate --force
if ($LASTEXITCODE -ne 0) { throw 'php artisan migrate failed.' }

# 3. API and front, each in its own window
Start-Process powershell -ArgumentList '-NoExit', '-Command', "Set-Location '$root'; php artisan serve --port=8086"
Start-Process powershell -ArgumentList '-NoExit', '-Command', "Set-Location '$root\frontend'; npm start"

# 4. Browser, once the front has had time to build
Start-Sleep -Seconds 15
Start-Process 'http://localhost:4200'

Write-Host ''
Write-Host 'DataShare is starting: http://localhost:4200 (API on port 8086).'
Write-Host 'Close the two PowerShell windows to stop it. The database keeps running: docker compose down to stop it.'
