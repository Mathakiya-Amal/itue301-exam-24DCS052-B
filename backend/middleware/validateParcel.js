const ALLOWED_SERVICE_TYPES = ['standard', 'express'];

/**
 * Validates POST /api/v1/parcels body before any database call.
 */
function validateParcel(req, res, next) {
  const { destinationCity, weightKg, serviceType } = req.body || {};

  if (typeof destinationCity !== 'string' || destinationCity.trim().length === 0) {
    return res.status(400).json({
      success: false,
      message: 'destinationCity must be a non-empty string'
    });
  }

  if (typeof weightKg !== 'number' || !Number.isFinite(weightKg)) {
    return res.status(400).json({
      success: false,
      message: 'weightKg must be a valid number'
    });
  }

  if (!ALLOWED_SERVICE_TYPES.includes(serviceType)) {
    return res.status(400).json({
      success: false,
      message: `serviceType must be one of: ${ALLOWED_SERVICE_TYPES.join(', ')}`
    });
  }

  return next();
}

module.exports = validateParcel;
