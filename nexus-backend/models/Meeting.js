const { supabase } = require("../config/supabase");

// Returns all meetings involving a user (either as requester or recipient),
// most recent first. Used for a "my meetings" dashboard list.
async function findMeetingsForUser(userId) {
  const { data, error } = await supabase
    .from("meetings")
    .select("*")
    .or(`requester_id.eq.${userId},recipient_id.eq.${userId}`)
    .order("start_time", { ascending: true });

  if (error) throw new Error(error.message);
  return data;
}

// Checks if a given person already has an accepted or pending meeting
// that overlaps the requested time range. This is the "double booking"
// prevention required by the task brief.
async function hasConflict(personId, startTime, endTime) {
  const { data, error } = await supabase
    .from("meetings")
    .select("id")
    .or(`requester_id.eq.${personId},recipient_id.eq.${personId}`)
    .in("status", ["pending", "accepted"])
    // Two time ranges overlap if: existing.start < new.end AND existing.end > new.start
    .lt("start_time", endTime)
    .gt("end_time", startTime);

  if (error) throw new Error(error.message);
  return data.length > 0;
}

async function createMeeting({ requesterId, recipientId, title, description, startTime, endTime }) {
  const { data, error } = await supabase
    .from("meetings")
    .insert([{
      requester_id: requesterId,
      recipient_id: recipientId,
      title,
      description,
      start_time: startTime,
      end_time: endTime,
    }])
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

async function findMeetingById(id) {
  const { data, error } = await supabase
    .from("meetings")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data;
}

async function updateMeetingStatus(id, status) {
  const { data, error } = await supabase
    .from("meetings")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

module.exports = {
  findMeetingsForUser,
  hasConflict,
  createMeeting,
  findMeetingById,
  updateMeetingStatus,
};
