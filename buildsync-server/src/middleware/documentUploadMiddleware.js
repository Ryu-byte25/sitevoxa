import multer from "multer";

/*
|--------------------------------------------------------------------------
| MEMORY STORAGE
|--------------------------------------------------------------------------
|
| Files are kept in memory temporarily and then uploaded directly to
| Cloudinary.
|
| SiteVoxa does NOT permanently store uploaded files on the server.
|
|--------------------------------------------------------------------------
*/

const storage = multer.memoryStorage();


/*
|--------------------------------------------------------------------------
| ALLOWED MIME TYPES
|--------------------------------------------------------------------------
*/

const allowedMimeTypes = new Set([
  // PDF
  "application/pdf",

  // Word
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",

  // Excel
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",

  // PowerPoint
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",

  // Text / data
  "text/csv",
  "text/plain",

  // Images
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",

  // ZIP
  "application/zip",
  "application/x-zip-compressed",
]);


/*
|--------------------------------------------------------------------------
| FILE FILTER
|--------------------------------------------------------------------------
*/

function fileFilter(req, file, callback) {
  if (allowedMimeTypes.has(file.mimetype)) {
    return callback(null, true);
  }

  const error = new Error(
    `Unsupported file type: ${file.mimetype}`
  );

  error.statusCode = 400;

  return callback(error, false);
}


/*
|--------------------------------------------------------------------------
| MULTER UPLOAD
|--------------------------------------------------------------------------
|
| Maximum file size:
| 100 MB
|
|--------------------------------------------------------------------------
*/

const upload = multer({
  storage,

  fileFilter,

  limits: {
    fileSize: 100 * 1024 * 1024,
  },
});


/*
|--------------------------------------------------------------------------
| UPLOAD DOCUMENT FILE
|--------------------------------------------------------------------------
|
| The frontend must send the file using:
|
| file
|
|--------------------------------------------------------------------------
*/

export const uploadDocumentFile =
  upload.single("file");


/*
|--------------------------------------------------------------------------
| MULTER ERROR HANDLER
|--------------------------------------------------------------------------
*/

export function handleDocumentUploadError(
  error,
  req,
  res,
  next
) {
  if (!error) {
    return next();
  }

  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        success: false,
        message:
          "File is too large. Maximum file size is 100 MB.",
      });
    }

    return res.status(400).json({
      success: false,
      message:
        error.message ||
        "Unable to process uploaded file.",
    });
  }

  return res.status(
    error.statusCode || 400
  ).json({
    success: false,
    message:
      error.message ||
      "Unable to process uploaded file.",
  });
}