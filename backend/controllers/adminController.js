const bcrypt = require('bcryptjs');
const Customer = require('../models/Customer');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');
const { hubCache, HUBS_CACHE_KEY } = require('./hubController');

/**
 * GET /api/v1/admin/overview
 * Returns full dashboard metrics, all parcels (with customer, hub, and agent populated),
 * all users (excluding passwords), and all hubs.
 */
async function getAdminOverview(req, res, next) {
  try {
    const [users, hubs, parcels] = await Promise.all([
      Customer.find().sort({ role: 1, createdAt: -1 }).lean(),
      Hub.find().sort({ name: 1 }).lean(),
      Parcel.find()
        .sort({ createdAt: -1 })
        .populate('customerId', 'name email phone')
        .populate('originHubId', 'name city')
        .populate('assignedAgentId', 'name email phone')
        .lean()
    ]);

    const totalRevenue = parcels
      .filter((p) => p.status !== 'cancelled')
      .reduce((sum, p) => sum + (p.charge || 0), 0);

    const stats = {
      totalUsers: users.length,
      totalCustomers: users.filter((u) => u.role === 'customer').length,
      totalAgents: users.filter((u) => u.role === 'agent').length,
      totalHubs: hubs.length,
      operationalHubs: hubs.filter((h) => h.isOperational).length,
      totalParcels: parcels.length,
      bookedCount: parcels.filter((p) => p.status === 'booked').length,
      inTransitCount: parcels.filter(
        (p) => p.status === 'in-transit' || p.status === 'out-for-delivery'
      ).length,
      deliveredCount: parcels.filter((p) => p.status === 'delivered').length,
      totalRevenue
    };

    return res.status(200).json({
      success: true,
      stats,
      users,
      hubs,
      parcels
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/v1/admin/users
 * Creates a customer, agent, or admin account.
 */
async function createUser(req, res, next) {
  try {
    const { name, email, password, phone, role } = req.body || {};
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and password are required'
      });
    }

    const allowedRoles = ['customer', 'agent', 'admin'];
    const finalRole = allowedRoles.includes(role) ? role : 'customer';

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await Customer.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'Email is already registered'
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const created = await Customer.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password: hashedPassword,
      phone: phone ? String(phone).trim() : undefined,
      role: finalRole
    });

    const userObj = created.toObject();
    delete userObj.password;

    return res.status(201).json({
      success: true,
      user: userObj
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/v1/admin/users/:id/role
 * Updates a user's role.
 */
async function updateUserRole(req, res, next) {
  try {
    const { role } = req.body || {};
    if (!['customer', 'agent', 'admin'].includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Role must be customer, agent, or admin'
      });
    }

    const user = await Customer.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true, runValidators: true }
    ).lean();

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    return res.status(200).json({
      success: true,
      user
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /api/v1/admin/users/:id
 * Deletes a user account (cannot delete the currently logged-in admin).
 */
async function deleteUser(req, res, next) {
  try {
    if (req.params.id === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'You cannot delete your own active admin account'
      });
    }

    const user = await Customer.findByIdAndDelete(req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    if (user.role === 'agent') {
      await Parcel.updateMany(
        { assignedAgentId: user._id },
        { $set: { assignedAgentId: null } }
      );
    }

    return res.status(200).json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/v1/admin/parcels/:id/assign
 * Assigns or reassigns a parcel to a specific delivery agent.
 */
async function assignParcelAgent(req, res, next) {
  try {
    const { assignedAgentId } = req.body || {};

    let agentIdToSave = null;
    if (assignedAgentId) {
      const agent = await Customer.findById(assignedAgentId);
      if (!agent || agent.role !== 'agent') {
        return res.status(400).json({
          success: false,
          message: 'Selected user is not a valid delivery agent'
        });
      }
      agentIdToSave = agent._id;
    }

    const parcel = await Parcel.findByIdAndUpdate(
      req.params.id,
      { assignedAgentId: agentIdToSave },
      { new: true }
    )
      .populate('customerId', 'name email phone')
      .populate('originHubId', 'name city')
      .populate('assignedAgentId', 'name email phone');

    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found'
      });
    }

    return res.status(200).json({
      success: true,
      parcel
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/v1/admin/hubs
 * Creates a new hub and invalidates the hubs cache.
 */
async function createHub(req, res, next) {
  try {
    const { name, city, pincode, isOperational } = req.body || {};
    const hub = await Hub.create({
      name,
      city,
      pincode,
      isOperational: isOperational !== undefined ? Boolean(isOperational) : true
    });

    hubCache.del(HUBS_CACHE_KEY);

    return res.status(201).json({
      success: true,
      hub
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getAdminOverview,
  createUser,
  updateUserRole,
  deleteUser,
  assignParcelAgent,
  createHub
};
