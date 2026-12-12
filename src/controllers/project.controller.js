//not sure

const mongoose = require('mongoose');
const Project = require('../models/project.model');

// Controller function to create a new project
const createProject = async (req, res) => {
    try {
        const { title, description, startDate, owner } = req.body;
        const project = new Project({ title, description, startDate, owner });
        await project.save();
        res.status(201).json(project);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

// Controller function to get all projects
const getAllProjects = async (req, res) => {
    try {
        const userId = req.auth.userId;

        const projects = await Project.find({
            $or: [
                { owner: userId },
                { members: userId }

            ]
        });

        res.status(200).json(projects);

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Controller function to get a project by ID
const getProjectById = async (req, res) => {
    try {
        const project = await Project.findById(req.params.id);
        if (!project) {
            return res.status(404).json({ message: 'Project not found' });
        }
        res.status(200).json(project);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Controller function to update a project by ID + AUTH changer findbyidandupdate
// entre 44 53 faut le faire en 2 étapes
const updateProjectById = async (req, res) => {
    try {
        const project = await Project.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!project) {
            return res.status(404).json({ message: 'Project not found' });
        }
        res.status(200).json(project);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
    if(project.owner._id != req.auth.userId)
        return res.status(403).json({ message: 'Unauthorized'});
};

// Controller function to delete a project by ID
const deleteProjectById = async (req, res) => {
    try {
        const project = await Project.findByIdAndDelete(req.params.id);
        if (!project) {
            return res.status(404).json({ message: 'Project not found' });
        }
        res.status(200).json({ message: 'Project deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Export the controller functions
module.exports = {
    createProject,
    getAllProjects,
    getProjectById,
    updateProjectById,
    deleteProjectById
};