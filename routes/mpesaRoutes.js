const express = require('express');
const router = express.Router();
const {
    initiateContribution,
    initiateRepayment,
    mpesaCallback
} = require('../controllers/mpesaController');
const { protect } = require('../middleware/auth');

// Protected routes
router.post('/contribute', protect, initiateContribution);
router.post('/repay', protect, initiateRepayment);

// Public callback (M-Pesa calls this)
router.post('/callback', mpesaCallback);

module.exports = router;