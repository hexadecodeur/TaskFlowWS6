const mongoose = require('mongoose');
const Project = require('../models/project.model');
const User = require('../models/user.model');
const Task = require('../models/task.model');
const Tag = require('../models/tag.model');
const Joi = require('joi');

// Controller function to create a new project
const createProject = async (req, res) => {
    try {
        // Define Joi validation schema
        const schema = Joi.object({
            title: Joi.string().required(),
            description: Joi.string().optional(),
            startDate: Joi.date().required(),
            endDate: Joi.date().min(Joi.ref('startDate')).optional().allow(null)
        });

        // Validate request body
        const { error, value } = schema.validate(req.body);

        // Return HTTP 400 if validation fails
        if (error) {
            return res.status(400).json({
                message: error.details[0].message
            });
        }

        // Retrieve validated project data
        const { title, description, startDate, endDate } = value;

        // Retrieve the authenticated user ID
        const userId = req.auth.userId;
        if (!userId) {
            return res.status(401).json({ message: 'Unauthorized, please register or login'});
        }
        const project = new Project({
            title,
            description,
            startDate,
            endDate,
            owner: userId,
            members: [userId]
        });

        await project.save();

        res.status(201).json(project);

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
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

// Controller function to retrieve a project by ID
const getProjectById = async (req, res) => {
    try {
        // Retrieve project ID and authenticated user ID
        const projectId = req.params.id;
        const userId = req.auth.userId;

        // Validate project ID
        if (!mongoose.isObjectIdOrHexString(projectId)) {
            return res.status(400).json({
                message: 'Invalid project ID'
            });
        }

        // Find project in MongoDB
        const project = await Project.findById(projectId);

        // Check if project exists
        if (!project) {
            return res.status(404).json({
                message: 'Project not found'
            });
        }

        // Check if user is the owner
        const isOwner = project.owner.equals(userId);

        // Check if user is a member
        const isMember = project.members.some(
            member => member.equals(userId)
        );

        // Check user authorization
        if (!isOwner && !isMember) {
            return res.status(403).json({
                message: 'Access denied'
            });
        }

        // Return project
        res.status(200).json(project);

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Controller function to update a project by ID
const updateProjectById = async (req, res) => {

    try {

        // Define Joi validation schema
        const schema = Joi.object({
            title: Joi.string().trim().min(1).optional(),
            description: Joi.string().optional().allow('', null),
            startDate: Joi.date().optional(),
            endDate: Joi.date().optional().allow(null),
            status: Joi.string().optional().valid('Active', 'Archived')
        }).min(1).required();

        // Validate request body
        const { error, value } = schema.validate(req.body);

        // Return HTTP 400 if validation fails
        if (error) {
            return res.status(400).json({
                message: error.details[0].message
            });
        }

        // Retrieve validated project data
        const { startDate, endDate } = value;
        
        // Retrieve project ID and authenticated user ID
        const projectId = req.params.id;
        const userId = req.auth.userId;

        // Validate project ID
        if (!mongoose.isObjectIdOrHexString(projectId)) {
            return res.status(400).json({
                message: 'Invalid project ID'
            });
        }

        // Find project in MongoDB
        const project = await Project.findById(projectId);

        // Check if project exists
        if (!project) {
            return res.status(404).json({
                message: 'Project not found'
            });
        }

        // Check if user is the owner
        const isOwner = project.owner.equals(userId);

        // Check user authorization
        if (!isOwner) {
            return res.status(403).json({
                message: 'Access denied'
            });
        }

        // Check dates
        const newStartDate = startDate ?? project.startDate;
        const newEndDate = endDate === undefined ? project.endDate : endDate;
        if (newEndDate && newEndDate < newStartDate) {
            return res.status(400).json({
                message: 'End date cannot be before start date'
            });
        }

        // Apply validated updates
        project.set(value);

        // Save updated project in MongoDB
        await project.save();

        // Return updated project
        res.status(200).json(project);

        } catch (error) {
            console.error(error);
            res.status(500).json({
                message: 'Server error'
            });
        }
};

// Controller function to delete a project by ID
const deleteProjectById = async (req, res) => {
    
    let session;

    try {
        // Retrieve project ID and authenticated user ID
        const projectId = req.params.id;
        const userId = req.auth.userId;

        // Validate project ID
        if (!mongoose.isObjectIdOrHexString(projectId)) {
            return res.status(400).json({
                message: 'Invalid project ID'
            });
        }

        // Create session
        session = await mongoose.startSession();

        // Start transaction
        session.startTransaction();

        // Find project in MongoDB with session
        const project = await Project.findById(projectId).session(session);

        // Check if project exists + abort transaction before returning 404
        if (!project) {
            await session.abortTransaction();
            return res.status(404).json({
                message: 'Project not found'
            });
        }

        // Check if user is the owner
        const isOwner = project.owner.equals(userId);

        // Check user authorization + abort transaction before returning 403
        if (!isOwner) {
            await session.abortTransaction();
            return res.status(403).json({
            message: 'Access denied'
            });
        }

        // Retrieve project tags with session
        const tags = await Tag.find({ project: projectId })
            .select('_id')
            .session(session);

        // Extract tag IDs
        const tagIds = tags.map(tag => tag._id);

        // Delete project tasks with session
        await Task.deleteMany({ project: projectId })
            .session(session);

        // Remove tag references with session
        await Task.updateMany(
            { tags: { $in: tagIds } },
            { $pull: { tags: { $in: tagIds } } },
            { session }
        );

        // Delete project tags with session
        await Tag.deleteMany({ project: projectId }, { session });

        // Delete project with session
        await project.deleteOne({ session });

        // Commit transaction
        await session.commitTransaction();

        // Return success response
        res.status(200).json({message: 'Project deleted successfully'});

    } catch (error) {

        if (session?.inTransaction()) {
            await session.abortTransaction();
        }

        console.error(error);
        res.status(500).json({ message: 'Server error' });

    } finally {

        if (session) {
            await session.endSession();
        }
    }
};

// Controller function to add a member to a project (Authorized for project owners or ROLE_MANAGER users)

const addMemberProject = async (req, res) => {
    try{
        // Retrieve project ID and authenticated user ID
        const projectId = req.params.id;
        const userId = req.auth.userId;

        // Validate Joi body
        const schema = Joi.object({
            userId: Joi.string().required()
        }).required();

        const { error, value } = schema.validate(req.body);

        if (error) {
            return res.status(400).json({ message: error.details[0].message });
        }

        // Validate objectID
        if (!mongoose.isObjectIdOrHexString(projectId)) {
            return res.status(400).json({ message: 'Invalid project ID' });
        }

        if (!mongoose.isObjectIdOrHexString(value.userId)) {
            return res.status(400).json({
                message: 'Invalid member ID'
            });
        }

        // Search project in MongoDB
        const project = await Project.findById(projectId);
        if (!project) {
            return res.status(404).json({ message: 'Project not found' });
        }

        // Validate user ID
        const user = await User.findById(userId).select('roles');

        if (!user) {
            return res.status(401).json({
                message: 'User not found'
            });
        }

        // Check if user is the owner
        const isOwner = project.owner.equals(userId);

        // Check if user is a manager
        const isManager = user.roles.includes('ROLE_MANAGER');

        // Check user authorization
        if (!isOwner && !isManager) {
            return res.status(403).json({ message: 'Access denied' });
        }

        // Check if member exists
        const memberExists = await User.exists({ _id: value.userId });
        if (!memberExists) {
            return res.status(404).json({ message: 'Member not found' });
        }

        // Add user to project
        const result = await project.updateOne(
            { $addToSet: { members: value.userId } }
        );

        // Check if the project still exists
        if (!result.matchedCount) {
            return res.status(404).json({ message: 'Project not found' });
        }

        // Check if the user is already a member
        if (!result.modifiedCount) {
            return res.status(409).json({ message: 'User already a member of the project' });
        }

        // Return success response
        res.status(200).json({ message: 'User added to project successfully' });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Controller function to delete a member from a project 

const deleteMemberProject = async (req, res) => {

    let session;

    try{
        // Retrieve project ID, authenticated user ID and member ID
        const projectId = req.params.id;
        const userId = req.auth.userId;
        const memberId = req.params.memberId;

        // Validate project ID
        if (!mongoose.isObjectIdOrHexString(projectId)) {
            return res.status(400).json({
                message: 'Invalid project ID'
            });
        }

        if (!mongoose.isObjectIdOrHexString(memberId)) {
            return res.status(400).json({
                message: 'Invalid member ID'
            });
        }

        // Create session
        session = await mongoose.startSession();

        // Start transaction
        session.startTransaction();

        // Search project in MongoDB with session
        const project = await Project.findById(projectId).session(session);
        if (!project) {
            await session.abortTransaction();
            return res.status(404).json({ message: 'Project not found' });
        }

        // Validate authenticated user ID with session
        const user = await User.findById(userId).select('roles').session(session);

        if (!user) {
            await session.abortTransaction();
            return res.status(401).json({
                message: 'User not found'
            });
        }

        // Check user authorization + abort transaction before returning 403
        const isOwner = project.owner.equals(userId);
        const isManager = user.roles.includes('ROLE_MANAGER');
        if (!isOwner && !isManager) {
            await session.abortTransaction();
            return res.status(403).json({ message: 'Access denied' });
        }

        // Check if the target user is the project owner + abort transaction before returning 409
        const isTargetOwner = project.owner.equals(memberId);

        if (isTargetOwner) {
            await session.abortTransaction();
            return res.status(409).json({
                message: 'Project owner cannot be removed'
            });
        }

        // Remove user from project with session
        const result = await project.updateOne(
            { $pull: { members: memberId } }
        ).session(session);

        // Check if the project still exists + abort transaction before returning 404
        if (!result.matchedCount) {
            await session.abortTransaction();
            return res.status(404).json({ message: 'Project not found' });
        }

        // Abort transaction if no member was removed (404)
        if (!result.modifiedCount) {
            await session.abortTransaction();
            return res.status(404).json({ message: 'Member not found in the project' });
        }

        // Reassign tasks to the project owner with session
        await Task.updateMany(
            { project: projectId, assignedTo: memberId },
            { $set: { assignedTo: project.owner } }
        ).session(session);

        // Commit transaction
        await session.commitTransaction();

        // Return success response
        res.status(200).json({ message: 'User removed from project successfully' });

    } catch (error) {

        if (session?.inTransaction()) {
            await session.abortTransaction();
        }

        console.error(error);
        res.status(500).json({ message: 'Server error' });

    } finally {
        if (session) {
            await session.endSession();
        }
    }
};

// Export the controller functions
module.exports = {
    createProject,
    getAllProjects,
    getProjectById,
    updateProjectById,
    deleteProjectById,
    addMemberProject,
    deleteMemberProject
};