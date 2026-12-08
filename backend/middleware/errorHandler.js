/**
 * Global error handler registered last in the Express pipeline.
 * Maps Mongoose database errors to structured JSON without exposing stack traces.
 */
function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  // Malformed JSON request body
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      message: 'Invalid JSON payload'
    });
  }

  // Mongoose schema validation error -> 400 with list of messages
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors || {}).map((item) => item.message);
    return res.status(400).json({
      success: false,
      message: errors[0] || 'Validation failed',
      errors
    });
  }

  // MongoDB duplicate key error (e.g. duplicate email or trackingId) -> 409
  if (err.code === 11000) {
    const fields = Object.keys(err.keyValue || {});
    const message =
      fields.includes('email')
        ? 'Email is already registered'
        : `Duplicate value for ${fields.join(', ') || 'unique field'}`;
    return res.status(409).json({
      success: false,
      message
    });
  }

  // Invalid MongoDB ObjectId -> 400
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: `Invalid ${err.path || 'ID'} format`
    });
  }

  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal server error';

  return res.status(statusCode).json({
    success: false,
    message
  });
}

module.exports = errorHandler;
