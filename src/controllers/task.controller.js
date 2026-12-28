const mongoose = require('mongoose');
const Project = require('../models/project.model');
const User = require('../models/user.model');
const Task = require('../models/task.model');
const Tag = require('../models/tag.model');
const Joi = require('joi');

// Controller function to create a new task
const createTask = async (req, res) => {
    try {

        // Define Joi validation schema
        const schema = Joi.object({
            title: Joi.string().required().trim().min(1),
            description: Joi.string().optional().allow('', null),
            dueAt: Joi.date().required(),
            priority: Joi.string().required().valid('Low', 'Medium', 'High'),
            project: Joi.string().required(),
            assignedTo: Joi.string().optional(),
            tags: Joi.array().optional().items(Joi.string().lowercase()).unique().default([])
        }).required();

        // Validate request body
        const { error, value } = schema.validate(req.body);

        // Return HTTP 400 if validation fails
        if (error) {
            return res.status(400).json({
                message: error.details[0].message
            });
        }

        // Retrieved validated task data
        const { title, description, dueAt, priority, project, assignedTo, tags } = value;

        // Validate project ID (inutile)
        if (!mongoose.isObjectIdOrHexString(project)) {
            return res.status(400).json({
                message: 'Invalid project ID'
            });
        }

        // Validate assignedTo user ID (inutile)
        if (assignedTo !== undefined && !mongoose.isObjectIdOrHexString(assignedTo)) {
            return res.status(400).json({
                message: 'Invalid user ID'
            });
        }

        // Validate tags ID (inutile)
        if (!tags.every(tagId => mongoose.isObjectIdOrHexString(tagId))) {
            return res.status(400).json({
                message: 'Invalid tag ID'
            });
        }

        // Retrieve the authenticated user ID
        const userId = req.auth.userId;
        if (!userId) {
            return res.status(401).json({ message: 'Unauthorized, please register or login'});
        }

        // Check if user exists
        const user = await User.findById(userId).select('roles');

        if (!user) {
            return res.status(401).json({
                message: 'User not found'
            });
        }

        // Find project in MongoDB
        const existingProject = await Project.findById(project);

        // Check if project exists
        if (!existingProject) {
            return res.status(404).json({
                message: 'Project not found'
            });
        }

        // Check if user has the necessary permissions
        const isOwner = existingProject.owner.equals(userId);

        const isManager = user.roles.includes('ROLE_MANAGER');
        
        const isMember = existingProject.members.some(
            member => member.equals(userId)
        );

        const isAuthorized = isOwner || (isManager && isMember);

        if (!isAuthorized) {
            return res.status(403).json({
                message: 'Access denied'
            });
        }

        // Check if assignedTo user belongs to the project
        if (assignedTo !== undefined) {

            const existingUser = await User.exists({ _id: assignedTo });

            if (!existingUser) {
                return res.status(400).json({
                    message: 'Assigned user not found'
                });
            }

            const isAssignedMember = existingProject.members.some(
                member => member.equals(assignedTo)
            );

            if (!isAssignedMember) {
                return res.status(400).json({
                    message: 'Assigned user is not a member of the project'
                });
            }
        }

        // Find tags in MongoDB
        const existingTagsCount = await Tag.countDocuments({
            _id: { $in: tags }
        });

        // Check if tags exist
        if (existingTagsCount !== tags.length) {
            return res.status(400).json({
                message: 'Invalid tag ID'
            });
        }

        // Define the task
        const task = new Task({
            title,
            description,
            dueAt,
            priority,
            project,
            assignedTo,
            tags
        });

        // Save the task
        await task.save();

        // Return status OK
        res.status(201).json(task);

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Controller function to get all tasks of a user
const getAllTasks = async (req, res) => {
    try {
        const userId = req.auth.userId;

        // Check if authenticated user exists
        const user = await User.exists({ _id: userId });

        if (!user) {
            return res.status(401).json({ message: 'Unauthorized, please register or login' });
        }

        // Find accessible projects (owner OR member)
        const accessibleProjects = await Project.find({
            $or: [
                { owner: userId },
                { members: userId }
            ]
        }).select('_id');

        // Extract project IDs into an array
        const projectIds = accessibleProjects.map(project => project._id);

        // Find tasks using project IDs
        const tasks = await Task.find({ project: { $in: projectIds } });

        // Return HTTP 200 with tasks
        res.status(200).json(tasks);

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Controller function to get a task by ID
const getTaskById = async (req, res) => {
    try {

        // Verify if the authenticated user exists
        const userId = req.auth.userId;

        const user = await User.exists({ _id: userId });

        if (!user) {
            return res.status(401).json({ message: 'Unauthorized, please register or login' });
        }

        // Check if the task ID is valid
        if (!mongoose.isObjectIdOrHexString(req.params.id)) {
            return res.status(400).json({ message: 'Invalid task ID' });
        }

        // Check if the task exists
        const task = await Task.findById(req.params.id);
        if (!task) {
            return res.status(404).json({ message: 'Task not found' });
        }

        // Check if the project of the task exists
        const project = await Project.findById(task.project);
        if (!project) {
            return res.status(404).json({ message: 'Project not found' });
        }

        // Check if the user has access to the project
        const isOwner = project.owner.equals(userId);
        const isMember = project.members.some(member => member.equals(userId));

        const isAuthorized = isOwner || isMember;

        if (!isAuthorized) {
            return res.status(403).json({ message: 'Access denied' });
        }

        // Return status OK
        res.status(200).json(task);

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Controller function to update a task by ID
const updateTaskById = async (req, res) => {
    try {

        // Define Joi validation schema
        const schema = Joi.object({
            title: Joi.string().optional().trim().min(1),
            description: Joi.string().optional().allow('', null),
            dueAt: Joi.date().optional(),
            priority: Joi.string().optional().valid('Low', 'Medium', 'High'),
            assignedTo: Joi.string().optional().allow(null),
            tags: Joi.array().optional().items(Joi.string().lowercase()).unique()
        }).min(1).required();

        // Validate request body
        const { error, value } = schema.validate(req.body);

        // Return HTTP 400 if validation fails
        if (error) {
            return res.status(400).json({ message: error.details[0].message });
        }

        // Verify user authorization
        const userId = req.auth.userId;

        const user = await User.findById(userId).select('roles');

        if (!user) {
            return res.status(401).json({ message: 'Unauthorized, please register or login' });
        }

        // Check if the task ID is valid
        if (!mongoose.isObjectIdOrHexString(req.params.id)) {
            return res.status(400).json({ message: 'Invalid task ID' });
        }

        // Retrieve validated task data
        const { assignedTo, tags } = value;

        // Check if the task exists
        const task = await Task.findById(req.params.id);
        if (!task) {
            return res.status(404).json({ message: 'Task not found' });
        }

        // Check if the project of the task exists
        const project = await Project.findById(task.project);
        if (!project) {
            return res.status(404).json({ message: 'Project not found' });
        }

        // Check if user has the necessary permissions
        const isOwner = project.owner.equals(userId);
        const isManager = user.roles.includes('ROLE_MANAGER');
        const isMember = project.members.some(member => member.equals(userId));
        const isAuthorized = isOwner || (isManager && isMember);
        if (!isAuthorized) {
            return res.status(403).json({ message: 'Access denied' });
        }

        // Check if assignedTo is provided
        if (assignedTo !== undefined && assignedTo !== null) {

        // Validate assignedTo ObjectId
        if (!mongoose.isObjectIdOrHexString(assignedTo)) {
            return res.status(400).json({ message: 'Invalid user ID' });
        }

        // Check if assigned user exists
        const existingUser = await User.exists({ _id: assignedTo });
        if (!existingUser) {
            return res.status(400).json({ message: 'Assigned user not found' });
        }

        // Check if assigned user belongs to the project
        const isAssgnedMember = project.members.some(
            member => member.equals(assignedTo)
        );
        if (!isAssgnedMember) {
            return res.status(400).json({ message: 'Assigned user is not a member of the project' });
        }
        }

        // Check if tags exist
        if (tags !== undefined) {

            // Validate tags ObjectIds
            if (!tags.every(tagId => mongoose.isObjectIdOrHexString(tagId))) {
                return res.status(400).json({ message: 'Invalid tag ID' });
            }

            // Count existing tags
            const existingTagsCount = await Tag.countDocuments({
                _id: { $in: tags }
            });

            // Compare the number of tags
            if (existingTagsCount !== tags.length) {
                return res.status(400).json({ message: 'Invalid tag ID' });
            }
        }

        // Update the task
        task.set(value);

        // Save updated task in MongoDB
        await task.save();

        // Return status OK
        res.status(200).json(task);

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Controller function to delete a task by ID
const deleteTaskById = async (req, res) => {
    try {

        // Retrieve task ID and authenticated user ID
        const taskId = req.params.id;
        const userId = req.auth.userId;

        // Validate task ID
        if (!mongoose.isObjectIdOrHexString(taskId)) {
            return res.status(400).json({ message: 'Invalid task ID' });
        }

        // Verify user exists
        const user = await User.findById(userId).select('roles');
        if (!user) {
            return res.status(401).json({ message: 'Unauthorized, please register or login' });
        }

        // Find task in MongoDB
        const task = await Task.findById(taskId);

        // Check if task exists
        if (!task) {
            return res.status(404).json({ message: 'Task not found' });
        }

        // Check if the project of the task exists
        const project = await Project.findById(task.project);
        if (!project) {
            return res.status(404).json({ message: 'Project not found' });
        }

        // Check if user has the necessary permissions
        const isOwner = project.owner.equals(userId);
        const isManager = user.roles.includes('ROLE_MANAGER');
        const isMember = project.members.some(member => member.equals(userId));
        const isAuthorized = isOwner || (isManager && isMember);
        if (!isAuthorized) {
            return res.status(403).json({ message: 'Access denied' });
        }

        // Delete task
        await task.deleteOne();

        // Return status OK
        res.status(200).json({ message: 'Task deleted successfully' });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Controller function to update the state of a task by ID (if assignedTo is provided)
const updateTaskState = async (req, res) => {
    try {

        const userId = req.auth.userId;
        const taskId = req.params.id;

        // Validate Joi body
        const schema = Joi.object({
            state: Joi.string().required().valid('Open', 'In Progress', 'Closed')
        }).required();

        const { error, value } = schema.validate(req.body);
        if (error) {
            return res.status(400).json({ message: error.details[0].message });
        }

        // Retrieved validated task data
        const { state } = value;

        // Validate task ID
        if (!mongoose.isObjectIdOrHexString(taskId)) {
            return res.status(400).json({ message: 'Invalid task ID' });
        }

        // Verify user exists
        const user = await User.exists({ _id: userId });
        if (!user) {
            return res.status(401).json({ message: 'Unauthorized, please register or login' });
        }
        
        // Check if the task exists
        const task = await Task.findById(req.params.id);
        if (!task) {
            return res.status(404).json({ message: 'Task not found' });
        }
        
        // Check if the project of the task exists
        const project = await Project.findById(task.project);
        if (!project) {
            return res.status(404).json({ message: 'Project not found' });
        }

        const isAssigned = task.assignedTo?.equals(userId);

        const isMember = project.members.some(member => member.equals(userId));

        const isAuthorized = isAssigned && isMember;

        if (!isAuthorized) {
            return res.status(403).json({ message: 'Access denied' });
        }
        
        // Update the state of the task
        task.state = state;

        // Save updated task in MongoDB
        await task.save();

        // Return status OK
        res.status(200).json(task);

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Export the controller functions
module.exports = {
    createTask,
    getAllTasks,
    getTaskById,
    updateTaskById,
    deleteTaskById,
    updateTaskState
};