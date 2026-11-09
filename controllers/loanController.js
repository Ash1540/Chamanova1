const Loan = require('../models/Loan');
const Repayment = require('../models/Repayment');
const Member = require('../models/Member');
const AuditLog = require('../models/AuditLog');

const applyForLoan = async (req, res) => {
    try {
        const { memberId, amount, interestRate, purpose } = req.body;
        const chamaId = req.user.chama_id;

        if (!memberId || !amount) {
            return res.status(400).json({ success: false, message: 'Please provide memberId and amount' });
        }

        const member = await Member.findById(memberId, chamaId);
        if (!member) {
            return res.status(404).json({ success: false, message: 'Member not found' });
        }
        if (member.status !== 'active') {
            return res.status(400).json({ success: false, message: 'Inactive members cannot apply for loans' });
        }

        const loanId = await Loan.create(memberId, amount, interestRate || 0, purpose || null, chamaId);
        const loan = await Loan.findById(loanId, chamaId);

        await AuditLog.create(req.user.id, 'LOAN_APPLIED', `Loan ${amount} for member ${memberId}`, chamaId);

        res.status(201).json({ success: true, message: 'Loan application submitted successfully', loan });
    } catch (error) {
        console.error('Apply for loan error:', error);
        res.status(500).json({ success: false, message: 'Server error while applying for loan' });
    }
};

const getLoans = async (req, res) => {
    try {
        const loans = await Loan.findAll(req.user.chama_id);
        res.json({ success: true, count: loans.length, loans });
    } catch (error) {
        console.error('Get loans error:', error);
        res.status(500).json({ success: false, message: 'Server error while fetching loans' });
    }
};

const getLoan = async (req, res) => {
    try {
        const chamaId = req.user.chama_id;
        const loan = await Loan.findById(req.params.id, chamaId);
        if (!loan) {
            return res.status(404).json({ success: false, message: 'Loan not found' });
        }
        const repayments = await Repayment.findByLoanId(req.params.id, chamaId);
        const totalRepaid = await Repayment.getTotalRepaid(req.params.id, chamaId);
        res.json({ success: true, loan: { ...loan, total_repaid: totalRepaid, repayments } });
    } catch (error) {
        console.error('Get loan error:', error);
        res.status(500).json({ success: false, message: 'Server error while fetching loan' });
    }
};

const getMemberLoans = async (req, res) => {
    try {
        const chamaId = req.user.chama_id;
        const member = await Member.findById(req.params.memberId, chamaId);
        if (!member) {
            return res.status(404).json({ success: false, message: 'Member not found' });
        }
        const loans = await Loan.findByMemberId(req.params.memberId, chamaId);
        res.json({ success: true, count: loans.length, member: { id: member.id, name: member.name }, loans });
    } catch (error) {
        console.error('Get member loans error:', error);
        res.status(500).json({ success: false, message: 'Server error while fetching loans' });
    }
};

const updateLoanStatus = async (req, res) => {
    try {
        const { status, issueDate, dueDate } = req.body;
        const chamaId = req.user.chama_id;

        if (!status || !['approved', 'rejected'].includes(status)) {
            return res.status(400).json({ success: false, message: 'Please provide valid status (approved or rejected)' });
        }

        const loan = await Loan.findById(req.params.id, chamaId);
        if (!loan) {
            return res.status(404).json({ success: false, message: 'Loan not found' });
        }
        if (loan.status !== 'pending') {
            return res.status(400).json({ success: false, message: `Loan is already ${loan.status}` });
        }

        if (status === 'rejected') {
            await Loan.updateStatus(req.params.id, 'rejected', req.user.id, chamaId);
            await AuditLog.create(req.user.id, 'LOAN_REJECTED', 'Rejected loan ' + req.params.id, chamaId);
            return res.json({ success: true, message: 'Loan rejected' });
        }

        if (!issueDate || !dueDate) {
            return res.status(400).json({ success: false, message: 'Please provide issueDate and dueDate for approval' });
        }

        await Loan.approve(req.params.id, req.user.id, issueDate, dueDate, chamaId);
        await AuditLog.create(req.user.id, 'LOAN_APPROVED', 'Approved loan ' + req.params.id, chamaId);

        const updatedLoan = await Loan.findById(req.params.id, chamaId);
        res.json({ success: true, message: 'Loan approved successfully', loan: updatedLoan });
    } catch (error) {
        console.error('Update loan status error:', error);
        res.status(500).json({ success: false, message: 'Server error while updating loan' });
    }
};

const recordRepayment = async (req, res) => {
    try {
        const { amount, repaymentDate, paymentMethod } = req.body;
        const chamaId = req.user.chama_id;

        if (!amount || !repaymentDate) {
            return res.status(400).json({ success: false, message: 'Please provide amount and repaymentDate' });
        }

        const loan = await Loan.findById(req.params.id, chamaId);
        if (!loan) {
            return res.status(404).json({ success: false, message: 'Loan not found' });
        }
        if (loan.status !== 'active') {
            return res.status(400).json({ success: false, message: 'Can only repay active loans' });
        }
        if (amount > loan.balance) {
            return res.status(400).json({ success: false, message: `Repayment amount exceeds loan balance of ${loan.balance}` });
        }

        const repaymentId = await Repayment.create(
            req.params.id, loan.member_id, amount, repaymentDate, paymentMethod || 'cash', chamaId
        );

        await AuditLog.create(req.user.id, 'REPAYMENT_RECORDED', `Repayment ${amount} for loan ${req.params.id}`, chamaId);

        const updatedLoan = await Loan.findById(req.params.id, chamaId);

        res.status(201).json({
            success: true,
            message: 'Repayment recorded successfully',
            repayment: { id: repaymentId, amount, repaymentDate, paymentMethod: paymentMethod || 'cash' },
            loan: updatedLoan
        });
    } catch (error) {
        console.error('Record repayment error:', error);
        res.status(500).json({ success: false, message: 'Server error while recording repayment' });
    }
};

const getLoanSummary = async (req, res) => {
    try {
        const summary = await Loan.getSummary(req.user.chama_id);
        res.json({ success: true, summary });
    } catch (error) {
        console.error('Get loan summary error:', error);
        res.status(500).json({ success: false, message: 'Server error while fetching summary' });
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