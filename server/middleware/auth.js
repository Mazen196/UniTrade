const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Protects a route: the request must carry a valid token (user is logged in).
module.exports = async function protect(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: "Not logged in" });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select("-password");
    if (!user) return res.status(401).json({ message: "User no longer exists" });
    if (user.isBanned) return res.status(403).json({ message: "This account is banned" });
    req.user = user;
    next();
  } catch {
    res.status(401).json({ message: "Invalid or expired token" });
  }
};


// Use AFTER protect. Only users with role "admin" may continue.
function adminOnly(req, res, next) {
  if (!req.user) return res.status(401).json({ message: "Not logged in" });
  if (req.user.role !== "admin") return res.status(403).json({ message: "Admin access required" });
  next();
}

module.exports.adminOnly = adminOnly;