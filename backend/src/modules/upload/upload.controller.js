import { uploadToS3 } from "../../utils/s3.service.js";
import asyncHandler from "../../middlewares/asyncHandler.js";

const ALLOWED_UPLOAD_FOLDERS = new Set(["uploads", "campaigns", "posts", "avatars"]);

// Checks real file signatures (magic bytes) so spoofed MIME headers cannot bypass upload filtering.
const hasValidImageSignature = (buffer) => {
  if (!buffer || buffer.length < 12) return false;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return true;
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return true;
  }

  // GIF: "GIF87a" or "GIF89a"
  const gifHeader = buffer.subarray(0, 6).toString("ascii");
  if (gifHeader === "GIF87a" || gifHeader === "GIF89a") {
    return true;
  }

  // WEBP: "RIFF" at 0..3 and "WEBP" at 8..11
  const riffHeader = buffer.subarray(0, 4).toString("ascii");
  const webpHeader = buffer.subarray(8, 12).toString("ascii");
  if (riffHeader === "RIFF" && webpHeader === "WEBP") {
    return true;
  }

  return false;
};

export const uploadImage = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: "No image file provided" });
  }

  if (!hasValidImageSignature(req.file.buffer)) {
    return res.status(400).json({
      success: false,
      message: "Invalid image file content. Only real JPEG, PNG, WEBP, and GIF images are allowed.",
    });
  }

  const rawFolder = typeof req.body.folder === "string" ? req.body.folder.trim() : "uploads";
  const folder = rawFolder || "uploads";
  if (!ALLOWED_UPLOAD_FOLDERS.has(folder)) {
    return res.status(400).json({
      success: false,
      message: "Invalid upload folder",
    });
  }

  const imageUrl = await uploadToS3(
    req.file.buffer,
    req.file.originalname,
    req.file.mimetype,
    folder
  );

  return res.status(200).json({
    success: true,
    message: "Image uploaded successfully to AWS S3",
    url: imageUrl,
  });
});
