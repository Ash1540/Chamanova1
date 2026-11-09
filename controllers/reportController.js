const { promisePool } = require('../config/db');
const Contribution = require('../models/Contribution');
const Loan = require('../models/Loan');

const getDashboard = async (req, res) => {
    try {
        const chamaId = req.user.chama_id;

        const [memberCount] = await promisePool.execute(
            "SELECT COUNT(*) as total FROM members WHERE status = 'active' AND chama_id = ?",
            [chamaId]
        );

        const contributionSummary = await Contribution.getSummary(chamaId);
        const loanSummary = await Loan.getSummary(chamaId);

        const [recentContributions] = await promisePool.execute(`
            SELECT c.amount, c.contribution_date, u.name as member_name
            FROM contributions c
            JOIN members m ON c.member_id = m.id
            JOIN users u ON m.user_id = u.id
            WHERE c.chama_id = ?
            ORDER BY c.created_at DESC
            LIMIT 5
        `, [chamaId]);

        res.json({
            success: true,
            dashboard: {
                totalMembers: memberCount[0].total,
                contributions: contributionSummary,
                loans: loanSummary,
                recentContributions
            }
        });
    } catch (error) {
        console.error('Dashboard error:', error);
        res.status(500).json({ success: false, message: 'Server error while fetching dashboard' });
    }
};

const getGroupReport = async (req, res) => {
    try {
        const chamaId = req.user.chama_id;

        const [monthlyContributions] = await promisePool.execute(`
            SELECT DATE_FORMAT(contribution_date, '%Y-%m') as month,
                   COALESCE(SUM(amount), 0) as total
            FROM contributions
            WHERE chama_id = ? AND contribution_date >= DATE_SUB(CURDATE(), INTERVAL 12 MONTH)
            GROUP BY month ORDER BY month ASC
        `, [chamaId]);

        const [monthlyLoans] = await promisePool.execute(`
            SELECT DATE_FORMAT(created_at, '%Y-%m') as month,
                   COALESCE(SUM(amount), 0) as total
            FROM loans
            WHERE chama_id = ? AND created_at >= DATE_SUB(CURDATE(), INTERVAL 12 MONTH)
            GROUP BY month ORDER BY month ASC
        `, [chamaId]);

        const [loanStatus] = await promisePool.execute(`
            SELECT status, COUNT(*) as count, COALESCE(SUM(amount), 0) as total
            FROM loans WHERE chama_id = ?
            GROUP BY status
        `, [chamaId]);

        const [topContributors] = await promisePool.execute(`
            SELECT u.name, COALESCE(SUM(c.amount), 0) as total
            FROM contributions c
            JOIN members m ON c.member_id = m.id
            JOIN users u ON m.user_id = u.id
            WHERE c.chama_id = ?
            GROUP BY u.name
            ORDER BY total DESC
            LIMIT 10
        `, [chamaId]);

        const [summary] = await promisePool.execute(`
            SELECT
                (SELECT COALESCE(SUM(amount), 0) FROM contributions WHERE chama_id = ?) as total_contributions,
                (SELECT COALESCE(SUM(amount), 0) FROM loans WHERE chama_id = ?) as total_loans,
                (SELECT COALESCE(SUM(amount), 0) FROM repayments WHERE chama_id = ?) as total_repayments,
                (SELECT COALESCE(SUM(balance), 0) FROM loans WHERE chama_id = ? AND status = 'active') as outstanding,
                (SELECT COUNT(*) FROM members WHERE chama_id = ? AND status = 'active') as active_members
        `, [chamaId, chamaId, chamaId, chamaId, chamaId]);

        res.json({
            success: true,
            summary: summary[0],
            monthlyContributions,
            monthlyLoans,
            loanStatus,
            topContributors
        });
    } catch (error) {
        console.error('Group report error:', error);
        res.status(500).json({ success: false, message: 'Server error while generating group report' });
    }
};

