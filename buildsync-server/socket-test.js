
import { io } from "socket.io-client";

const SOCKET_URL =
  process.env.BUILDSYNC_SOCKET_URL ||
  "http://localhost:5000";

const token =
  process.env.BUILDSYNC_TOKEN;

console.log("");
console.log("========================================");
console.log("      SiteVoxa Socket.IO Test");
console.log("========================================");
console.log(`Connecting to: ${SOCKET_URL}`);
console.log("");

if (!token) {
  console.error("❌ No SiteVoxa authentication token supplied.");
  console.error("");
  console.error("Set your token before running the test:");
  console.error("");
  console.error(
    "BUILDSYNC_TOKEN='YOUR_JWT_TOKEN' node socket-test.js"
  );
  console.error("");
  process.exit(1);
}

const socket = io(SOCKET_URL, {
  transports: ["websocket"],

  auth: {
    token,
  },

  reconnection: false,

  timeout: 10000,
});


/*
|--------------------------------------------------------------------------
| CONNECTED
|--------------------------------------------------------------------------
*/

socket.on("connect", () => {
  console.log("✓ Socket.IO connection successful.");
  console.log(`✓ Socket ID: ${socket.id}`);
  console.log("✓ Authentication accepted by SiteVoxa.");
  console.log("");
  console.log("Socket.IO backend authentication is working.");
  console.log("");
});


/*
|--------------------------------------------------------------------------
| CONNECTION ERROR
|--------------------------------------------------------------------------
*/

socket.on("connect_error", (error) => {
  console.error("");
  console.error("❌ Socket.IO connection failed.");
  console.error(`Error: ${error?.message || "Unknown error"}`);

  if (
    error?.data
  ) {
    console.error("Server data:", error.data);
  }

  console.error("");

  socket.disconnect();
});


/*
|--------------------------------------------------------------------------
| DISCONNECTED
|--------------------------------------------------------------------------
*/

socket.on("disconnect", (reason) => {
  console.log("");
  console.log(`Socket disconnected: ${reason}`);
  console.log("");
});


/*
|--------------------------------------------------------------------------
| UNEXPECTED SOCKET ERROR
|--------------------------------------------------------------------------
*/

socket.on("error", (error) => {
  console.error("");
  console.error("❌ Socket error:");

  if (
    error instanceof Error
  ) {
    console.error(error.message);
  } else {
    console.error(error);
  }

  console.error("");
});
