const Customer = require('../models/Customer');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');
const parcelEvents = require('../events/parcelEvents');

const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

function computeCharge(weightKg, serviceType) {
  const base = 50 + 20 * weightKg;
  const total = serviceType === 'express' ? base * 1.5 : base;
  return Math.round(total);
}

function generateTrackingId() {
  const randomDigits = Math.floor(100 + Math.random() * 900);
  return `SP${Date.now()}${randomDigits}`;
}

/**
 * POST /api/v1/parcels
 * Validates operational origin hub, computes server-side charge,
 * assigns an available delivery agent if unspecified, and emits parcel-booked.
 */
async function createParcel(req, res, next) {
  try {
    const { originHubId, destinationCity, weightKg, serviceType } = req.body;

    if (!originHubId) {
      return res.status(400).json({
        success: false,
        message: 'originHubId is required'
      });
    }

    const hub = await Hub.findById(originHubId);
    if (!hub) {
      return res.status(400).json({
        success: false,
        message: 'Origin hub does not exist'
      });
    }

    if (!hub.isOperational) {
      return res.status(400).json({
        success: false,
        message: 'Selected origin hub is not operational'
      });
    }

    // Ignore any client-sent charge; compute strictly on the server
    const charge = computeCharge(weightKg, serviceType);

    // Assign a default delivery agent if available so agents immediately see incoming bookings
    const defaultAgent = await Customer.findOne({ role: 'agent' })
      .sort({ createdAt: 1 })
      .select('_id')
      .lean();

    const created = await Parcel.create({
      trackingId: generateTrackingId(),
      customerId: req.user.id,
      originHubId: hub._id,
      assignedAgentId: defaultAgent ? defaultAgent._id : null,
      destinationCity: destinationCity.trim(),
      weightKg,
      serviceType,
      charge,
      status: 'booked'
    });

    const parcel = await Parcel.findById(created._id)
      .populate('originHubId', 'name city')
      .populate('assignedAgentId', 'name email phone');

    const customer = await Customer.findById(req.user.id).select('email').lean();
    parcelEvents.emit('parcel-booked', {
      trackingId: parcel.trackingId,
      destinationCity: parcel.destinationCity,
      email: customer?.email || 'unknown'
    });

    return res.status(201).json({
      success: true,
      parcel
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/v1/parcels/my
 * Lists parcels belonging to the authenticated customer (or all for admin),
 * sorted newest first, with originHubId and assignedAgentId populated.
 */
async function getMyParcels(req, res, next) {
  try {
    const filter = req.user.role === 'admin' ? {} : { customerId: req.user.id };
    const parcels = await Parcel.find(filter)
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city')
      .populate('assignedAgentId', 'name email phone')
      .populate('customerId', 'name email phone');

    return res.status(200).json({
      success: true,
      parcels
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/v1/parcels/assigned
 * Lists ONLY parcels assigned to the logged-in agent (or all parcels for admin).
 */
async function getAssignedParcels(req, res, next) {
  try {
    const filter =
      req.user.role === 'admin' ? {} : { assignedAgentId: req.user.id };

    const parcels = await Parcel.find(filter)
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city')
      .populate('customerId', 'name email phone')
      .populate('assignedAgentId', 'name email phone');

    return res.status(200).json({
      success: true,
      parcels
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/v1/parcels/:id/cancel
 * Cancels a parcel only if owned by req.user.id (or admin) and currently 'booked'.
 */
async function cancelParcel(req, res, next) {
  try {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found'
      });
    }

    if (
      parcel.customerId.toString() !== req.user.id &&
      req.user.role !== 'admin'
    ) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only cancel your own parcel'
      });
    }

    if (parcel.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Only booked parcels can be cancelled (current status: '${parcel.status}')`
      });
    }

    parcel.status = 'cancelled';
    await parcel.save();

    const populated = await Parcel.findById(parcel._id)
      .populate('originHubId', 'name city')
      .populate('assignedAgentId', 'name email phone')
      .populate('customerId', 'name email phone');

    return res.status(200).json({
      success: true,
      parcel: populated
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/v1/parcels/:id/status
 * Advances parcel status strictly one step forward along FLOW:
 * booked -> in-transit -> out-for-delivery -> delivered.
 */
async function advanceParcelStatus(req, res, next) {
  try {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found'
      });
    }

    if (
      req.user.role === 'agent' &&
      parcel.assignedAgentId &&
      parcel.assignedAgentId.toString() !== req.user.id
    ) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: this parcel is assigned to another delivery agent'
      });
    }

    const currentIndex = FLOW.indexOf(parcel.status);
    if (currentIndex === -1 || currentIndex >= FLOW.length - 1) {
      return res.status(400).json({
        success: false,
        message: `Cannot advance parcel from '${parcel.status}' status`
      });
    }

    const expectedNextStatus = FLOW[currentIndex + 1];
    if (req.body && req.body.status !== undefined) {
      const requestedIndex = FLOW.indexOf(req.body.status);
      if (requestedIndex !== currentIndex + 1) {
        return res.status(400).json({
          success: false,
          message: `Invalid status transition from '${parcel.status}' to '${req.body.status}'. Next allowed status is '${expectedNextStatus}'.`
        });
      }
    }

    parcel.status = expectedNextStatus;
    await parcel.save();

    const populated = await Parcel.findById(parcel._id)
      .populate('originHubId', 'name city')
      .populate('assignedAgentId', 'name email phone')
      .populate('customerId', 'name email phone');

    return res.status(200).json({
      success: true,
      parcel: populated
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createParcel,
  getMyParcels,
  getAssignedParcels,
  cancelParcel,
  advanceParcelStatus
};
