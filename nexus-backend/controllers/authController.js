const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { findUserByEmail, findUserById, createUser, updateUser } = require("../models/User");

// Helper: creates a signed JWT containing the user's id and role.
function generateToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}

// Helper: shapes a DB user row into the exact object the frontend expects,
// and makes sure the password hash is never sent to the client.
function toPublicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    bio: user.bio,
    avatarUrl: `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=random`,
    isOnline: true,
    createdAt: user.created_at,
  };
}

// POST /api/auth/register
async function register(req, res) {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const existingUser = await findUserByEmail(email);
    if (existingUser) {
      return res.status(409).json({ message: "An account with this email already exists" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await createUser({ name, email, password: hashedPassword, role });

    const token = generateToken(user);

    res.status(201).json({ token, user: toPublicUser(user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error during registration" });
  }
}

// POST /api/auth/login
async function login(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = await findUserByEmail(email);
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const token = generateToken(user);

    res.json({ token, user: toPublicUser(user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error during login" });
  }
}

// GET /api/auth/me  (protected route — needs a valid token)
async function getMe(req, res) {
  try {
    const user = await findUserById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json(toPublicUser(user));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error fetching profile" });
  }
}

// PUT /api/auth/me  (protected route — update your own profile)
async function updateMe(req, res) {
  try {
    const { name, bio, startupName, startupHistory, investmentHistory, investmentPreferences } = req.body;

    const updates = {};
    if (name) updates.name = name;
    if (bio !== undefined) updates.bio = bio;
    if (startupName !== undefined) updates.startup_name = startupName;
    if (startupHistory !== undefined) updates.startup_history = startupHistory;
    if (investmentHistory !== undefined) updates.investment_history = investmentHistory;
    if (investmentPreferences !== undefined) updates.investment_preferences = investmentPreferences;

    const user = await updateUser(req.user.id, updates);
    res.json(toPublicUser(user));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error updating profile" });
  }
}

module.exports = { register, login, getMe, updateMe };
