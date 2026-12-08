const express = require('express');
const {
  createParcel,
  getMyParcels,
  getAssignedParcels,
  cancelParcel,
  advanceParcelStatus
} = require('../controllers/parcelController');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateParcel = require('../middleware/validateParcel');

const router = express.Router();

router.post('/', authGuard, authorize('customer', 'admin'), validateParcel, createParcel);
router.get('/my', authGuard, authorize('customer', 'admin'), getMyParcels);
router.get('/assigned', authGuard, authorize('agent', 'admin'), getAssignedParcels);
router.patch('/:id/cancel', authGuard, cancelParcel);
router.patch('/:id/status', authGuard, authorize('agent', 'admin'), advanceParcelStatus);

module.exports = router;
