const AuditLog = require('../models/AuditLog');

const getLogs = async (req, res) => {
    try {
        const logs = await AuditLog.findAll(req.user.chama_id);
        res.json({ success: true, count: logs.length, logs });
    } catch (error) {
        console.error('Audit logs error:', error);
        res.status(500).json({ success: false, message: 'Server error while fetching audit logs' });
    }
};

module.exports = { getLogs };