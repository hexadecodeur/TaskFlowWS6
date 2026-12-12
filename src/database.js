const mongoose = require('mongoose');

// Import the MONGODB_URI variable from config.js
const { MONGODB_URI } = require('./config');

// Connect to MongoDB
const connectDB = async () => {
    try {
       await mongoose.connect(MONGODB_URI);
       console.log('MongoDB connected');
    } catch (err) {
    throw err;
    }
}


// Export the connectDB function
module.exports = connectDB;