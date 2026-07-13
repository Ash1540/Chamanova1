const { promisePool } = require('../config/db');

class AuditLog {
    static async create(userId, action, description) {
        await promisePool.execute(
            'INSERT INTO audit_logs (user_id, action, description) VALUES (?, ?, ?)',
            [userId, action, description]
        );
    }

    static async findAll() {
        const [rows] = await promisePool.execute(
            'SELECT a.*, u.name, u.email FROM audit_logs a LEFT JOIN users u ON a.user_id = u.id ORDER BY a.timestamp DESC LIMIT 100'
        );
        return rows;
    }
}

module.exports = AuditLog;