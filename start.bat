@echo off
title CivicTrack Startup Script

echo Starting CivicTrack application...
echo.

REM Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo Node.js is not installed. Please install Node.js to run this application.
    pause
    exit /b 1
)

echo Node.js is installed.
echo.

REM Check if PostgreSQL is installed
psql --version >nul 2>&1
if %errorlevel% neq 0 (
    echo PostgreSQL is not installed. Please install PostgreSQL to run this application.
    pause
    exit /b 1
)

echo PostgreSQL is installed.
echo.

REM Check if dependencies are installed
if not exist "node_modules" (
    echo Installing Node.js dependencies...
    npm install
    echo.
)

REM Check if database exists
echo Checking database connection...
psql -U postgres -lqt | findstr /C:"civictrack" >nul 2>&1
if %errorlevel% neq 0 (
    echo Database 'civictrack' does not exist. Creating database...
    createdb civictrack
    echo Applying schema to database...
    psql -U postgres -d civictrack -f schema.sql
) else (
    echo Database 'civictrack' already exists.
)

echo.
echo Starting CivicTrack server...
echo Visit http://localhost:3000 to view the application
echo.
npm start

pause
