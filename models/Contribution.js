const { promisePool } = require('../config/db');

class Contribution {
    // Record a new contribution
    static async create(memberId, amount, contributionDate, paymentMethod = 'cash', notes = null) {
        const [result] = await promisePool.execute(
            'INSERT INTO contributions (member_id, amount, contribution_date, payment_method, notes) VALUES (?, ?, ?, ?, ?)',
            [memberId, amount, contributionDate, paymentMethod, notes]
        );

        // Also record in transactions table
        await promisePool.execute(
            'INSERT INTO transactions (member_id, transaction_type, amount, reference, transaction_date) VALUES (?, ?, ?, ?, ?)',
            [memberId, 'contribution', amount, `CONT-${result.insertId}`, contributionDate]
        );

        return result.insertId;
    }

    // Get all contributions
    static async findAll() {
        const [rows] = await promisePool.execute(`
            SELECT 
                c.id,
                c.amount,
                c.contribution_date,
                c.payment_method,
                c.notes,
                c.created_at,
                m.id as member_id,
                u.name as member_name,
                u.email as member_email
            FROM contributions c
            JOIN members m ON c.member_id = m.id
            JOIN users u ON m.user_id = u.id
            ORDER BY c.contribution_date DESC
        `);
        return rows;
    }

    // Get contributions by member ID
    static async findByMemberId(memberId) {
        const [rows] = await promisePool.execute(`
            SELECT 
                c.id,
                c.amount,
                c.contribution_date,
                c.payment_method,
                c.notes,
                c.created_at
            FROM contributions c
            WHERE c.member_id = ?
            ORDER BY c.contribution_date DESC
        `, [memberId]);
        return rows;
    }

    // Get contribution by ID
    static async findById(id) {
        const [rows] = await promisePool.execute(`
            SELECT 
                c.id,
                c.amount,
                c.contribution_date,
                c.payment_method,
                c.notes,
                c.created_at,
                m.id as member_id,
                u.name as member_name
            FROM contributions c
            JOIN members m ON c.member_id = m.id
            JOIN users u ON m.user_id = u.id
            WHERE c.id = ?
        `, [id]);
        return rows[0];
    }

    // Get total contributions by member
    static async getTotalByMember(memberId) {
        const [rows] = await promisePool.execute(
            'SELECT COALESCE(SUM(amount), 0) as total FROM contributions WHERE member_id = ?',
            [memberId]
        );
        return rows[0].total;
    }

    // Get all contributions summary
    static async getSummary() {
        const [rows] = await promisePool.execute(`
            SELECT 
                COUNT(*) as total_contributions,
                COALESCE(SUM(amount), 0) as total_amount,
                COUNT(DISTINCT member_id) as contributing_members
            FROM contributions
        `);
        return rows[0];
    }

    // Get contributions by date range
    static async findByDateRange(startDate, endDate) {
        const [rows] = await promisePool.execute(`
            SELECT 
                c.id,
                c.amount,
                c.contribution_date,
                c.payment_method,
                m.id as member_id,
                u.name as member_name
            FROM contributions c
            JOIN members m ON c.member_id = m.id
            JOIN users u ON m.user_id = u.id
            WHERE c.contribution_date BETWEEN ? AND ?
            ORDER BY c.contribution_date DESC
        `, [startDate, endDate]);
        return rows;
    }
}

module.exports = Contribution;