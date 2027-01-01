const jwt = require('jsonwebtoken');
const User = require('../models/user.model');
const mongoose = require('mongoose');

module.exports = async (req, res, next) => {
    try {

        // Retrieve the authorization header
        const auth = req.headers.authorization;

        // Check if the header exists and uses the Bearer scheme
        if (!auth || !auth.startsWith('Bearer ')) {
            return res.status(401).json({
                message: 'Authentication failed: Invalid token format.'
            });
        }

        // Extract the token
        const token = auth.split(' ')[1];

        // Verify the token
        const decodedToken = jwt.verify(token, process.env.JWT_SECRET);

        // Check if the user exists in the database
        if (!mongoose.isObjectIdOrHexString(decodedToken.userId)) {
            return res.status(401).json({
                message: 'Invalid user ID'
            });
        }

        // Retrieve the user from the database
        const user = await User.findById(decodedToken.userId)
            .select('roles');

        if (!user) {
            return res.status(401).json({
                message: 'User not found'
            });
        }

        // Store the authenticated user ID in req.auth
        req.auth = { userId: user._id.toString(), roles: user.roles };

        // Call next()
        next();

    } catch (err) {

        // Handle JWT errors
    if (err instanceof jwt.JsonWebTokenError) {
        return res.status(401).json({
            message: 'Invalid or expired token.'
        });
    }

    console.error(err);
    return res.status(500).json({
        message: 'Server error'
    });
    }
};