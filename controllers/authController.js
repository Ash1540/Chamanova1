const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const { promisePool } = require('../config/db');
require('dotenv').config();

const generateToken = (user) => {
    const chamaId = Number(user.chama_id);
    return jwt.sign(
        {
            id: Number(user.id),
            email: String(user.email),
            role: String(user.role),
            chama_id: Number.isFinite(chamaId) ? chamaId : null
        },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRE || '30d' }
    );
};

const register = async (req, res) => {
    try {
        const { name, email, password, role, chamaName, inviteCode } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ success: false, message: 'Please provide name, email, and password' });
        }

        const existingUser = await User.findByEmail(email);
        if (existingUser) {
            return res.status(400).json({ success: false, message: 'Email already registered' });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        let chamaId = null;
        let userRole = role || 'member';
        let inviteCodeCreated = null;

        if (chamaName) {
            inviteCodeCreated = Math.random().toString(36).substring(2, 8).toUpperCase();
            const [chamaResult] = await promisePool.execute(
                'INSERT INTO chamas (name, invite_code) VALUES (?, ?)',
                [chamaName, inviteCodeCreated]
            );
            chamaId = chamaResult.insertId;
            userRole = 'admin';
        } else if (inviteCode) {
            const [chamas] = await promisePool.execute(
                'SELECT id FROM chamas WHERE invite_code = ?',
                [inviteCode]
            );
            if (chamas.length === 0) {
                return res.status(400).json({ success: false, message: 'Invalid invite code' });
            }
            chamaId = chamas[0].id;
        }

        const userId = await User.create(name, email, hashedPassword, userRole, chamaId);
        const user = await User.findById(userId);
        const token = generateToken(user);

        await AuditLog.create(userId, 'REGISTER', 'User registered: ' + email, chamaId);

        res.status(201).json({
            success: true,
            message: chamaName ? 'Chama created successfully' : 'User registered successfully',
            token,
            user,
            chama: chamaName ? { name: chamaName, invite_code: inviteCodeCreated } : null
        });
    } catch (error) {
        console.error('Register error:', error);
        res.status(500).json({ success: false, message: 'Server error during registration' });
    }
};

const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ success: false, message: 'Please provide email and password' });
        }

        const user = await User.findByEmail(email);
        if (!user) {
            return res.status(401).json({ success: false, message: 'Invalid email or password' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ success: false, message: 'Invalid email or password' });
        }

        const token = generateToken(user);
        const { password: _, ...userWithoutPassword } = user;

        await AuditLog.create(user.id, 'LOGIN', 'User logged in: ' + email, user.chama_id);

        res.json({ success: true, message: 'Login successful', token, user: userWithoutPassword });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ success: false, message: 'Server error during login' });
    }
};

const getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }
        res.json({ success: true, user });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
};

module.exports = { register, login, getMe };