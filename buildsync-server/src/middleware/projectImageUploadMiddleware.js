import multer from "multer";

const allowed = new Set(["image/jpeg","image/png","image/webp"]);
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 12 * 1024 * 1024 },
  fileFilter(req,file,cb){
    if (allowed.has(file.mimetype)) return cb(null,true);
    const error=new Error("Project image must be a JPG, PNG or WebP file.");
    error.statusCode=400; cb(error,false);
  },
});
export const uploadProjectImage = upload.single("image");
export function handleProjectImageUploadError(error,req,res,next){
  if(!error) return next();
  const message=error instanceof multer.MulterError && error.code==="LIMIT_FILE_SIZE"
    ?"Project image is too large. Maximum size is 12 MB."
    : error.message || "Unable to process project image.";
  return res.status(error.statusCode||400).json({success:false,message});
}
