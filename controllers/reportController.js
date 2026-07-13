const { promisePool } = require('../config/db');
const Contribution = require('../models/Contribution');
const Loan = require('../models/Loan');
const Member = require('../models/Member');

// @desc    Get dashboard summary
// @route   GET /api/reports/dashboard
const getDashboard = async (req, res) => {
    try {
        // Get total members
        const [memberCount] = await promisePool.execute(
            "SELECT COUNT(*) as total FROM members WHERE status = 'active'"
        );

        // Get contribution summary
        const contributionSummary = await Contribution.getSummary();

        // Get loan summary
        const loanSummary = await Loan.getSummary();

        // Get recent contributions
        const [recentContributions] = await promisePool.execute(`
            SELECT 
                c.amount,
                c.contribution_date,
                u.name as member_name
            FROM contributions c
            JOIN members m ON c.member_id = m.id
            JOIN users u ON m.user_id = u.id
            ORDER BY c.created_at DESC
            LIMIT 5
        `);

        // Get recent loans
        const [recentLoans] = await promisePool.execute(`
            SELECT 
                l.amount,
                l.status,
                l.created_at,
                u.name as member_name
            FROM loans l
            JOIN members m ON l.member_id = m.id
            JOIN users u ON m.user_id = u.id
            ORDER BY l.created_at DESC
            LIMIT 5
        `);

        res.json({
            success: true,
            dashboard: {
                totalMembers: memberCount[0].total,
                contributions: contributionSummary,
                loans: loanSummary,
                recentContributions,
                recentLoans
            }
        });

    } catch (error) {
        console.error('Dashboard error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while fetching dashboard'
        });
    }
};

// @desc    Get member contribution report
// @route   GET /api/reports/member-contributions
const getMemberContributionReport = async (req, res) => {
    try {
        const [rows] = await promisePool.execute(`
            SELECT 
                m.id as member_id,
                u.name as member_name,
                u.email as member_email,
                m.phone,
                COUNT(c.id) as contribution_count,
                COALESCE(SUM(c.amount), 0) as total_contributions,
                MIN(c.contribution_date) as first_contribution,
                MAX(c.contribution_date) as last_contribution
            FROM members m
            JOIN users u ON m.user_id = u.id
            LEFT JOIN contributions c ON m.id = c.member_id
            WHERE m.status = 'active'
            GROUP BY m.id, u.name, u.email, m.phone
            ORDER BY total_contributions DESC
        `);

        res.json({
            success: true,
            count: rows.length,
            report: rows
        });

    } catch (error) {
        console.error('Member contribution report error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while generating report'
        });
    }
};

// @desc    Get loan status report
// @route   GET /api/reports/loan-status
const getLoanStatusReport = async (req, res) => {
    try {
        const [rows] = await promisePool.execute(`
            SELECT 
                l.id as loan_id,
                u.name as member_name,
                l.amount as loan_amount,
                l.interest_rate,
                l.total_amount,
                l.balance,
                l.status,
                l.issue_date,
                l.due_date,
                COALESCE(SUM(r.amount), 0) as total_repaid,
                (l.total_amount - COALESCE(SUM(r.amount), 0)) as outstanding
            FROM loans l
            JOIN members m ON l.member_id = m.id
            JOIN users u ON m.user_id = u.id
            LEFT JOIN repayments r ON l.id = r.loan_id
            GROUP BY l.id, u.name, l.amount, l.interest_rate, l.total_amount, l.balance, l.status, l.issue_date, l.due_date
            ORDER BY l.created_at DESC
        `);

        res.json({
            success: true,
            count: rows.length,
            report: rows
        });

    } catch (error) {
        console.error('Loan status report error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while generating report'
        });
    }
};

// @desc    Get financial summary
// @route   GET /api/reports/financial-summary
const getFinancialSummary = async (req, res) => {
    try {
        // Total contributions
        const [totalContributions] = await promisePool.execute(
            'SELECT COALESCE(SUM(amount), 0) as total FROM contributions'
        );

        // Total loans disbursed
        const [totalLoans] = await promisePool.execute(
            "SELECT COALESCE(SUM(amount), 0) as total FROM loans WHERE status IN ('active', 'paid')"
        );

        // Total repayments received
        const [totalRepayments] = await promisePool.execute(
            'SELECT COALESCE(SUM(amount), 0) as total FROM repayments'
        );

        // Total outstanding loans
        const [outstandingLoans] = await promisePool.execute(
            "SELECT COALESCE(SUM(balance), 0) as total FROM loans WHERE status = 'active'"
        );

        // Monthly contributions (last 6 months)
        const [monthlyContributions] = await promisePool.execute(`
            SELECT 
                DATE_FORMAT(contribution_date, '%Y-%m') as month,
                COALESCE(SUM(amount), 0) as total
            FROM contributions
            WHERE contribution_date >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
            GROUP BY DATE_FORMAT(contribution_date, '%Y-%m')
            ORDER BY month ASC
        `);

        // Monthly repayments (last 6 months)
        const [monthlyRepayments] = await promisePool.execute(`
            SELECT 
                DATE_FORMAT(repayment_date, '%Y-%m') as month,
                COALESCE(SUM(amount), 0) as total
            FROM repayments
            WHERE repayment_date >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
            GROUP BY DATE_FORMAT(repayment_date, '%Y-%m')
            ORDER BY month ASC
        `);

        res.json({
            success: true,
            summary: {
                total_contributions: totalContributions[0].total,
                total_loans_disbursed: totalLoans[0].total,
                total_repayments: totalRepayments[0].total,
                outstanding_loans: outstandingLoans[0].total,
                net_funds: totalContributions[0].total - outstandingLoans[0].total,
                monthly_contributions: monthlyContributions,
                monthly_repayments: monthlyRepayments
            }
        });

    } catch (error) {
        console.error('Financial summary error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while generating summary'
        });
    }
};

// @desc    Get transactions report
// @route   GET /api/reports/transactions
const getTransactionReport = async (req, res) => {
    try {
        const { startDate, endDate } = req.query;

        let query = `
            SELECT 
                t.id,
                t.transaction_type,
                t.amount,
                t.reference,
                t.transaction_date,
                u.name as member_name
            FROM transactions t
            LEFT JOIN members m ON t.member_id = m.id
            LEFT JOIN users u ON m.user_id = u.id
        `;

        const params = [];

        if (startDate && endDate) {
            query += ' WHERE t.transaction_date BETWEEN ? AND ?';
            params.push(startDate, endDate);
        }

        query += ' ORDER BY t.transaction_date DESC LIMIT 100';

        const [rows] = await promisePool.execute(query, params);

        res.json({
            success: true,
            count: rows.length,
            transactions: rows
        });

    } catch (error) {
        console.error('Transaction report error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while fetching transactions'
        });
    }
};

module.exports = {
    getDashboard,
    getMemberContributionReport,
    getLoanStatusReport,
    getFinancialSummary,
    getTransactionReport
};