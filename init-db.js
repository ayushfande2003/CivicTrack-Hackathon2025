const { Client } = require('pg');
require('dotenv').config();

// Database connection function
const connectDB = () => {
  return new Client({
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: 'postgres', // Connect to default database first
    password: process.env.DB_PASSWORD || 'postgres',
    port: process.env.DB_PORT || 5432,
  });
};

// Database connection function for civictrack database
const connectCivicTrackDB = () => {
  return new Client({
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: 'civictrack',
    password: process.env.DB_PASSWORD || 'postgres',
    port: process.env.DB_PORT || 5432,
  });
};

const fs = require('fs');

async function initDB() {
  let client;
  
  try {
    // Connect to default postgres database
    client = connectDB();
    await client.connect();
    
    // Create civictrack database if it doesn't exist
    const dbExists = await client.query("SELECT 1 FROM pg_database WHERE datname = 'civictrack'");
    if (dbExists.rowCount === 0) {
      console.log('Creating civictrack database...');
      await client.query('CREATE DATABASE civictrack');
      console.log('Database civictrack created successfully');
    } else {
      console.log('Database civictrack already exists');
    }
    
    await client.end();
    
    // Connect to civictrack database
    client = connectCivicTrackDB();
    await client.connect();
    
    // Read and execute schema.sql
    const schema = fs.readFileSync('schema.sql', 'utf8');
    console.log('Executing schema...');
    await client.query(schema);
    console.log('Schema executed successfully');
    
    await client.end();
    console.log('Database initialization completed');
  } catch (err) {
    console.error('Error initializing database:', err);
    if (client) await client.end();
  }
}

initDB();
