const express = require('express');
const router = express.Router();
const { createMember, getMembers, getMember, updateMember, deactivateMember } = require('../controllers/memberController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.post('/', authorize('admin'), createMember);
router.get('/', getMembers);
router.get('/:id', getMember);
router.put('/:id', authorize('admin'), updateMember);
router.put('/:id/deactivate', authorize('admin'), deactivateMember);

module.exports = router;