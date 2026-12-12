const router = require('express').Router();
const auth = require('../middlewares/auth.middleware');
const projectController = require('../controllers/project.controller');


// Define routes for project operations
router.post('/', auth, projectController.createProject);
router.get('/', auth, projectController.getAllProjects);
router.get('/:id', auth, projectController.getProjectById);
router.patch('/:id', auth, projectController.updateProjectById);
router.delete('/:id', auth, projectController.deleteProjectById);

module.exports = router;