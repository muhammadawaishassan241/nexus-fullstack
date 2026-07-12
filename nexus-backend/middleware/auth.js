const jwt = require("jsonwebtoken");

// This middleware checks that a valid JWT was sent in the request.
// Use it on any route that should only work for logged-in users:
//   router.get("/me", protect, getMyProfile);
function protect(req, res, next) {
  const authHeader = req.headers.authorization; // expects "Bearer <token>"

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Not authorized, no token provided" });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // Attach the decoded payload (id, role) to req.user so later
    // route handlers know who's making the request.
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Not authorized, token invalid or expired" });
  }
}

// This middleware checks the user's role AFTER `protect` has run.
// Use it for role-restricted routes, e.g. only investors can fund a startup:
//   router.post("/fund", protect, requireRole("investor"), fundStartup);
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: "Forbidden: insufficient permissions" });
    }
    next();
  };
}

module.exports = { protect, requireRole };
