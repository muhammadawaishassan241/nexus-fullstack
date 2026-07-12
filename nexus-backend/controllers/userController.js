const { findAllUsersExcept } = require("../models/User");

function toPublicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    bio: user.bio,
    avatarUrl: `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=random`,
    createdAt: user.created_at,
  };
}

// GET /api/users — list everyone except the logged-in user.
// Optional ?role=investor or ?role=entrepreneur to filter.
async function getUsers(req, res) {
  try {
    const users = await findAllUsersExcept(req.user.id);
    const { role } = req.query;

    const filtered = role ? users.filter((u) => u.role === role) : users;

    res.json(filtered.map(toPublicUser));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error fetching users" });
  }
}

module.exports = { getUsers };