const getMemberReport = async (req, res) => {
    try {
        const chamaId = req.user.chama_id;
        const memberId = req.params.id;

        const [member] = await promisePool.execute(`
            SELECT m.*, u.name, u.email
            FROM members m
            JOIN users u ON m.user_id = u.id
            WHERE m.id = ? AND m.chama_id = ?
        `, [memberId, chamaId]);

        if (member.length === 0) {
            return res.status(404).json({ success: false, message: 'Member not found' });
        }

        const [contributions] = await promisePool.execute(`
            SELECT DATE_FORMAT(contribution_date, '%Y-%m') as month,
                   COALESCE(SUM(amount), 0) as total
            FROM contributions
            WHERE member_id = ? AND chama_id = ?
            GROUP BY month ORDER BY month ASC
        `, [memberId, chamaId]);

        const [loans] = await promisePool.execute(`
            SELECT id, amount, status, balance, issue_date, created_at
            FROM loans WHERE member_id = ? AND chama_id = ?
            ORDER BY created_at DESC
        `, [memberId, chamaId]);

        const [totals] = await promisePool.execute(`
            SELECT
                (SELECT COALESCE(SUM(amount), 0) FROM contributions WHERE member_id = ? AND chama_id = ?) as total_contributions,
                (SELECT COALESCE(SUM(amount), 0) FROM loans WHERE member_id = ? AND chama_id = ?) as total_loans,
                (SELECT COALESCE(SUM(amount), 0) FROM repayments WHERE member_id = ? AND chama_id = ?) as total_repayments,
                (SELECT COALESCE(SUM(balance), 0) FROM loans WHERE member_id = ? AND chama_id = ? AND status = 'active') as outstanding
        `, [memberId, chamaId, memberId, chamaId, memberId, chamaId, memberId, chamaId]);

        res.json({
            success: true,
            member: member[0],
            totals: totals[0],
            contributions,
            loans
        });
    } catch (error) {
        console.error('Member report error:', error);
        res.status(500).json({ success: false, message: 'Server error while generating member report' });
    }
};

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
            WHERE m.status = 'active' AND m.chama_id = ?
            GROUP BY m.id, u.name, u.email, m.phone
            ORDER BY total_contributions DESC
        `, [req.user.chama_id]);

        res.json({ success: true, count: rows.length, report: rows });
    } catch (error) {
        console.error('Member contribution report error:', error);
        res.status(500).json({ success: false, message: 'Server error while generating report' });
    }
};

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
            WHERE l.chama_id = ?
            GROUP BY l.id, u.name, l.amount, l.interest_rate, l.total_amount, l.balance, l.status, l.issue_date, l.due_date
            ORDER BY l.created_at DESC
        `, [req.user.chama_id]);

        res.json({ success: true, count: rows.length, report: rows });
    } catch (error) {
        console.error('Loan status report error:', error);
        res.status(500).json({ success: false, message: 'Server error while generating report' });
    }
};

const getFinancialSummary = async (req, res) => {
    try {
        const chamaId = req.user.chama_id;

        const [totalContributions] = await promisePool.execute(
            'SELECT COALESCE(SUM(amount), 0) as total FROM contributions WHERE chama_id = ?', [chamaId]
        );
        const [totalLoans] = await promisePool.execute(
            "SELECT COALESCE(SUM(amount), 0) as total FROM loans WHERE status IN ('active','paid') AND chama_id = ?", [chamaId]
        );
        const [totalRepayments] = await promisePool.execute(
            'SELECT COALESCE(SUM(amount), 0) as total FROM repayments WHERE chama_id = ?', [chamaId]
        );
        const [outstandingLoans] = await promisePool.execute(
            "SELECT COALESCE(SUM(balance), 0) as total FROM loans WHERE status = 'active' AND chama_id = ?", [chamaId]
        );
        const [monthlyContributions] = await promisePool.execute(`
            SELECT DATE_FORMAT(contribution_date, '%Y-%m') as month,
                   COALESCE(SUM(amount), 0) as total
            FROM contributions
            WHERE chama_id = ? AND contribution_date >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
            GROUP BY month ORDER BY month ASC
        `, [chamaId]);

        res.json({
            success: true,
            summary: {
                total_contributions: totalContributions[0].total,
                total_loans_disbursed: totalLoans[0].total,
                total_repayments: totalRepayments[0].total,
                outstanding_loans: outstandingLoans[0].total,
                net_funds: totalContributions[0].total - outstandingLoans[0].total,
                monthly_contributions: monthlyContributions
            }
        });
    } catch (error) {
        console.error('Financial summary error:', error);
        res.status(500).json({ success: false, message: 'Server error while generating summary' });
    }
};

const getTransactionReport = async (req, res) => {
    try {
        const { startDate, endDate } = req.query;

        let query = `
            SELECT t.id, t.transaction_type, t.amount, t.reference, t.transaction_date,
                   u.name as member_name
            FROM transactions t
            LEFT JOIN members m ON t.member_id = m.id
            LEFT JOIN users u ON m.user_id = u.id
            WHERE t.chama_id = ?
        `;
        const params = [req.user.chama_id];

        if (startDate && endDate) {
            query += ' AND t.transaction_date BETWEEN ? AND ?';
            params.push(startDate, endDate);
        }
        query += ' ORDER BY t.transaction_date DESC LIMIT 100';

        const [rows] = await promisePool.execute(query, params);
        res.json({ success: true, count: rows.length, transactions: rows });
    } catch (error) {
        console.error('Transaction report error:', error);
        res.status(500).json({ success: false, message: 'Server error while fetching transactions' });
    }
};

module.exports = {
    getDashboard,
    getGroupReport,
    getMemberReport,
    getMemberContributionReport,
    getLoanStatusReport,
    getFinancialSummary,
    getTransactionReport
};