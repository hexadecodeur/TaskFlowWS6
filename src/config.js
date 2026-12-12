// Load environment variables from .env file
require('dotenv').config();
const PORT = process.env.PORT || 3000;

// Construct the MongoDB URI using environment variables
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://'+encodeURIComponent(process.env.DB_USER)+':' + encodeURIComponent(process.env.DB_PASSWORD) + '@cluster0.nk8isqb.mongodb.net/taskflow';

// Export the configuration variables
module.exports = { PORT, MONGODB_URI };