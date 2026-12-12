const express = require('express');
const auth = require('../middlewares/auth.middleware');
const role = require('../middlewares/role.middleware');
const router = express.Router();

const userController = require('../controllers/user.controller');

// Define routes for user operations
router.post('/register', userController.register);
router.post('/login', userController.login);
router.get('/me', auth, userController.getMe);
router.get('/manager-test', auth, role, (req, res) => {
    res.status(200).json({message: 'Manager access granted'});
});
router.get('/:id', auth, userController.getUserById);

module.exports = router;