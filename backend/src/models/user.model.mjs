import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },
        password: {
            type: String,
            required: true,
            minlength: 6
        },
        avatarColor: {
            type: String,
            default: '#3B82F6'
        }
    },
    { timestamps: true } // Automatically adds createdAt & updatedAt
);

export const User = mongoose.model('User', userSchema);
