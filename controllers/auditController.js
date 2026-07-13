const AuditLog = require('../models/AuditLog');

const getLogs = async (req, res) => {
    try {
        const logs = await AuditLog.findAll();
        res.json({ success: true, count: logs.length, logs });
    } catch (error) {
        console.error('Audit error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};

module.exports = { getLogs };