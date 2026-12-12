const User = require('../models/user.model');

module.exports = async (req, res, next) => {
    try {

        // Retrieve the authenticated user
        const user = await User.findById(req.auth.userId).select('roles');

        // Check if the user exists
                if(!user)
            return res.status(401).json({message: 'Not Authorized'});

        // Check if the user has ROLE_MANAGER
        if (!user.roles.includes("ROLE_MANAGER"))
            return res.status(403).json({message: 'Forbidden'});

        // Call next()
        next();

    } catch (err) {
        console.error(err);
        res.status(500).json({message: 'Server error'});
    }
};