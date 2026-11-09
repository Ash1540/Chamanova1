const Contribution = require('../models/Contribution');
const Member = require('../models/Member');
const AuditLog = require('../models/AuditLog');

const recordContribution = async (req, res) => {
    try {
        const { memberId, amount, contributionDate, paymentMethod, notes } = req.body;
        const chamaId = req.user.chama_id;

        if (!memberId || !amount || !contributionDate) {
            return res.status(400).json({ success: false, message: 'Please provide memberId, amount, and contributionDate' });
        }

        const member = await Member.findById(memberId, chamaId);
        if (!member) {
            return res.status(404).json({ success: false, message: 'Member not found' });
        }
        if (member.status !== 'active') {
            return res.status(400).json({ success: false, message: 'Cannot record contribution for inactive member' });
        }

        const contributionId = await Contribution.create(
            memberId, amount, contributionDate, paymentMethod || 'cash', notes || null, chamaId
        );
        const contribution = await Contribution.findById(contributionId, chamaId);

        await AuditLog.create(req.user.id, 'CONTRIBUTION_RECORDED', `Contribution ${amount} for member ${memberId}`, chamaId);

        res.status(201).json({ success: true, message: 'Contribution recorded successfully', contribution });
    } catch (error) {
        console.error('Record contribution error:', error);
        res.status(500).json({ success: false, message: 'Server error while recording contribution' });
    }
};

const getContributions = async (req, res) => {
    try {
        const contributions = await Contribution.findAll(req.user.chama_id);
        res.json({ success: true, count: contributions.length, contributions });
    } catch (error) {
        console.error('Get contributions error:', error);
        res.status(500).json({ success: false, message: 'Server error while fetching contributions' });
    }
};

const getMemberContributions = async (req, res) => {
    try {
        const chamaId = req.user.chama_id;
        const member = await Member.findById(req.params.memberId, chamaId);
        if (!member) {
            return res.status(404).json({ success: false, message: 'Member not found' });
        }
        const contributions = await Contribution.findByMemberId(req.params.memberId, chamaId);
        const totalAmount = await Contribution.getTotalByMember(req.params.memberId, chamaId);
        res.json({
            success: true,
            count: contributions.length,
            totalAmount,
            member: { id: member.id, name: member.name },
            contributions
        });
    } catch (error) {
        console.error('Get member contributions error:', error);
        res.status(500).json({ success: false, message: 'Server error while fetching contributions' });
    }
};

const getContributionSummary = async (req, res) => {
    try {
        const summary = await Contribution.getSummary(req.user.chama_id);
        res.json({ success: true, summary });
    } catch (error) {
        console.error('Get summary error:', error);
        res.status(500).json({ success: false, message: 'Server error while fetching summary' });
    }
};

module.exports = { recordContribution, getContributions, getMemberContributions, getContributionSummary };