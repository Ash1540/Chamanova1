const express = require('express');
const router = express.Router();
const {
    getDashboard,
    getGroupReport,
    getMemberReport,
    getMemberContributionReport,
    getLoanStatusReport,
    getFinancialSummary,
    getTransactionReport
} = require('../controllers/reportController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.get('/dashboard', authorize('admin'), getDashboard);
router.get('/group', getGroupReport);
router.get('/member/:id', getMemberReport);
router.get('/member-contributions', getMemberContributionReport);
router.get('/loan-status', getLoanStatusReport);
router.get('/financial-summary', authorize('admin'), getFinancialSummary);
router.get('/transactions', getTransactionReport);

module.exports = router;