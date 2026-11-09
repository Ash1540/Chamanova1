const { promisePool } = require('../config/db');

class Contribution {
    static async create(memberId, amount, contributionDate, paymentMethod, notes, chamaId) {
        const [result] = await promisePool.execute(
            'INSERT INTO contributions (member_id, amount, contribution_date, payment_method, notes, chama_id) VALUES (?, ?, ?, ?, ?, ?)',
            [memberId, amount, contributionDate, paymentMethod, notes, chamaId]
        );
        await promisePool.execute(
            'INSERT INTO transactions (member_id, transaction_type, amount, reference, transaction_date, chama_id) VALUES (?, ?, ?, ?, ?, ?)',
            [memberId, 'contribution', amount, `CONT-${result.insertId}`, contributionDate, chamaId]
        );
        return result.insertId;
    }

    static async findAll(chamaId) {
        const [rows] = await promisePool.execute(`
            SELECT c.id, c.amount, c.contribution_date, c.payment_method, c.notes, c.created_at,
                   m.id as member_id, u.name as member_name, u.email as member_email
            FROM contributions c
            JOIN members m ON c.member_id = m.id
            JOIN users u ON m.user_id = u.id
            WHERE c.chama_id = ?
            ORDER BY c.contribution_date DESC
        `, [chamaId]);
        return rows;
    }

    static async findByMemberId(memberId, chamaId) {
        const [rows] = await promisePool.execute(`
            SELECT id, amount, contribution_date, payment_method, notes, created_at
            FROM contributions
            WHERE member_id = ? AND chama_id = ?
            ORDER BY contribution_date DESC
        `, [memberId, chamaId]);
        return rows;
    }

    static async findById(id, chamaId) {
        const [rows] = await promisePool.execute(`
            SELECT c.id, c.amount, c.contribution_date, c.payment_method, c.notes, c.created_at,
                   m.id as member_id, u.name as member_name
            FROM contributions c
            JOIN members m ON c.member_id = m.id
            JOIN users u ON m.user_id = u.id
            WHERE c.id = ? AND c.chama_id = ?
        `, [id, chamaId]);
        return rows[0];
    }

    static async getTotalByMember(memberId, chamaId) {
        const [rows] = await promisePool.execute(
            'SELECT COALESCE(SUM(amount), 0) as total FROM contributions WHERE member_id = ? AND chama_id = ?',
            [memberId, chamaId]
        );
        return rows[0].total;
    }

    static async getSummary(chamaId) {
        const [rows] = await promisePool.execute(`
            SELECT COUNT(*) as total_contributions,
                   COALESCE(SUM(amount), 0) as total_amount,
                   COUNT(DISTINCT member_id) as contributing_members
            FROM contributions WHERE chama_id = ?
        `, [chamaId]);
        return rows[0];
    }
}

module.exports = Contribution;