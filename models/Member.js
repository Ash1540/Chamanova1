const { promisePool } = require('../config/db');

class Member {
    static async create(userId, phone, nationalId, joinDate, chamaId) {
        const [result] = await promisePool.execute(
            'INSERT INTO members (user_id, phone, national_id, join_date, chama_id) VALUES (?, ?, ?, ?, ?)',
            [userId, phone, nationalId, joinDate, chamaId]
        );
        return result.insertId;
    }

    static async findAll(chamaId) {
        const [rows] = await promisePool.execute(`
            SELECT m.id, m.phone, m.national_id, m.join_date, m.status, m.created_at,
                   u.id as user_id, u.name, u.email, u.role
            FROM members m
            JOIN users u ON m.user_id = u.id
            WHERE m.chama_id = ?
            ORDER BY m.created_at DESC
        `, [chamaId]);
        return rows;
    }

    static async findById(id, chamaId) {
        const [rows] = await promisePool.execute(`
            SELECT m.id, m.phone, m.national_id, m.join_date, m.status, m.created_at,
                   u.id as user_id, u.name, u.email, u.role
            FROM members m
            JOIN users u ON m.user_id = u.id
            WHERE m.id = ? AND m.chama_id = ?
        `, [id, chamaId]);
        return rows[0];
    }

    static async findByUserId(userId) {
        const [rows] = await promisePool.execute(
            'SELECT * FROM members WHERE user_id = ?',
            [userId]
        );
        return rows[0];
    }

    static async update(id, phone, nationalId, joinDate, chamaId) {
        const [result] = await promisePool.execute(
            'UPDATE members SET phone = ?, national_id = ?, join_date = ? WHERE id = ? AND chama_id = ?',
            [phone, nationalId, joinDate, id, chamaId]
        );
        return result.affectedRows > 0;
    }

    static async deactivate(id, chamaId) {
        const [result] = await promisePool.execute(
            'UPDATE members SET status = ? WHERE id = ? AND chama_id = ?',
            ['inactive', id, chamaId]
        );
        return result.affectedRows > 0;
    }

    static async getCount(chamaId) {
        const [rows] = await promisePool.execute(
            "SELECT COUNT(*) as total FROM members WHERE status = 'active' AND chama_id = ?",
            [chamaId]
        );
        return rows[0].total;
    }
}

module.exports = Member;