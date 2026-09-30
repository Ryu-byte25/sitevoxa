import multer from "multer";

const MAX_MESSAGE_FILE_SIZE = 25 * 1024 * 1024;

const allowedMimePrefixes = ["image/", "audio/", "video/"];
const allowedMimeTypes = new Set([
  "application/pdf",
  "text/plain",
  "text/csv",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/zip",
]);

function fileFilter(req, file, callback) {
  const type = String(file?.mimetype || "").toLowerCase();
  const allowed = allowedMimePrefixes.some((prefix) => type.startsWith(prefix)) || allowedMimeTypes.has(type);

  if (!allowed) {
    const error = new Error("This file type is not supported in messages.");
    error.statusCode = 400;
    return callback(error);
  }

  callback(null, true);
}

export const messageMediaUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_MESSAGE_FILE_SIZE, files: 1 },
  fileFilter,
});

export function handleMessageUploadError(error, req, res, next) {
  if (!error) return next();

  if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({
      success: false,
      message: "Message attachments must be 25 MB or smaller.",
    });
  }

  return res.status(error.statusCode || 400).json({
    success: false,
    message: error.message || "Unable to upload message attachment.",
  });
}
