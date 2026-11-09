const { promisePool } = require('../config/db');

class AuditLog {
    static async create(userId, action, description, chamaId = null) {
        try {
            await promisePool.execute(
                'INSERT INTO audit_logs (user_id, action, description, chama_id) VALUES (?, ?, ?, ?)',
                [userId, action, description, chamaId]
            );
        } catch (e) {
            console.error('Audit log error:', e.message);
        }
    }

    static async findAll(chamaId) {
        const [rows] = await promisePool.execute(`
            SELECT a.id, a.action, a.description, a.timestamp,
                   u.name as user_name, u.email as user_email, u.role as user_role
            FROM audit_logs a
            LEFT JOIN users u ON a.user_id = u.id
            WHERE a.chama_id = ?
            ORDER BY a.timestamp DESC
            LIMIT 100
        `, [chamaId]);
        return rows;
    }
}

module.exports = AuditLog;