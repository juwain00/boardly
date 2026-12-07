import mongoose from 'mongoose';

const taskSchema = new mongoose.Schema(
    {
        boardId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Board',
            required: true
        },
        title: {
            type: String,
            required: true,
            trim: true
        },
        description: {
            type: String,
            default: ''
        },
        column: {
            type: String,
            default: 'To Do'
        },
        priority: {
            type: String,
            enum: ['Low', 'Medium', 'High'],
            default: 'Medium'
        },
        assignee: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            default: null
        },
        dueDate: {
            type: Date,
            default: null
        },
        order: {
            type: Number,
            default: 0
        }
    },
    { timestamps: true }
);

export const Task = mongoose.model('Task', taskSchema);
