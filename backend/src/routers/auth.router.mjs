import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/user.model.mjs';
import { protectRoute } from '../middlewares/auth.middleware.mjs';
const router = Router();

// Helper to create JWT and attach it as an HTTP-only cookie
const sendTokenCookie = (res, userId) => {
    const token = jwt.sign({ userId }, process.env.JWT_SECRET, {
        expiresIn: '7d'
    });

    res.cookie('jwt', token, {
        httpOnly: true, // Prevents XSS scripts from reading the cookie
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });
};

// 1. REGISTER: POST /api/auth/register
router.post('/register', async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).send({ msg: 'All fields are required' });
        }

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).send({ msg: 'Email already registered' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = await User.create({
            name,
            email,
            password: hashedPassword
        });

        sendTokenCookie(res, newUser._id);

        res.status(201).send({
            _id: newUser._id,
            name: newUser.name,
            email: newUser.email,
            avatarColor: newUser.avatarColor
        });
    } catch (error) {
        res.status(500).send({ msg: 'Server error', error: error.message });
    }
});

// 2. LOGIN: POST /api/auth/login
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(401).send({ msg: 'Invalid email or password' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).send({ msg: 'Invalid email or password' });
        }

        sendTokenCookie(res, user._id);

        res.status(200).send({
            _id: user._id,
            name: user.name,
            email: user.email,
            avatarColor: user.avatarColor
        });
    } catch (error) {
        res.status(500).send({ msg: 'Server error', error: error.message });
    }
});

// 3. LOGOUT: POST /api/auth/logout
router.post('/logout', (req, res) => {
    res.clearCookie('jwt');
    res.status(200).send({ msg: 'Logged out successfully' });
});

router.get('/me', protectRoute, (req, res) => {
    res.status(200).send(req.user);
});

export default router;
