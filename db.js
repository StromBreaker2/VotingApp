const mongoose = require('mongoose');
require('dotenv').config();

// Prefer MongoDB Atlas in production, but keep local MongoDB as a development fallback.
const mongoURL = process.env.MONGODB_URL || process.env.MONGODB_URL_LOCAL;

if (!mongoURL) {
    throw new Error('Missing MongoDB connection string. Set MONGODB_URL for Atlas or MONGODB_URL_LOCAL for local development.');
}

// Set up MongoDB connection
mongoose.connect(mongoURL, {
    useNewUrlParser: true,
    useUnifiedTopology: true
}).catch((err) => {
    console.error('Initial MongoDB connection error:', err.message);
})

// Get the default connection
// Mongoose maintains a default connection object representing the MongoDB connection.
const db = mongoose.connection;

// Define event listeners for database connection

db.on('connected', () => {
    console.log('Connected to MongoDB server');
});

db.on('error', (err) => {
    console.error('MongoDB connection error:', err);
});

db.on('disconnected', () => {
    console.log('MongoDB disconnected');
});

// Export the database connection
module.exports = db;
