const express = require('express');
const {
  getAdminOverview,
  createUser,
  updateUserRole,
  deleteUser,
  assignParcelAgent,
  createHub
} = require('../controllers/adminController');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

const router = express.Router();

router.use(authGuard, authorize('admin'));

router.get('/overview', getAdminOverview);
router.post('/users', createUser);
router.patch('/users/:id/role', updateUserRole);
router.delete('/users/:id', deleteUser);
router.patch('/parcels/:id/assign', assignParcelAgent);
router.post('/hubs', createHub);

module.exports = router;
