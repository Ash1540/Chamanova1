const { promisePool } = require('../config/db');

class User {
    // Find user by email
    static async findByEmail(email) {
        const [rows] = await promisePool.execute(
            'SELECT * FROM users WHERE email = ?',
            [email]
        );
        return rows[0];
    }

    // Find user by ID
    static async findById(id) {
        const [rows] = await promisePool.execute(
            'SELECT id, name, email, role, created_at FROM users WHERE id = ?',
            [id]
        );
        return rows[0];
    }

    // Create new user
    static async create(name, email, hashedPassword, role = 'member') {
        const [result] = await promisePool.execute(
            'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
            [name, email, hashedPassword, role]
        );
        return result.insertId;
    }
}

module.exports = User;