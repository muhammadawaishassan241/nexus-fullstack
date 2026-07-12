require("dotenv").config();
const express = require("express");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");
const { checkConnection } = require("./config/supabase");
const authRoutes = require("./routes/authRoutes");
const meetingRoutes = require("./routes/meetingRoutes");
const userRoutes = require("./routes/userRoutes");
const registerSignalingHandlers = require("./sockets/signaling");

const app = express();

// Confirm Supabase credentials work before accepting requests
checkConnection();

// --- Middleware ---
app.use(cors({ origin: process.env.CLIENT_URL || "*" }));
app.use(express.json());

// --- Routes ---
app.get("/", (req, res) => {
  res.json({ message: "Nexus API is running" });
});

app.use("/api/auth", authRoutes);
app.use("/api/meetings", meetingRoutes);
app.use("/api/users", userRoutes);
// As you build more milestones, add more routers here, e.g.:
// app.use("/api/documents", documentRoutes);
// app.use("/api/transactions", transactionRoutes);

// --- 404 handler ---
app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

// --- Global error handler ---
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: "Something went wrong on the server" });
});

// Wrap the Express app in a plain HTTP server, so Socket.IO can attach
// to the SAME server/port instead of needing a separate one.
const httpServer = http.createServer(app);

const io = new Server(httpServer, {
  cors: { origin: process.env.CLIENT_URL || "*" },
});

registerSignalingHandlers(io);

const PORT = process.env.PORT || 5000;
httpServer.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`🎥 Socket.IO signaling server ready`);
});