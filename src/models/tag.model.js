const mongoose = require('mongoose');

// Define the Tag schema
const tagSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
    },
    project: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Project',
        required: true
    }
});

// Ensure unique tag names within the same project
tagSchema.index({ name: 1, project: 1 }, { unique: true });

// Create the Tag model
const Tag = mongoose.model('Tag', tagSchema);

// Export the Tag model
module.exports = Tag;