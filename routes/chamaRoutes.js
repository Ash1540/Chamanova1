const express = require('express');
const router = express.Router();
const { getMyChama } = require('../controllers/chamaController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/my', getMyChama);

module.exports = router;