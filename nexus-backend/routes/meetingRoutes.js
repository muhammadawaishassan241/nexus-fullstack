const express = require("express");
const router = express.Router();
const {
  scheduleMeeting,
  getMyMeetings,
  acceptMeeting,
  rejectMeeting,
  cancelMeeting,
} = require("../controllers/meetingController");
const { protect } = require("../middleware/auth");

// Every meeting route requires a logged-in user
router.post("/", protect, scheduleMeeting);
router.get("/", protect, getMyMeetings);
router.patch("/:id/accept", protect, acceptMeeting);
router.patch("/:id/reject", protect, rejectMeeting);
router.patch("/:id/cancel", protect, cancelMeeting);

module.exports = router;
