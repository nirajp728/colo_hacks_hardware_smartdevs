// src/socket.js
import { io } from "socket.io-client";

// This points to your Node.js backend URL
const URL = import.meta.env.VITE_API_URL;

const socket = io(URL, {
  autoConnect: true,
});

export default socket;