const { promisePool } = require('../config/db');

class Loan {
    static async create(memberId, amount, interestRate, purpose, chamaId) {
        const totalAmount = amount * (1 + interestRate / 100);
        const [result] = await promisePool.execute(
            'INSERT INTO loans (member_id, amount, interest_rate, total_amount, balance, status, purpose, chama_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [memberId, amount, interestRate, totalAmount, totalAmount, 'pending', purpose, chamaId]
        );
        return result.insertId;
    }

    static async findAll(chamaId) {
        const [rows] = await promisePool.execute(`
            SELECT l.id, l.amount, l.interest_rate, l.total_amount, l.balance, l.status, l.purpose,
                   l.issue_date, l.due_date, l.created_at,
                   m.id as member_id, u.name as member_name, u.email as member_email
            FROM loans l
            JOIN members m ON l.member_id = m.id
            JOIN users u ON m.user_id = u.id
            WHERE l.chama_id = ?
            ORDER BY l.created_at DESC
        `, [chamaId]);
        return rows;
    }

    static async findById(id, chamaId) {
        const [rows] = await promisePool.execute(`
            SELECT l.id, l.amount, l.interest_rate, l.total_amount, l.balance, l.status, l.purpose,
                   l.issue_date, l.due_date, l.created_at,
                   m.id as member_id, u.name as member_name, u.email as member_email
            FROM loans l
            JOIN members m ON l.member_id = m.id
            JOIN users u ON m.user_id = u.id
            WHERE l.id = ? AND l.chama_id = ?
        `, [id, chamaId]);
        return rows[0];
    }

    static async findByMemberId(memberId, chamaId) {
        const [rows] = await promisePool.execute(`
            SELECT id, amount, interest_rate, total_amount, balance, status, purpose, issue_date, due_date, created_at
            FROM loans WHERE member_id = ? AND chama_id = ?
            ORDER BY created_at DESC
        `, [memberId, chamaId]);
        return rows;
    }

    static async updateStatus(id, status, approvedBy, chamaId) {
        const [result] = await promisePool.execute(
            'UPDATE loans SET status = ?, approved_by = ? WHERE id = ? AND chama_id = ?',
            [status, approvedBy, id, chamaId]
        );
        return result.affectedRows > 0;
    }

    static async approve(id, approvedBy, issueDate, dueDate, chamaId) {
        const [result] = await promisePool.execute(
            'UPDATE loans SET status = ?, approved_by = ?, issue_date = ?, due_date = ? WHERE id = ? AND chama_id = ?',
            ['active', approvedBy, issueDate, dueDate, id, chamaId]
        );
        const loan = await this.findById(id, chamaId);
        if (loan) {
            await promisePool.execute(
                'INSERT INTO transactions (member_id, transaction_type, amount, reference, transaction_date, chama_id) VALUES (?, ?, ?, ?, ?, ?)',
                [loan.member_id, 'loan_disbursement', loan.amount, `LOAN-${id}`, issueDate, chamaId]
            );
        }
        return result.affectedRows > 0;
    }

    static async updateBalance(id, newBalance, chamaId) {
        let status = 'active';
        if (newBalance <= 0) { status = 'paid'; newBalance = 0; }
        const [result] = await promisePool.execute(
            'UPDATE loans SET balance = ?, status = ? WHERE id = ? AND chama_id = ?',
            [newBalance, status, id, chamaId]
        );
        return result.affectedRows > 0;
    }

    static async getSummary(chamaId) {
        const [rows] = await promisePool.execute(`
            SELECT COUNT(*) as total_loans,
                   COALESCE(SUM(amount), 0) as total_amount,
                   COALESCE(SUM(balance), 0) as total_outstanding,
                   COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending,
                   COUNT(CASE WHEN status = 'active' THEN 1 END) as active,
                   COUNT(CASE WHEN status = 'paid' THEN 1 END) as paid
            FROM loans WHERE chama_id = ?
        `, [chamaId]);
        return rows[0];
    }
}

module.exports = Loan;