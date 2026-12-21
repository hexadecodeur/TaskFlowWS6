const router = require('express').Router();
const auth = require('../middlewares/auth.middleware');
const taskController = require('../controllers/task.controller');

// Define routes for task operations
router.post('/', auth, taskController.createTask);
router.get('/', auth, taskController.getAllTasks);
router.get('/:id', auth, taskController.getTaskById);
router.patch('/:id', auth, taskController.updateTaskById);
router.delete('/:id', auth, taskController.deleteTaskById);
router.patch('/:id/state', auth, taskController.updateTaskState);

module.exports = router;