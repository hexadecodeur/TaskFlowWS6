const mongoose = require('mongoose');

// Define the Project schema
const projectSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
    },
    description: {
        type: String,
    },
    startDate: {
        type: Date,
        required: true,
    },
    endDate: {
        type: Date,
        validate: {
            validator: function (value) {
                // Ensure that the end date is after the start date or is null (no end date)
                return value >= this.startDate || value === null;
            },
            message: 'End date must be after start date'
        }
    },
    status: {
        type: String,
        enum: ['Active', 'Archived'],
        required: true,
        default: 'Active',
    },
    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    members: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
    }],
});

// Create the Project model
const Project = mongoose.model('Project', projectSchema);

// Export the Project model
module.exports = Project;