import { io, Socket } from 'socket.io-client';

// A single shared socket connection, reused across the app instead of
// creating a new connection every time a component mounts.
// VITE_SOCKET_URL should be your backend's base URL (no /api suffix),
// e.g. http://localhost:5000
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    socket = io(SOCKET_URL, { autoConnect: false });
  }
  return socket;
}