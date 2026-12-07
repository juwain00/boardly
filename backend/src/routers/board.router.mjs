import { Router } from 'express';
import { Board } from '../models/board.model.mjs';
import { Task } from '../models/task.model.mjs';
import { User } from '../models/user.model.mjs';
import { protectRoute } from '../middlewares/auth.middleware.mjs';

const router = Router();

// All board routes require the user to be logged in
router.use(protectRoute);

// 1. CREATE A BOARD: POST /api/boards
router.post('/', async (req, res) => {
    try {
        const { title, description } = req.body;
        if (!title) {
            return res.status(400).send({ msg: 'Board title is required' });
        }

        const board = await Board.create({
            title,
            description,
            owner: req.user._id,
            members: [req.user._id] // Creator is automatically the first member
        });

        res.status(201).send(board);
    } catch (error) {
        res.status(500).send({ msg: 'Server error', error: error.message });
    }
});

// 2. GET ALL MY BOARDS: GET /api/boards
router.get('/', async (req, res) => {
    try {
        // Find boards where logged-in user is in the 'members' array
        const boards = await Board.find({ members: req.user._id })
            .populate('owner', 'name email avatarColor')
            .populate('members', 'name email avatarColor')
            .sort({ updatedAt: -1 });

        res.status(200).send(boards);
    } catch (error) {
        res.status(500).send({ msg: 'Server error', error: error.message });
    }
});

// 3. GET SINGLE BOARD + ITS TASKS: GET /api/boards/:id
router.get('/:id', async (req, res) => {
    try {
        const board = await Board.findById(req.params.id)
            .populate('owner', 'name email avatarColor')
            .populate('members', 'name email avatarColor');

        if (!board) {
            return res.status(404).send({ msg: 'Board not found' });
        }

        // Security check: ensure user is a member of this board
        const isMember = board.members.some(
            (member) => member._id.toString() === req.user._id.toString()
        );
        if (!isMember) {
            return res.status(403).send({ msg: 'Access denied: Not a board member' });
        }

        const tasks = await Task.find({ boardId: board._id })
            .populate('assignee', 'name email avatarColor')
            .sort({ order: 1, createdAt: 1 });

        res.status(200).send({ board, tasks });
    } catch (error) {
        res.status(500).send({ msg: 'Server error', error: error.message });
    }
});

// 4. INVITE A MEMBER BY EMAIL: POST /api/boards/:id/members
router.post('/:id/members', async (req, res) => {
    try {
        const { email } = req.body;
        const board = await Board.findById(req.params.id);

        if (!board) {
            return res.status(404).send({ msg: 'Board not found' });
        }

        // Only board owner can invite new members
        if (board.owner.toString() !== req.user._id.toString()) {
            return res.status(403).send({ msg: 'Only the board owner can invite members' });
        }

        const userToAdd = await User.findOne({ email: email?.toLowerCase() });
        if (!userToAdd) {
            return res.status(404).send({ msg: 'No user found with that email' });
        }

        const alreadyMember = board.members.some(
            (id) => id.toString() === userToAdd._id.toString()
        );
        if (alreadyMember) {
            return res.status(400).send({ msg: 'User is already a member of this board' });
        }

        board.members.push(userToAdd._id);
        await board.save();

        const updatedBoard = await Board.findById(board._id).populate(
            'members',
            'name email avatarColor'
        );

        res.status(200).send(updatedBoard);
    } catch (error) {
        res.status(500).send({ msg: 'Server error', error: error.message });
    }
});

// 5. DELETE A BOARD: DELETE /api/boards/:id
router.delete('/:id', async (req, res) => {
    try {
        const board = await Board.findById(req.params.id);
        if (!board) {
            return res.status(404).send({ msg: 'Board not found' });
        }

        if (board.owner.toString() !== req.user._id.toString()) {
            return res.status(403).send({ msg: 'Only the board owner can delete this board' });
        }

        await Task.deleteMany({ boardId: board._id }); // Clean up all tasks inside this board
        await board.deleteOne();

        res.status(200).send({ msg: 'Board and its tasks deleted' });
    } catch (error) {
        res.status(500).send({ msg: 'Server error', error: error.message });
    }
});

export default router;
