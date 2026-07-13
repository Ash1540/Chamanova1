const { promisePool } = require('../config/db');

class Loan {
    // Apply for a new loan
    static async create(memberId, amount, interestRate = 0, purpose = null) {
        const totalAmount = amount * (1 + interestRate / 100);

        const [result] = await promisePool.execute(
            'INSERT INTO loans (member_id, amount, interest_rate, total_amount, balance, status, purpose, issue_date) VALUES (?, ?, ?, ?, ?, ?, ?, NULL)',
            [memberId, amount, interestRate, totalAmount, totalAmount, 'pending', purpose]
        );

        return result.insertId;
    }

    // Get all loans
    static async findAll() {
        const [rows] = await promisePool.execute(`
            SELECT 
                l.id,
                l.amount,
                l.interest_rate,
                l.total_amount,
                l.balance,
                l.status,
                l.purpose,
                l.issue_date,
                l.due_date,
                l.created_at,
                m.id as member_id,
                u.name as member_name,
                u.email as member_email
            FROM loans l
            JOIN members m ON l.member_id = m.id
            JOIN users u ON m.user_id = u.id
            ORDER BY l.created_at DESC
        `);
        return rows;
    }

    // Get loans by member ID
    static async findByMemberId(memberId) {
        const [rows] = await promisePool.execute(`
            SELECT 
                l.id,
                l.amount,
                l.interest_rate,
                l.total_amount,
                l.balance,
                l.status,
                l.purpose,
                l.issue_date,
                l.due_date,
                l.created_at
            FROM loans l
            WHERE l.member_id = ?
            ORDER BY l.created_at DESC
        `, [memberId]);
        return rows;
    }

    // Get loan by ID
    static async findById(id) {
        const [rows] = await promisePool.execute(`
            SELECT 
                l.id,
                l.amount,
                l.interest_rate,
                l.total_amount,
                l.balance,
                l.status,
                l.purpose,
                l.issue_date,
                l.due_date,
                l.created_at,
                m.id as member_id,
                u.name as member_name,
                u.email as member_email
            FROM loans l
            JOIN members m ON l.member_id = m.id
            JOIN users u ON m.user_id = u.id
            WHERE l.id = ?
        `, [id]);
        return rows[0];
    }

    // Update loan status (approve/reject)
    static async updateStatus(id, status, approvedBy = null) {
        const [result] = await promisePool.execute(
            'UPDATE loans SET status = ?, approved_by = ? WHERE id = ?',
            [status, approvedBy, id]
        );
        return result.affectedRows > 0;
    }

    // Approve loan with details
    static async approve(id, approvedBy, issueDate, dueDate) {
        const [result] = await promisePool.execute(
            'UPDATE loans SET status = ?, approved_by = ?, issue_date = ?, due_date = ? WHERE id = ?',
            ['active', approvedBy, issueDate, dueDate, id]
        );

        // Get loan details for transaction record
        const loan = await this.findById(id);

        // Record loan disbursement in transactions
        if (loan) {
            await promisePool.execute(
                'INSERT INTO transactions (member_id, transaction_type, amount, reference, transaction_date) VALUES (?, ?, ?, ?, ?)',
                [loan.member_id, 'loan_disbursement', loan.amount, `LOAN-${id}`, issueDate]
            );
        }

        return result.affectedRows > 0;
    }

    // Update loan balance after repayment
    static async updateBalance(id, newBalance) {
        let status = 'active';
        if (newBalance <= 0) {
            status = 'paid';
            newBalance = 0;
        }

        const [result] = await promisePool.execute(
            'UPDATE loans SET balance = ?, status = ? WHERE id = ?',
            [newBalance, status, id]
        );
        return result.affectedRows > 0;
    }

    // Get loan summary
    static async getSummary() {
        const [rows] = await promisePool.execute(`
            SELECT 
                COUNT(*) as total_loans,
                COALESCE(SUM(amount), 0) as total_amount,
                COALESCE(SUM(balance), 0) as total_outstanding,
                COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending,
                COUNT(CASE WHEN status = 'active' THEN 1 END) as active,
                COUNT(CASE WHEN status = 'paid' THEN 1 END) as paid
            FROM loans
        `);
        return rows[0];
    }
}

module.exports = Loan;