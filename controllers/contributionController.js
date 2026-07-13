const Contribution = require('../models/Contribution');
const Member = require('../models/Member');

// @desc    Record a contribution
// @route   POST /api/contributions
const recordContribution = async (req, res) => {
    try {
        const { memberId, amount, contributionDate, paymentMethod, notes } = req.body;

        // Validation
        if (!memberId || !amount || !contributionDate) {
            return res.status(400).json({
                success: false,
                message: 'Please provide memberId, amount, and contributionDate'
            });
        }

        // Check if member exists and is active
        const member = await Member.findById(memberId);
        if (!member) {
            return res.status(404).json({
                success: false,
                message: 'Member not found'
            });
        }

        if (member.status !== 'active') {
            return res.status(400).json({
                success: false,
                message: 'Cannot record contribution for inactive member'
            });
        }

        // Record contribution
        const contributionId = await Contribution.create(
            memberId,
            amount,
            contributionDate,
            paymentMethod || 'cash',
            notes || null
        );

        // Get created contribution
        const contribution = await Contribution.findById(contributionId);

        res.status(201).json({
            success: true,
            message: 'Contribution recorded successfully',
            contribution
        });

    } catch (error) {
        console.error('Record contribution error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while recording contribution'
        });
    }
};

// @desc    Get all contributions
// @route   GET /api/contributions
const getContributions = async (req, res) => {
    try {
        const contributions = await Contribution.findAll();

        res.json({
            success: true,
            count: contributions.length,
            contributions
        });
    } catch (error) {
        console.error('Get contributions error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while fetching contributions'
        });
    }
};

// @desc    Get member contributions
// @route   GET /api/contributions/member/:memberId
const getMemberContributions = async (req, res) => {
    try {
        const member = await Member.findById(req.params.memberId);
        if (!member) {
            return res.status(404).json({
                success: false,
                message: 'Member not found'
            });
        }

        const contributions = await Contribution.findByMemberId(req.params.memberId);
        const totalContributions = await Contribution.getTotalByMember(req.params.memberId);

        res.json({
            success: true,
            count: contributions.length,
            totalAmount: totalContributions,
            member: {
                id: member.id,
                name: member.name
            },
            contributions
        });
    } catch (error) {
        console.error('Get member contributions error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while fetching contributions'
        });
    }
};

// @desc    Get contribution summary
// @route   GET /api/contributions/summary
const getContributionSummary = async (req, res) => {
    try {
        const summary = await Contribution.getSummary();

        res.json({
            success: true,
            summary
        });
    } catch (error) {
        console.error('Get summary error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while fetching summary'
        });
    }
};

module.exports = {
    recordContribution,
    getContributions,
    getMemberContributions,
    getContributionSummary
};