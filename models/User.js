const { promisePool } = require('../config/db');

class User {
    static async findByEmail(email) {
        const [rows] = await promisePool.execute(
            'SELECT * FROM users WHERE email = ?',
            [email]
        );
        return rows[0];
    }

    static async findById(id) {
        const [rows] = await promisePool.execute(
            'SELECT id, name, email, role, chama_id, created_at FROM users WHERE id = ?',
            [id]
        );
        return rows[0];
    }

    static async create(name, email, hashedPassword, role = 'member', chamaId = null) {
        const [result] = await promisePool.execute(
            'INSERT INTO users (name, email, password, role, chama_id) VALUES (?, ?, ?, ?, ?)',
            [name, email, hashedPassword, role, chamaId]
        );
        return result.insertId;
    }
}

module.exports = User;