# Prepares DataShare (PHP API + Angular front) on this machine.
# Usage, from the project folder:  .\scripts\install.ps1
# The script does not start the application. It installs the dependencies,
# creates .env, starts PostgreSQL, runs the migrations and the PHP tests.

$ErrorActionPreference = 'Continue'   # Docker writes progress to stderr; we check $LASTEXITCODE ourselves
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

function Test-Tool($name) {
    return [bool](Get-Command $name -ErrorAction SilentlyContinue)
}

function New-Secret([int]$bytes) {
    $buffer = New-Object byte[] $bytes
    $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
    $rng.GetBytes($buffer)
    return ([BitConverter]::ToString($buffer) -replace '-', '').ToLower()
}

function Get-EnvValue($key) {
    $line = Get-Content (Join-Path $root '.env') | Where-Object { $_ -match "^$key=" } | Select-Object -First 1
    if ($null -eq $line) { return $null }
    return $line.Substring($key.Length + 1)
}

function Set-EnvValue($key, $value) {
    $path = Join-Path $root '.env'
    $lines = @(Get-Content $path)
    if (($lines | Where-Object { $_ -match "^$key=" }).Count -gt 0) {
        $lines = $lines | ForEach-Object { if ($_ -match "^$key=") { "$key=$value" } else { $_ } }
    } else {
        $lines += "$key=$value"
    }
    # Without BOM: a BOM at the start of .env would corrupt the first variable name
    [IO.File]::WriteAllLines($path, [string[]]$lines, (New-Object Text.UTF8Encoding($false)))
}

# 1. Check the prerequisites
foreach ($tool in 'php', 'composer', 'node', 'npm', 'docker') {
    if (-not (Test-Tool $tool)) {
        throw "Missing tool: $tool. Install it, open a new terminal, then run this script again."
    }
}
Write-Host 'Prerequisites: OK'

# 2. PHP dependencies, needed before any artisan command
composer install --no-interaction
if ($LASTEXITCODE -ne 0) { throw 'composer install failed.' }

# 3. Create .env from .env.example, with random secrets, if it does not exist yet
$envFile = Join-Path $root '.env'
if (-not (Test-Path $envFile)) {
    Copy-Item (Join-Path $root '.env.example') $envFile
    php artisan key:generate
    if ($LASTEXITCODE -ne 0) { throw 'php artisan key:generate failed.' }

    Set-EnvValue 'DB_CONNECTION' 'pgsql'
    Set-EnvValue 'DB_HOST' '127.0.0.1'
    Set-EnvValue 'DB_PORT' '5432'
    Set-EnvValue 'DB_DATABASE' 'datashare'
    Set-EnvValue 'DB_USERNAME' 'datashare'
    Set-EnvValue 'DB_PASSWORD' (New-Secret 24)
    Set-EnvValue 'JWT_SECRET' (New-Secret 48)
    Set-EnvValue 'JWT_TTL_MINUTES' '1440'
    Set-EnvValue 'COMPOSE_PROJECT_NAME' 'datashare_php'
    Write-Host '.env created with random secrets'
} else {
    Write-Host '.env kept as it is'
}

$dbName = Get-EnvValue 'DB_DATABASE'
$dbUser = Get-EnvValue 'DB_USERNAME'

# 4. Start PostgreSQL and wait until it accepts connections (30 seconds at most)
docker compose up -d
if ($LASTEXITCODE -ne 0) { throw 'docker compose up failed. Is Docker Desktop running?' }

$ready = $false
for ($i = 0; $i -lt 30; $i++) {
    docker exec datashare-php-db pg_isready -U $dbUser -d $dbName *> $null
    if ($LASTEXITCODE -eq 0) { $ready = $true; break }
    Start-Sleep -Seconds 1
}
if (-not $ready) { throw 'PostgreSQL did not answer after 30 seconds.' }
Write-Host 'PostgreSQL: ready'

# 5. Tables and API tests
php artisan migrate --force
if ($LASTEXITCODE -ne 0) { throw 'php artisan migrate failed.' }

php artisan test
if ($LASTEXITCODE -ne 0) { throw 'The API tests fail.' }
Write-Host 'API: installed and tested'

# 6. Angular dependencies
Set-Location (Join-Path $root 'frontend')
npm install
if ($LASTEXITCODE -ne 0) { throw 'npm install failed.' }
Write-Host 'Front: dependencies installed'

Write-Host ''
Write-Host 'Installation finished. To start the application:'
Write-Host '  1. php artisan serve --port=8086     (in the project folder)'
Write-Host '  2. npm start                         (in frontend)'
Write-Host '  3. Open http://localhost:4200'
