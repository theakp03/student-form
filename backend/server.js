const express = require('express');
const cors = require('cors');
const path = require('path');
const { getPool, initializeDatabase } = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));

// Routes

// Get all students
app.get('/api/students', async (req, res) => {
    try {
        const pool = getPool();
        const [rows] = await pool.execute('SELECT * FROM students ORDER BY created_at DESC');
        res.json(rows);
    } catch (error) {
        console.error('Error fetching students:', error);
        res.status(500).json({ message: 'Error fetching students' });
    }
});

// Create new student
app.post('/api/students', async (req, res) => {
    try {
        const pool = getPool();
        const { name, email, phone, course, year, address } = req.body;
        
        // Basic validation
        if (!name || !email || !phone || !course || !year || !address) {
            return res.status(400).json({ message: 'All fields are required' });
        }
        
        // Validate year is a number
        if (isNaN(year) || year < 1 || year > 4) {
            return res.status(400).json({ message: 'Year must be a number between 1 and 4' });
        }
        
        // Check if email already exists
        try {
            const [existing] = await pool.execute('SELECT id FROM students WHERE email = ?', [email]);
            if (existing.length > 0) {
                return res.status(400).json({ message: 'Email already registered' });
            }
        } catch (error) {
            // Table might not exist yet, continue with insertion
            console.log('Table check failed, continuing...');
        }
        
        const [result] = await pool.execute(
            'INSERT INTO students (name, email, phone, course, year, address) VALUES (?, ?, ?, ?, ?, ?)',
            [name, email, phone, course, parseInt(year), address]
        );
        
        res.status(201).json({ 
            message: 'Student registered successfully',
            studentId: result.insertId 
        });
    } catch (error) {
        console.error('Error creating student:', error);
        
        if (error.code === 'ER_NO_SUCH_TABLE') {
            // Table doesn't exist, try to initialize database
            try {
                await initializeDatabase();
                // Retry the operation
                return handleRetry(req, res);
            } catch (initError) {
                return res.status(500).json({ message: 'Database not ready. Please try again.' });
            }
        }
        
        res.status(500).json({ message: 'Error creating student' });
    }
});

// Helper function to retry student creation after DB initialization
async function handleRetry(req, res) {
    try {
        const pool = getPool();
        const { name, email, phone, course, year, address } = req.body;
        
        const [result] = await pool.execute(
            'INSERT INTO students (name, email, phone, course, year, address) VALUES (?, ?, ?, ?, ?, ?)',
            [name, email, phone, course, parseInt(year), address]
        );
        
        res.status(201).json({ 
            message: 'Student registered successfully',
            studentId: result.insertId 
        });
    } catch (retryError) {
        console.error('Error in retry:', retryError);
        res.status(500).json({ message: 'Error creating student after database initialization' });
    }
}

// Get student by ID
app.get('/api/students/:id', async (req, res) => {
    try {
        const pool = getPool();
        const [rows] = await pool.execute('SELECT * FROM students WHERE id = ?', [req.params.id]);
        
        if (rows.length === 0) {
            return res.status(404).json({ message: 'Student not found' });
        }
        
        res.json(rows[0]);
    } catch (error) {
        console.error('Error fetching student:', error);
        res.status(500).json({ message: 'Error fetching student' });
    }
});

// Health check endpoint
app.get('/api/health', async (req, res) => {
    try {
        const pool = getPool();
        await pool.execute('SELECT 1');
        res.json({ status: 'OK', database: 'Connected' });
    } catch (error) {
        res.status(500).json({ status: 'Error', database: 'Disconnected', error: error.message });
    }
});

// Serve frontend
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// Error handling middleware
app.use((error, req, res, next) => {
    console.error('Unhandled error:', error);
    res.status(500).json({ message: 'Internal server error' });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({ message: 'Route not found' });
});

// Start server
async function startServer() {
    try {
        console.log('Initializing database...');
        await initializeDatabase();
        
        app.listen(PORT, () => {
            console.log(`Server running on http://localhost:${PORT}`);
            console.log('Health check available at: http://localhost:${PORT}/api/health');
        });
    } catch (error) {
        console.error('Failed to start server:', error);
        
        // Start server anyway for better user experience
        app.listen(PORT, () => {
            console.log(`Server running on http://localhost:${PORT} (Database initialization failed)`);
            console.log('Some features may not work properly');
        });
    }
}

startServer();