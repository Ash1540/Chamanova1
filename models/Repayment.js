const { promisePool } = require('../config/db');
const Loan = require('./Loan');

class Repayment {
    static async create(loanId, memberId, amount, repaymentDate, paymentMethod, chamaId) {
        const [result] = await promisePool.execute(
            'INSERT INTO repayments (loan_id, member_id, amount, repayment_date, payment_method, chama_id) VALUES (?, ?, ?, ?, ?, ?)',
            [loanId, memberId, amount, repaymentDate, paymentMethod, chamaId]
        );
        const loan = await Loan.findById(loanId, chamaId);
        if (loan) {
            await Loan.updateBalance(loanId, loan.balance - amount, chamaId);
            await promisePool.execute(
                'INSERT INTO transactions (member_id, transaction_type, amount, reference, transaction_date, chama_id) VALUES (?, ?, ?, ?, ?, ?)',
                [memberId, 'repayment', amount, `REP-${result.insertId}`, repaymentDate, chamaId]
            );
        }
        return result.insertId;
    }

    static async findByLoanId(loanId, chamaId) {
        const [rows] = await promisePool.execute(
            'SELECT id, amount, repayment_date, payment_method, created_at FROM repayments WHERE loan_id = ? AND chama_id = ? ORDER BY repayment_date DESC',
            [loanId, chamaId]
        );
        return rows;
    }

    static async getTotalRepaid(loanId, chamaId) {
        const [rows] = await promisePool.execute(
            'SELECT COALESCE(SUM(amount), 0) as total FROM repayments WHERE loan_id = ? AND chama_id = ?',
            [loanId, chamaId]
        );
        return rows[0].total;
    }
}

module.exports = Repayment;