@echo off
setlocal enabledelayedexpansion

echo ============================================
echo   E2E TEST SUITE - Tahsin App
echo ============================================
echo.

:: Check Docker
docker --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [FAIL] Docker tidak ditemukan. Install Docker Desktop dulu.
    pause
    exit /b 1
)

:: Check Newman
newman --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [INFO] Menginstall Newman...
    npm install -g newman
)

cd /d "%~dp0"

:: Step 1: Start Docker containers
echo [1/5] Menjalankan Docker containers...
docker compose up -d
if %errorlevel% neq 0 (
    echo [FAIL] Gagal start Docker compose
    pause
    exit /b 1
)
echo [OK] Containers started

:: Step 2: Wait for DB + migrations
echo [2/5] Menunggu database dan migrasi selesai...
echo     (Ini bisa makan waktu 30-60 detik pertama kali)
timeout /t 10 /nobreak >nul

:: Check monolith ready
:wait_monolith
docker logs tahsin-monolith --tail 5 2>nul | find "Migrations done" >nul
if %errorlevel% neq 0 (
    timeout /t 5 /nobreak >nul
    goto wait_monolith
)
echo [OK] Monolith ready

:: Check modulith ready
:wait_modulith
docker logs tahsin-modulith --tail 5 2>nul | find "Migrations done" >nul
if %errorlevel% neq 0 (
    timeout /t 5 /nobreak >nul
    goto wait_modulith
)
echo [OK] Modulith ready

:: Step 3: Run seed
echo [3/5] Menjalankan seed data...
docker exec tahsin-monolith npx prisma db seed 2>nul
echo [OK] Monolith seeded
docker exec tahsin-modulith npx prisma db seed 2>nul
echo [OK] Modulith seeded

echo [OK] Seed selesai

:: Step 4: Run E2E test via Node.js script
echo [4/5] Menjalankan E2E test...

:: Test Monolith
echo.
echo ~~~~~ Monolith ~~~~~
set MODE=monolith
set BASE_URL=http://localhost:3001/api
cd evidence
node e2e-test.js

:: Test Modulith
echo.
echo ~~~~~ Modulith ~~~~~
set MODE=modulith
set BASE_URL=http://localhost:3000/api
node e2e-test.js

:: Step 5: Run via Newman (Postman collection)
echo [5/5] Menjalankan Newman (Postman collection)...
cd ..

:: Newman - Monolith
echo.
echo ~~~~~ Newman: Monolith ~~~~~
newman run "Tahsin App.postman_collection.json" ^
    -e "Monolith Environment.postman_environment.json" ^
    --reporters cli,json ^
    --reporter-json-export "evidence\api-testing\monolith\newman-report.json" ^
    --delay-request 300 2>nul

:: Newman - Modulith
echo.
echo ~~~~~ Newman: Modulith ~~~~~
newman run "Tahsin App.postman_collection.json" ^
    -e "Modulith Environment.postman_environment.json" ^
    --reporters cli,json ^
    --reporter-json-export "evidence\api-testing\modular-monolith\newman-report.json" ^
    --delay-request 300 2>nul

echo.
echo ============================================
echo   E2E TEST SELESAI
echo   Lihat hasil di evidence\api-testing\
echo ============================================
pause