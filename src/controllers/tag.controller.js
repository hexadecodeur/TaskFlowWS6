const mongoose = require('mongoose');
const Project = require('../models/project.model');
const User = require('../models/user.model');
const Task = require('../models/task.model');
const Tag = require('../models/tag.model');
const Joi = require('joi');

// Controller function to get all tags
const getProjectTags = async (req, res) => {
    try {
        const tags = await Tag.find();
        res.status(200).json(tags);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Controller function to create a new tag
const createTag = async (req, res) => {
    try {
        // Define Joi schema
        const { name } = req.body;
        const tag = new Tag({ name });
        await tag.save();
        res.status(201).json(tag);
    } catch (error) {
        res.status(400).json({ message: error.message });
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