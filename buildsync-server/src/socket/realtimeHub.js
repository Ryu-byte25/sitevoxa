let ioInstance = null;

export function setRealtimeIO(io) {
  ioInstance = io;
}

export function getRealtimeIO() {
  return ioInstance;
}

export function emitToUser(userId, event, payload) {
  if (!ioInstance || !userId) return false;
  ioInstance.to(`user:${userId}`).emit(event, payload);
  return true;
}
