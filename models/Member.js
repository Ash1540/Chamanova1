const { promisePool } = require('../config/db');

class Member {
    // Create new member
    static async create(userId, phone, nationalId, joinDate) {
        const [result] = await promisePool.execute(
            'INSERT INTO members (user_id, phone, national_id, join_date) VALUES (?, ?, ?, ?)',
            [userId, phone, nationalId, joinDate]
        );
        return result.insertId;
    }

    // Get all members with user info
    static async findAll() {
        const [rows] = await promisePool.execute(`
            SELECT 
                m.id,
                m.phone,
                m.national_id,
                m.join_date,
                m.status,
                m.created_at,
                u.id as user_id,
                u.name,
                u.email,
                u.role
            FROM members m
            JOIN users u ON m.user_id = u.id
            ORDER BY m.created_at DESC
        `);
        return rows;
    }

    // Get member by ID
    static async findById(id) {
        const [rows] = await promisePool.execute(`
            SELECT 
                m.id,
                m.phone,
                m.national_id,
                m.join_date,
                m.status,
                m.created_at,
                u.id as user_id,
                u.name,
                u.email,
                u.role
            FROM members m
            JOIN users u ON m.user_id = u.id
            WHERE m.id = ?
        `, [id]);
        return rows[0];
    }

    // Get member by user ID
    static async findByUserId(userId) {
        const [rows] = await promisePool.execute(
            'SELECT * FROM members WHERE user_id = ?',
            [userId]
        );
        return rows[0];
    }

    // Update member
    static async update(id, phone, nationalId, joinDate) {
        const [result] = await promisePool.execute(
            'UPDATE members SET phone = ?, national_id = ?, join_date = ? WHERE id = ?',
            [phone, nationalId, joinDate, id]
        );
        return result.affectedRows > 0;
    }

    // Deactivate member
    static async deactivate(id) {
        const [result] = await promisePool.execute(
            'UPDATE members SET status = ? WHERE id = ?',
            ['inactive', id]
        );
        return result.affectedRows > 0;
    }

    // Activate member
    static async activate(id) {
        const [result] = await promisePool.execute(
            'UPDATE members SET status = ? WHERE id = ?',
            ['active', id]
        );
        return result.affectedRows > 0;
    }

    // Get total active members count
    static async getCount() {
        const [rows] = await promisePool.execute(
            "SELECT COUNT(*) as total FROM members WHERE status = 'active'"
        );
        return rows[0].total;
    }
}

module.exports = Member;