const { isAdminEmail } = require("../constants/admin");

const requireAdmin = (req, res, next) => {
  const isAdmin = req.user?.role === "admin" || isAdminEmail(req.user?.email);

  if (!isAdmin) {
    return res.status(403).json({
      success: false,
      message: "Admin access required",
    });
  }

  next();
};

module.exports = { requireAdmin };
