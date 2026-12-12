// not sure

const router = require('express').Router();
const taskController = require('../controllers/task.controller');

// Define routes for task operations
router.post('/', taskController.createTask);
router.get('/', taskController.getAllTasks);
router.get('/:id', taskController.getTaskById);
router.put('/:id', taskController.updateTaskById);
router.delete('/:id', taskController.deleteTaskById);

module.exports = router;