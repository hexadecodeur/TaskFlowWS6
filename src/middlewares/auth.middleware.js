const jwt = require('jsonwebtoken');

module.exports = (req, res, next) => {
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

        // Store the authenticated user ID in req.auth
        req.auth = { userId: decodedToken.userId };

        // Call next()
        next();

    } catch (err) {
        return res.status(401).json({
            message: 'Invalid or expired token.'
        });
    }
};