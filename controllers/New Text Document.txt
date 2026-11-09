const { promisePool } = require('../config/db');

const getMyChama = async (req, res) => {
    try {
        const [rows] = await promisePool.execute(
            'SELECT id, name, invite_code, created_at FROM chamas WHERE id = ?',
            [req.user.chama_id]
        );

        if (rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Chama not found' });
        }

        res.json({ success: true, chama: rows[0] });
    } catch (error) {
        console.error('Get chama error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};

module.exports = { getMyChama };