const router = require('express').Router();
const auth = require('../middlewares/auth.middleware');
const tagController = require('../controllers/tag.controller');

// Define routes for tag operations
router.get('/:id/tags', auth, tagController.getProjectTags);
router.post('/:id/tags', auth, tagController.createTag);
router.patch('/:id', auth, tagController.updateTagById);
router.delete('/:id', auth, tagController.deleteTagById);

router.post('/:id/tags/:tagId', auth, tagController.associateTag);
router.delete('/:id/tags/:tagId', auth, tagController.dissociateTag);


module.exports = router;