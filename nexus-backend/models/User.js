const { supabase } = require("../config/supabase");

// These functions replace the Mongoose User model. Each one wraps a
// Supabase (Postgres) query and returns plain JS objects, so the rest
// of the app (controllers) barely needs to change.

async function findUserByEmail(email) {
  const { data, error } = await supabase
    .from("users")
    .select("*")
    .eq("email", email)
    .maybeSingle(); // returns null instead of throwing if no row found

  if (error) throw new Error(error.message);
  return data;
}

async function findUserById(id) {
  const { data, error } = await supabase
    .from("users")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data;
}

async function createUser({ name, email, password, role }) {
  const { data, error } = await supabase
    .from("users")
    .insert([{ name, email, password, role }])
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

async function updateUser(id, updates) {
  const { data, error } = await supabase
    .from("users")
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

// Returns every user except the one calling it — used to populate
// "who do you want to schedule a meeting with" dropdowns.
async function findAllUsersExcept(excludeId) {
  const { data, error } = await supabase
    .from("users")
    .select("id, name, email, role, bio, created_at")
    .neq("id", excludeId)
    .order("name", { ascending: true });

  if (error) throw new Error(error.message);
  return data;
}

module.exports = { findUserByEmail, findUserById, createUser, updateUser, findAllUsersExcept };