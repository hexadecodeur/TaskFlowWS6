const http = require('http');
const connectDB = require('./database');

// Import the PORT variable from config.js
const { PORT } = require('./config');

// Import the Express app from app.js
const app = require('./app');

// Create an HTTP server using the Express app
const server = http.createServer(app);

// Start the server after connecting to the database
const startServer = async () => {
  try {
    await connectDB();
    server.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

// Handle server errors
server.on('error', (error) => {
  console.error('Server error:', error);
});