import jwt from 'jsonwebtoken';
import { User } from '../models/user.model.mjs';

export const protectRoute = async (req, res, next) => {
    try {
        const token = req.cookies.jwt;
        if (!token) {
            return res.status(401).send({ msg: 'Unauthorized: No token provided' });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.userId).select('-password');
        if (!user) {
            return res.status(401).send({ msg: 'Unauthorized: User not found' });
        }

        req.user = user;
        next();
    } catch (error) {
        res.status(401).send({ msg: 'Unauthorized: Invalid or expired token' });
    }
};
