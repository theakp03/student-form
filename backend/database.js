const mysql = require('mysql2');
require('dotenv').config();

// Create connection without database first (for initial setup)
const config = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true // Allow multiple SQL statements
};

// Create a connection for database initialization
const initConnection = mysql.createConnection(config);

// Create connection pool for the application
const createPool = (databaseName = process.env.DB_NAME || 'student_db') => {
    return mysql.createPool({
        ...config,
        database: databaseName,
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0
    });
};

let pool = createPool();

// Create database and table if they don't exist
const initializeDatabase = async () => {
    return new Promise(async (resolve, reject) => {
        try {
            // Create database if it doesn't exist
            await new Promise((resolve, reject) => {
                initConnection.query(
                    `CREATE DATABASE IF NOT EXISTS ${process.env.DB_NAME || 'student_db'}`,
                    (error) => {
                        if (error) reject(error);
                        else resolve();
                    }
                );
            });

            // Switch to the database
            await new Promise((resolve, reject) => {
                initConnection.query(
                    `USE ${process.env.DB_NAME || 'student_db'}`,
                    (error) => {
                        if (error) reject(error);
                        else resolve();
                    }
                );
            });

            // Create students table if it doesn't exist
            const createTableQuery = `
                CREATE TABLE IF NOT EXISTS students (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    name VARCHAR(100) NOT NULL,
                    email VARCHAR(100) UNIQUE NOT NULL,
                    phone VARCHAR(20) NOT NULL,
                    course VARCHAR(100) NOT NULL,
                    year INT NOT NULL,
                    address TEXT NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            `;

            await new Promise((resolve, reject) => {
                initConnection.query(createTableQuery, (error) => {
                    if (error) reject(error);
                    else resolve();
                });
            });

            console.log('Database initialized successfully');
            
            // Close the initialization connection
            initConnection.end();
            
            // Recreate pool with the database
            pool = createPool();
            
            resolve();
        } catch (error) {
            console.error('Error initializing database:', error);
            reject(error);
        }
    });
};

module.exports = {
    getPool: () => pool.promise(),
    initializeDatabase
};