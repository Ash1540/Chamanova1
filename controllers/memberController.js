const Member = require('../models/Member');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');

const createMember = async (req, res) => {
    try {
        const { userId, phone, nationalId, joinDate } = req.body;
        const chamaId = req.user.chama_id;

        if (!userId || !phone || !nationalId || !joinDate) {
            return res.status(400).json({ success: false, message: 'Please provide userId, phone, nationalId, and joinDate' });
        }

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        const existingMember = await Member.findByUserId(userId);
        if (existingMember) {
            return res.status(400).json({ success: false, message: 'Member already exists for this user' });
        }

        const memberId = await Member.create(userId, phone, nationalId, joinDate, chamaId);
        const member = await Member.findById(memberId, chamaId);

        await AuditLog.create(req.user.id, 'MEMBER_CREATED', 'Added member: ' + phone, chamaId);

        res.status(201).json({ success: true, message: 'Member created successfully', member });
    } catch (error) {
        console.error('Create member error:', error);
        res.status(500).json({ success: false, message: 'Server error while creating member' });
    }
};

const getMembers = async (req, res) => {
    try {
        const members = await Member.findAll(req.user.chama_id);
        res.json({ success: true, count: members.length, members });
    } catch (error) {
        console.error('Get members error:', error);
        res.status(500).json({ success: false, message: 'Server error while fetching members' });
    }
};

const getMember = async (req, res) => {
    try {
        const member = await Member.findById(req.params.id, req.user.chama_id);
        if (!member) {
            return res.status(404).json({ success: false, message: 'Member not found' });
        }
        res.json({ success: true, member });
    } catch (error) {
        console.error('Get member error:', error);
        res.status(500).json({ success: false, message: 'Server error while fetching member' });
    }
};

const updateMember = async (req, res) => {
    try {
        const { phone, nationalId, joinDate } = req.body;
        const chamaId = req.user.chama_id;

        const member = await Member.findById(req.params.id, chamaId);
        if (!member) {
            return res.status(404).json({ success: false, message: 'Member not found' });
        }

        await Member.update(
            req.params.id,
            phone || member.phone,
            nationalId || member.national_id,
            joinDate || member.join_date,
            chamaId
        );

        const updatedMember = await Member.findById(req.params.id, chamaId);
        await AuditLog.create(req.user.id, 'MEMBER_UPDATED', 'Updated member ID: ' + req.params.id, chamaId);

        res.json({ success: true, message: 'Member updated successfully', member: updatedMember });
    } catch (error) {
        console.error('Update member error:', error);
        res.status(500).json({ success: false, message: 'Server error while updating member' });
    }
};

const deactivateMember = async (req, res) => {
    try {
        const chamaId = req.user.chama_id;
        const member = await Member.findById(req.params.id, chamaId);
        if (!member) {
            return res.status(404).json({ success: false, message: 'Member not found' });
        }
        await Member.deactivate(req.params.id, chamaId);
        await AuditLog.create(req.user.id, 'MEMBER_DEACTIVATED', 'Deactivated member ID: ' + req.params.id, chamaId);
        res.json({ success: true, message: 'Member deactivated successfully' });
    } catch (error) {
        console.error('Deactivate member error:', error);
        res.status(500).json({ success: false, message: 'Server error while deactivating member' });
    }
};

module.exports = { createMember, getMembers, getMember, updateMember, deactivateMember };