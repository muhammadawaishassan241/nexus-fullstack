const {
  findMeetingsForUser,
  hasConflict,
  createMeeting,
  findMeetingById,
  updateMeetingStatus,
} = require("../models/Meeting");

// POST /api/meetings  — schedule a new meeting request
async function scheduleMeeting(req, res) {
  try {
    const requesterId = req.user.id; // comes from the JWT via the `protect` middleware
    const { recipientId, title, description, startTime, endTime } = req.body;

    if (!recipientId || !title || !startTime || !endTime) {
      return res.status(400).json({ message: "recipientId, title, startTime, and endTime are required" });
    }

    if (new Date(startTime) >= new Date(endTime)) {
      return res.status(400).json({ message: "endTime must be after startTime" });
    }

    // Check both people's calendars for overlaps before booking.
    const requesterBusy = await hasConflict(requesterId, startTime, endTime);
    if (requesterBusy) {
      return res.status(409).json({ message: "You already have a meeting during this time" });
    }

    const recipientBusy = await hasConflict(recipientId, startTime, endTime);
    if (recipientBusy) {
      return res.status(409).json({ message: "The other person already has a meeting during this time" });
    }

    const meeting = await createMeeting({
      requesterId,
      recipientId,
      title,
      description,
      startTime,
      endTime,
    });

    res.status(201).json(meeting);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error scheduling meeting" });
  }
}

// GET /api/meetings  — list all meetings for the logged-in user
async function getMyMeetings(req, res) {
  try {
    const meetings = await findMeetingsForUser(req.user.id);
    res.json(meetings);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error fetching meetings" });
  }
}

// PATCH /api/meetings/:id/accept  — recipient accepts a pending meeting
async function acceptMeeting(req, res) {
  try {
    const meeting = await findMeetingById(req.params.id);
    if (!meeting) {
      return res.status(404).json({ message: "Meeting not found" });
    }

    // Only the person the meeting was requested WITH can accept it.
    if (meeting.recipient_id !== req.user.id) {
      return res.status(403).json({ message: "Only the recipient can accept this meeting" });
    }

    const updated = await updateMeetingStatus(req.params.id, "accepted");
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error accepting meeting" });
  }
}

// PATCH /api/meetings/:id/reject  — recipient rejects a pending meeting
async function rejectMeeting(req, res) {
  try {
    const meeting = await findMeetingById(req.params.id);
    if (!meeting) {
      return res.status(404).json({ message: "Meeting not found" });
    }

    if (meeting.recipient_id !== req.user.id) {
      return res.status(403).json({ message: "Only the recipient can reject this meeting" });
    }

    const updated = await updateMeetingStatus(req.params.id, "rejected");
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error rejecting meeting" });
  }
}

// PATCH /api/meetings/:id/cancel  — the requester cancels their own request
async function cancelMeeting(req, res) {
  try {
    const meeting = await findMeetingById(req.params.id);
    if (!meeting) {
      return res.status(404).json({ message: "Meeting not found" });
    }

    if (meeting.requester_id !== req.user.id) {
      return res.status(403).json({ message: "Only the requester can cancel this meeting" });
    }

    const updated = await updateMeetingStatus(req.params.id, "cancelled");
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error cancelling meeting" });
  }
}

module.exports = {
  scheduleMeeting,
  getMyMeetings,
  acceptMeeting,
  rejectMeeting,
  cancelMeeting,
};
