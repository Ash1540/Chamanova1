const express = require('express');
const router = express.Router();
const {
    recordContribution,
    getContributions,
    getMemberContributions,
    getContributionSummary
} = require('../controllers/contributionController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.post('/', authorize('admin'), recordContribution);
router.get('/', getContributions);
router.get('/summary', getContributionSummary);
router.get('/member/:memberId', getMemberContributions);

module.exports = router;