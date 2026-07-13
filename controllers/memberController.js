const Member = require('../models/Member');
const User = require('../models/User');

// @desc    Create a new member
// @route   POST /api/members
const createMember = async (req, res) => {
    try {
        const { userId, phone, nationalId, joinDate } = req.body;

        // Validation
        if (!userId || !phone || !nationalId || !joinDate) {
            return res.status(400).json({
                success: false,
                message: 'Please provide userId, phone, nationalId, and joinDate'
            });
        }

        // Check if user exists
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Check if member already exists for this user
        const existingMember = await Member.findByUserId(userId);
        if (existingMember) {
            return res.status(400).json({
                success: false,
                message: 'Member already exists for this user'
            });
        }

        // Create member
        const memberId = await Member.create(userId, phone, nationalId, joinDate);

        // Get created member
        const member = await Member.findById(memberId);

        res.status(201).json({
            success: true,
            message: 'Member created successfully',
            member
        });

    } catch (error) {
        console.error('Create member error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while creating member'
        });
    }
};

// @desc    Get all members
// @route   GET /api/members
const getMembers = async (req, res) => {
    try {
        const members = await Member.findAll();

        res.json({
            success: true,
            count: members.length,
            members
        });
    } catch (error) {
        console.error('Get members error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while fetching members'
        });
    }
};

// @desc    Get single member
// @route   GET /api/members/:id
const getMember = async (req, res) => {
    try {
        const member = await Member.findById(req.params.id);

        if (!member) {
            return res.status(404).json({
                success: false,
                message: 'Member not found'
            });
        }

        res.json({
            success: true,
            member
        });
    } catch (error) {
        console.error('Get member error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while fetching member'
        });
    }
};

// @desc    Update member
// @route   PUT /api/members/:id
const updateMember = async (req, res) => {
    try {
        const { phone, nationalId, joinDate } = req.body;

        // Check if member exists
        const member = await Member.findById(req.params.id);
        if (!member) {
            return res.status(404).json({
                success: false,
                message: 'Member not found'
            });
        }

        // Update member
        const updated = await Member.update(
            req.params.id,
            phone || member.phone,
            nationalId || member.national_id,
            joinDate || member.join_date
        );

        if (updated) {
            const updatedMember = await Member.findById(req.params.id);
            res.json({
                success: true,
                message: 'Member updated successfully',
                member: updatedMember
            });
        }

    } catch (error) {
        console.error('Update member error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while updating member'
        });
    }
};

// @desc    Deactivate member
// @route   PUT /api/members/:id/deactivate
const deactivateMember = async (req, res) => {
    try {
        const member = await Member.findById(req.params.id);
        if (!member) {
            return res.status(404).json({
                success: false,
                message: 'Member not found'
            });
        }

        await Member.deactivate(req.params.id);

        res.json({
            success: true,
            message: 'Member deactivated successfully'
        });
    } catch (error) {
        console.error('Deactivate member error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while deactivating member'
        });
    }
};

module.exports = {
    createMember,
    getMembers,
    getMember,
    updateMember,
    deactivateMember
};