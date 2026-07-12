// This file does NOT handle any video/audio itself. It only helps two
// browsers in the same "room" exchange the connection info they need
// (offers, answers, ICE candidates) to set up a direct peer-to-peer
// WebRTC connection. Once connected, video/audio flows browser-to-browser,
// not through this server.

function registerSignalingHandlers(io) {
  io.on("connection", (socket) => {
    console.log(`🔌 Socket connected: ${socket.id}`);

    // A user wants to join a call room (roomId is typically the meeting id,
    // or any shared string both users agree on).
    socket.on("join-room", ({ roomId, name }) => {
      socket.join(roomId);
      socket.data.roomId = roomId;
      socket.data.name = name;

      // Tell everyone ELSE already in the room that a new person joined,
      // so they know to initiate a WebRTC offer to this new socket.
      socket.to(roomId).emit("user-joined", { socketId: socket.id, name });
    });

    // Relay an SDP offer from one peer to a specific other peer in the room.
    socket.on("offer", ({ to, offer }) => {
      io.to(to).emit("offer", { from: socket.id, offer, name: socket.data.name });
    });

    // Relay an SDP answer back to whoever sent the original offer.
    socket.on("answer", ({ to, answer }) => {
      io.to(to).emit("answer", { from: socket.id, answer });
    });

    // Relay ICE candidates (network path info) between the two peers.
    socket.on("ice-candidate", ({ to, candidate }) => {
      io.to(to).emit("ice-candidate", { from: socket.id, candidate });
    });

    // A user explicitly leaves the call (clicked "End Call").
    socket.on("leave-room", ({ roomId }) => {
      socket.to(roomId).emit("user-left", { socketId: socket.id });
      socket.leave(roomId);
    });

    // Browser closed / connection dropped — tell the room this person is gone.
    socket.on("disconnect", () => {
      const roomId = socket.data.roomId;
      if (roomId) {
        socket.to(roomId).emit("user-left", { socketId: socket.id });
      }
      console.log(`🔌 Socket disconnected: ${socket.id}`);
    });
  });
}

module.exports = registerSignalingHandlers;