import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { connectDB } from './config/db.mjs';
import authRouter from './routers/auth.router.mjs';
import boardRouter from './routers/board.router.mjs';
import taskRouter from './routers/task.router.mjs';
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;


app.use(cors({
    origin: process.env.CLIENT_URL,
    credentials: true
}));
app.use(express.json());
app.use(cookieParser());


app.use('/api/auth', authRouter);
app.use('/api/boards', boardRouter);
app.use('/api/tasks', taskRouter);
app.get('/', (req, res) => {
    res.send({ msg: "Boardly API is running!" });
});

connectDB().then(() => {
    app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
    });
});
