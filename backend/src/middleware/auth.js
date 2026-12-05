const jwt = require("jsonwebtoken");

function authRequired(req, res, next) {
  const token = req.cookies?.session;
  if (!token) {
    return res.status(401).json({ success: false, message: "Please log in" });
  }

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ success: false, message: "Invalid or expired session" });
  }
}

module.exports = { authRequired };
