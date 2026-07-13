const Loan = require('../models/Loan');
const Repayment = require('../models/Repayment');
const Member = require('../models/Member');

// @desc    Apply for a loan
// @route   POST /api/loans
const applyForLoan = async (req, res) => {
    try {
        const { memberId, amount, interestRate, purpose } = req.body;

        // Validation
        if (!memberId || !amount) {
            return res.status(400).json({
                success: false,
                message: 'Please provide memberId and amount'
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
                message: 'Inactive members cannot apply for loans'
            });
        }

        // Create loan application
        const loanId = await Loan.create(
            memberId,
            amount,
            interestRate || 0,
            purpose || null
        );

        const loan = await Loan.findById(loanId);

        res.status(201).json({
            success: true,
            message: 'Loan application submitted successfully',
            loan
        });

    } catch (error) {
        console.error('Apply for loan error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while applying for loan'
        });
    }
};

// @desc    Get all loans
// @route   GET /api/loans
const getLoans = async (req, res) => {
    try {
        const loans = await Loan.findAll();

        res.json({
            success: true,
            count: loans.length,
            loans
        });
    } catch (error) {
        console.error('Get loans error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while fetching loans'
        });
    }
};

// @desc    Get single loan
// @route   GET /api/loans/:id
const getLoan = async (req, res) => {
    try {
        const loan = await Loan.findById(req.params.id);

        if (!loan) {
            return res.status(404).json({
                success: false,
                message: 'Loan not found'
            });
        }

        // Get repayments for this loan
        const repayments = await Repayment.findByLoanId(req.params.id);
        const totalRepaid = await Repayment.getTotalRepaid(req.params.id);

        res.json({
            success: true,
            loan: {
                ...loan,
                total_repaid: totalRepaid,
                repayments
            }
        });
    } catch (error) {
        console.error('Get loan error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while fetching loan'
        });
    }
};

// @desc    Get member loans
// @route   GET /api/loans/member/:memberId
const getMemberLoans = async (req, res) => {
    try {
        const member = await Member.findById(req.params.memberId);
        if (!member) {
            return res.status(404).json({
                success: false,
                message: 'Member not found'
            });
        }

        const loans = await Loan.findByMemberId(req.params.memberId);

        res.json({
            success: true,
            count: loans.length,
            member: {
                id: member.id,
                name: member.name
            },
            loans
        });
    } catch (error) {
        console.error('Get member loans error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while fetching loans'
        });
    }
};

// @desc    Approve or reject loan
// @route   PUT /api/loans/:id/status
const updateLoanStatus = async (req, res) => {
    try {
        const { status, issueDate, dueDate } = req.body;

        if (!status || !['approved', 'rejected'].includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Please provide valid status (approved or rejected)'
            });
        }

        const loan = await Loan.findById(req.params.id);
        if (!loan) {
            return res.status(404).json({
                success: false,
                message: 'Loan not found'
            });
        }

        if (loan.status !== 'pending') {
            return res.status(400).json({
                success: false,
                message: `Loan is already ${loan.status}`
            });
        }

        if (status === 'rejected') {
            await Loan.updateStatus(req.params.id, 'rejected', req.user.id);

            res.json({
                success: true,
                message: 'Loan rejected'
            });
        } else {
            // Approve loan
            if (!issueDate || !dueDate) {
                return res.status(400).json({
                    success: false,
                    message: 'Please provide issueDate and dueDate for approval'
                });
            }

            await Loan.approve(req.params.id, req.user.id, issueDate, dueDate);

            const updatedLoan = await Loan.findById(req.params.id);

            res.json({
                success: true,
                message: 'Loan approved successfully',
                loan: updatedLoan
            });
        }

    } catch (error) {
        console.error('Update loan status error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while updating loan'
        });
    }
};

// @desc    Record loan repayment
// @route   POST /api/loans/:id/repay
const recordRepayment = async (req, res) => {
    try {
        const { amount, repaymentDate, paymentMethod } = req.body;

        if (!amount || !repaymentDate) {
            return res.status(400).json({
                success: false,
                message: 'Please provide amount and repaymentDate'
            });
        }

        const loan = await Loan.findById(req.params.id);
        if (!loan) {
            return res.status(404).json({
                success: false,
                message: 'Loan not found'
            });
        }

        if (loan.status !== 'active') {
            return res.status(400).json({
                success: false,
                message: 'Can only repay active loans'
            });
        }

        if (amount > loan.balance) {
            return res.status(400).json({
                success: false,
                message: `Repayment amount exceeds loan balance of ${loan.balance}`
            });
        }

        // Record repayment
        const repaymentId = await Repayment.create(
            req.params.id,
            loan.member_id,
            amount,
            repaymentDate,
            paymentMethod || 'cash'
        );

        // Get updated loan
        const updatedLoan = await Loan.findById(req.params.id);

        res.status(201).json({
            success: true,
            message: 'Repayment recorded successfully',
            repayment: {
                id: repaymentId,
                amount,
                repaymentDate,
                paymentMethod: paymentMethod || 'cash'
            },
            loan: updatedLoan
        });

    } catch (error) {
        console.error('Record repayment error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while recording repayment'
        });
    }
};

// @desc    Get loan summary
// @route   GET /api/loans/summary
const getLoanSummary = async (req, res) => {
    try {
        const summary = await Loan.getSummary();

        res.json({
            success: true,
            summary
        });
    } catch (error) {
        console.error('Get loan summary error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while fetching summary'
        });
    }
};

module.exports = {
    applyForLoan,
    getLoans,
    getLoan,
    getMemberLoans,
    updateLoanStatus,
    recordRepayment,
    getLoanSummary
};