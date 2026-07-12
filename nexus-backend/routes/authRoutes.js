const express = require("express");
const router = express.Router();
const { register, login, getMe, updateMe } = require("../controllers/authController");
const { protect } = require("../middleware/auth");

// Public routes — no token needed
router.post("/register", register);
router.post("/login", login);

// Protected routes — must send a valid JWT in the Authorization header
router.get("/me", protect, getMe);
router.put("/me", protect, updateMe);

module.exports = router;
