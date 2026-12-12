const mongoose = require('mongoose');

// Define the User schema
const userSchema = new mongoose.Schema({
    email: {
        type: String,
        required: true,
        unique: true,
        // Use a regular expression to validate the email format
        match: [/.+\@.+\..+/, 'Please fill a valid email address']
    },
    password: {
        type: String,
        required: true
    },
    firstName: {
        type: String,
        required: true
    },
    lastName: {
        type: String,
        required: true
    },
    roles: {
        type: [String],
        enum: ['ROLE_USER', 'ROLE_MANAGER'],
        default: ['ROLE_USER'],
        required: true,
        // Custom validator to ensure that the roles array is not empty
        validate: {
            validator: function (v) {
                return v.length > 0;
            },
            message: 'User must have at least one role'
        },
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

// Create the User model
const User = mongoose.model('User', userSchema);

// Export the User model
module.exports = User;