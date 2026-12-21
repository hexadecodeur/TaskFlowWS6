const express = require('express');
// Create an instance of the Express application
const app = express();

// Middleware to parse JSON request bodies
app.use(express.json());

// Define a simple route for testing
app.get('/', (req, res) => {
  res.json({ message: 'Hello, World!' });
});

// Import the user routes
const userRoutes = require('./routes/user.route');
app.use('/api/users', userRoutes);

const projectsRoutes = require('./routes/project.route');
app.use('/api/projects', projectsRoutes);

const taskRoutes = require('./routes/task.route');
app.use('/api/tasks', taskRoutes);

// Export the Express app for use in other files
module.exports = app;