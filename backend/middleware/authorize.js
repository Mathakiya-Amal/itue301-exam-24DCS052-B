/**
 * Restricts route access to users whose req.user.role is in allowed roles.
 */
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you do not have permission to perform this action'
      });
    }
    return next();
  };
}

module.exports = authorize;
