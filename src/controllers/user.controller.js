const User = require('../models/user.model');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const passwordValidator = require('password-validator');
const mongoose = require('mongoose');

// Controller function to create a new user
exports.register = async (req, res) => {
    try {
        const { email, password, firstName, lastName } = req.body;
        if(!email || !password || !firstName || !lastName)
            return res.status(400).json({message: 'All fields are required'});

        // Validate password format
        const schema = new passwordValidator();
        schema.is().min(8).has().uppercase().has().digits().has().not().spaces();

        if(!schema.validate(password)){
            return res.status(400).json({message: 'Password is too weak'});
        }

        // Check if the email is already in use
        const existingUser = await User.findOne({ email });
        if(existingUser)
            return res.status(400).json({message: 'This email is already in use'});

        // Hash the password before saving the user
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create a new user instance and save it to the database
        const newUser = new User({
            email,
            password: hashedPassword,
            firstName,
            lastName,
        });
        await newUser.save();
        res.status(201).json({
            message: 'User created successfully',
            user: {
                id: newUser._id,
                email: newUser.email,
                firstName: newUser.firstName,
                lastName: newUser.lastName,
                roles: newUser.roles
            }
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({message: 'Server error'});
    }
};

// Controller function to login a user and return a JWT token
exports.login = async (req, res) => {
    try {
        // Validate the request body
        if(!req.body?.email || !req.body?.password)
            return res.status(400).json({message: 'Email and password are required'});
        const { email, password } = req.body;

        // Check if the user exists in the database
        const existingUser = await User.findOne({ email });
        if(!existingUser)
            return res.status(401).json({message: 'Invalid credentials'});

        // Compare the provided password with the hashed password in the database
        const isPasswordCorrect = await bcrypt.compare(password, existingUser.password);
        if(!isPasswordCorrect)
            return res.status(401).json({message: 'Invalid credentials'});

        // Generate a JWT token for the authenticated user
        const token = jwt.sign(
            {userId: existingUser._id},
            process.env.JWT_SECRET,
            {expiresIn: '7d'}
        );
        res.status(200).json({
            message: 'Login successful',
            token,
            user: {
                id: existingUser._id,
                email: existingUser.email,
                firstName: existingUser.firstName,
                lastName: existingUser.lastName,
                roles: existingUser.roles
            }
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({message: 'Server error'});
    }
};

// Controller function to get a user by ID
exports.getUserById = async (req, res) => {
    try {
        // Validate the user ID format
        if (!mongoose.isObjectIdOrHexString(req.params.id)) {
            return res.status(400).json({message: 'Invalid user ID'});
        }
        const user = await User.findById(req.params.id).select('-password');
        if(!user)
            return res.status(404).json({message: 'User not found'});
        res.status(200).json(user);
    } catch (err) {
        console.error(err);
        res.status(500).json({message: 'Server error'});
    }
};

// Controller function to get the current authenticated user
exports.getMe = async (req, res) => {
    try {
        // Validate the user ID format
        if (!mongoose.isObjectIdOrHexString(req.auth.userId)) {
            return res.status(401).json({message: 'Not Authorized'});
        }
        const user = await User.findById(req.auth.userId).select('-password');
        if(!user)
            return res.status(401).json({message: 'Not Authorized'});
        res.status(200).json(user);
    } catch (err) {
        console.error(err);
        res.status(500).json({message: 'Server error'});
    }
};