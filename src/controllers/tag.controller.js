const mongoose = require('mongoose');
const Project = require('../models/project.model');
const User = require('../models/user.model');
const Task = require('../models/task.model');
const Tag = require('../models/tag.model');
const Joi = require('joi');

// Controller function to get all tags
const getProjectTags = async (req, res) => {
    try {
        const projectId = req.params.id;
        const userId = req.auth.userId;

        // Validate projectId
        if (!mongoose.isObjectIdOrHexString(projectId)) {
            return res.status(400).json({
                message: 'Invalid project ID'
            });
        }

        // Check if authenticated user exists
        const user = await User.exists({ _id: userId });

        if (!user) {
            return res.status(401).json({ message: 'Unauthorized, please register or login' });
        }

        // Find project in MongoDB

        // Check if project exists

        // Check if user is a member

        // Check user authorization

        // Find project tags and sort alphabetically
        const tags = await Tag.find({
            
        }).sort({
            
        });

        // Return HTTP 200 with tags
        res.status(200).json(tags);

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Controller function to create a new tag
const createTag = async (req, res) => {
    try {
        const projectId = req.params.id;
        // Define Joi schema
        const schema = Joi.object({
            name: Joi.string().required().trim().min(1).max(30).lowercase()
        }).required();

        // Validate request body
        const { error, value } = schema.validate(req.body);

        // Return HTTP 400 if validation fails
        if (error) {
            return res.status(400).json({
                message: error.details[0].message
            });
        }

        // Validate project ID
        if (!mongoose.isObjectIdOrHexString(projectId)) {
            return res.status(400).json({
                message: 'Invalid project ID'
            });
        }

        // Retrieve the authenticated user ID
        const userId = req.auth.userId;
        if (!userId) {
            return res.status(401).json({ message: 'Unauthorized, please register or login'});
        }

        // Check if user exists
        const user = await User.exists({ _id: userId });

        if (!user) {
            return res.status(401).json({
                message: 'User not found'
            });
        }

        // Find project in MongoDB
        const existingProject = await Project.findById(projectId);

        // Check if project exists
        if (!existingProject) {
            return res.status(404).json({
                message: 'Project not found'
            });
        }

        // Check if user has the necessary permissions        
        const isMember = existingProject.members.some(
            member => member.equals(userId)
        );

        if (!isMember) {
            return res.status(403).json({
                message: 'Access denied'
            });
        }

        // Retrieved validated tag data
        const { name } = value;

        // Check if tag already exists
        const existingTag = await Tag.findOne({ name, project: projectId });

        if (existingTag) {
            return res.status(409).json({ message: 'Tag already exists in this project'});
        }

        // Define the tag
        const tag = new Tag({ name, project: projectId });

        await tag.save();

        res.status(201).json(tag);

    } catch (error) {

        if (error.code === 11000) {
            return res.status(409).json({
                message: 'Tag already exists in this project'
            });
        }

        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Controller function to update a tag by ID
const updateTagById = async (req, res) => {
    try {
        const tag = await Tag.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!tag) {
            return res.status(404).json({ message: 'Tag not found' });
        }
        res.status(200).json(tag);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Controller function to delete a tag by ID
const deleteTagById = async (req, res) => {
    try {
        const tag = await Tag.findByIdAndDelete(req.params.id);
        if (!tag) {
            return res.status(404).json({ message: 'Tag not found' });
        }
        res.status(200).json({ message: 'Tag deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Controller function to associate tag to a project
associateTag

// Controller function to dissocaite a tag from a project
dissociateTag

// Export the controller functions
module.exports = {
    createTag,
    getProjectTags,
    updateTagById,
    deleteTagById
};