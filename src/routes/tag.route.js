// not sure

const router = require('express').Router();
const tagController = require('../controllers/tag.controller');

// Define routes for tag operations
router.post('/', tagController.createTag);
router.get('/', tagController.getAllTags);
router.get('/:id', tagController.getTagById);
router.put('/:id', tagController.updateTagById);
router.delete('/:id', tagController.deleteTagById);

module.exports = router;