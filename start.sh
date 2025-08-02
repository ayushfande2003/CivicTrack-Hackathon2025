#!/bin/bash

# CivicTrack Startup Script

echo "Starting CivicTrack application..."

# Check if Node.js is installed
if ! command -v node &> /dev/null
then
    echo "Node.js is not installed. Please install Node.js to run this application."
    exit 1
fi

# Check if PostgreSQL is installed
if ! command -v psql &> /dev/null
then
    echo "PostgreSQL is not installed. Please install PostgreSQL to run this application."
    exit 1
fi

# Check if dependencies are installed
if [ ! -d "node_modules" ]; then
    echo "Installing Node.js dependencies..."
    npm install
fi

# Check if database exists
echo "Checking database connection..."
if ! psql -U postgres -lqt | cut -d \| -f 1 | grep -qw civictrack; then
    echo "Database 'civictrack' does not exist. Creating database..."
    createdb civictrack
    echo "Applying schema to database..."
    psql -U postgres -d civictrack -f schema.sql
else
    echo "Database 'civictrack' already exists."
fi

echo "Starting CivicTrack server..."
echo "Visit http://localhost:3000 to view the application"
npm start
