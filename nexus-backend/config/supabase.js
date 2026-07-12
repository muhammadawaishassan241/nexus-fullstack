const { createClient } = require("@supabase/supabase-js");

// The service_role key bypasses Row Level Security, which is fine here
// because all access control happens in OUR Express backend (JWT + role
// checks in middleware/auth.js), not in Supabase directly.
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

// Simple check used at server startup to confirm the credentials work.
async function checkConnection() {
  const { error } = await supabase.from("users").select("id").limit(1);
  if (error) {
    console.error("❌ Supabase connection failed:", error.message);
    process.exit(1);
  }
  console.log("✅ Supabase connected");
}

module.exports = { supabase, checkConnection };
