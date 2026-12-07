import { Router } from 'express';
import { Board } from '../models/board.model.mjs';
import { Task } from '../models/task.model.mjs';
import { protectRoute } from '../middlewares/auth.middleware.mjs';

const router = Router();

// All task routes require the user to be logged in
router.use(protectRoute);

// Helper to verify the logged-in user belongs to the board
const verifyBoardMember = async (boardId, userId) => {
    const board = await Board.findById(boardId);
    if (!board) return { error: 'Board not found', status: 404 };

    const isMember = board.members.some(
        (memberId) => memberId.toString() === userId.toString()
    );
    if (!isMember) return { error: 'Access denied: Not a board member', status: 403 };

    return { board };
};

// 1. CREATE A TASK: POST /api/tasks
router.post('/', async (req, res) => {
    try {
        const { boardId, title, description, column, priority, assignee, dueDate } = req.body;

        if (!boardId || !title) {
            return res.status(400).send({ msg: 'boardId and title are required' });
        }

        const check = await verifyBoardMember(boardId, req.user._id);
        if (check.error) {
            return res.status(check.status).send({ msg: check.error });
        }

        const taskCount = await Task.countDocuments({ boardId, column: column || 'To Do' });

        const task = await Task.create({
            boardId,
            title,
            description,
            column: column || 'To Do',
            priority: priority || 'Medium',
            assignee: assignee || null,
            dueDate: dueDate || null,
            order: taskCount
        });

        const populatedTask = await Task.findById(task._id).populate(
            'assignee',
            'name email avatarColor'
        );

        res.status(201).send(populatedTask);
    } catch (error) {
        res.status(500).send({ msg: 'Server error', error: error.message });
    }
});

// 2. UPDATE OR MOVE A TASK: PATCH /api/tasks/:id
router.patch('/:id', async (req, res) => {
    try {
        const task = await Task.findById(req.params.id);
        if (!task) {
            return res.status(404).send({ msg: 'Task not found' });
        }

        const check = await verifyBoardMember(task.boardId, req.user._id);
        if (check.error) {
            return res.status(check.status).send({ msg: check.error });
        }

        const updatedTask = await Task.findByIdAndUpdate(
            req.params.id,
            { $set: req.body },
            { new: true, runValidators: true }
        ).populate('assignee', 'name email avatarColor');

        res.status(200).send(updatedTask);
    } catch (error) {
        res.status(500).send({ msg: 'Server error', error: error.message });
    }
});

// 3. DELETE A TASK: DELETE /api/tasks/:id
router.delete('/:id', async (req, res) => {
    try {
        const task = await Task.findById(req.params.id);
        if (!task) {
            return res.status(404).send({ msg: 'Task not found' });
        }

        const check = await verifyBoardMember(task.boardId, req.user._id);
        if (check.error) {
            return res.status(check.status).send({ msg: check.error });
        }

        await task.deleteOne();
        res.status(200).send({ msg: 'Task deleted successfully' });
    } catch (error) {
        res.status(500).send({ msg: 'Server error', error: error.message });
    }
});

export default router;
