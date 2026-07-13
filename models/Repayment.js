const { promisePool } = require('../config/db');
const Loan = require('./Loan');

class Repayment {
    // Record a repayment
    static async create(loanId, memberId, amount, repaymentDate, paymentMethod = 'cash') {
        const [result] = await promisePool.execute(
            'INSERT INTO repayments (loan_id, member_id, amount, repayment_date, payment_method) VALUES (?, ?, ?, ?, ?)',
            [loanId, memberId, amount, repaymentDate, paymentMethod]
        );

        // Get current loan balance
        const loan = await Loan.findById(loanId);
        const newBalance = loan.balance - amount;

        // Update loan balance
        await Loan.updateBalance(loanId, newBalance);

        // Record transaction
        await promisePool.execute(
            'INSERT INTO transactions (member_id, transaction_type, amount, reference, transaction_date) VALUES (?, ?, ?, ?, ?)',
            [memberId, 'repayment', amount, `REP-${result.insertId}`, repaymentDate]
        );

        return result.insertId;
    }

    // Get repayments by loan ID
    static async findByLoanId(loanId) {
        const [rows] = await promisePool.execute(`
            SELECT 
                r.id,
                r.amount,
                r.repayment_date,
                r.payment_method,
                r.created_at
            FROM repayments r
            WHERE r.loan_id = ?
            ORDER BY r.repayment_date DESC
        `, [loanId]);
        return rows;
    }

    // Get total repaid for a loan
    static async getTotalRepaid(loanId) {
        const [rows] = await promisePool.execute(
            'SELECT COALESCE(SUM(amount), 0) as total FROM repayments WHERE loan_id = ?',
            [loanId]
        );
        return rows[0].total;
    }

    // Get repayments by member
    static async findByMemberId(memberId) {
        const [rows] = await promisePool.execute(`
            SELECT 
                r.id,
                r.amount,
                r.repayment_date,
                r.payment_method,
                r.created_at,
                l.id as loan_id,
                l.amount as loan_amount,
                l.total_amount as loan_total
            FROM repayments r
            JOIN loans l ON r.loan_id = l.id
            WHERE r.member_id = ?
            ORDER BY r.repayment_date DESC
        `, [memberId]);
        return rows;
    }
}

module.exports = Repayment;