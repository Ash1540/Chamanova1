const express = require('express');
const router = express.Router();
const {
    applyForLoan,
    getLoans,
    getLoan,
    getMemberLoans,
    updateLoanStatus,
    recordRepayment,
    getLoanSummary
} = require('../controllers/loanController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.post('/', applyForLoan);
router.get('/', getLoans);
router.get('/summary', getLoanSummary);
router.get('/member/:memberId', getMemberLoans);
router.get('/:id', getLoan);
router.put('/:id/status', authorize('admin'), updateLoanStatus);
router.post('/:id/repay', recordRepayment);

module.exports = router;