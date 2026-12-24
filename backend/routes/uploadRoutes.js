import path from "path";
import express from "express";
import multer from "multer";
import crypto from "crypto";
import { protect } from "../middleware/authMiddleware.js";
import { requireAdminOrOrgMember } from "../middleware/orgMiddleware.js";

const router = express.Router();

const storage = multer.diskStorage({
  destination(req, file, cb) {
    cb(null, "uploads/");
  },
  filename(req, file, cb) {
    const safeExt = path.extname(file.originalname).toLowerCase();
    cb(null, `${file.fieldname}-${Date.now()}-${crypto.randomBytes(4).toString("hex")}${safeExt}`);
  },
});

function fileFilter(req, file, cb) {
  const filetypes = /jpe?g|png|webp/;
  const mimetypes = /image\/jpe?g|image\/png|image\/webp/;

  const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = mimetypes.test(file.mimetype);

  if (extname && mimetype) {
    cb(null, true);
  } else {
    cb(new Error("Only JPG, PNG and WebP images are allowed"), false);
  }
}

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});
const uploadSingleImage = upload.single("image");

// @desc    Upload an image (platform admin or active org member)
// @route   POST /api/upload
router.post("/", protect, requireAdminOrOrgMember, (req, res) => {
  uploadSingleImage(req, res, function (err) {
    if (err) {
      return res.status(400).send({ message: err.message });
    }
    if (!req.file) {
      return res.status(400).send({ message: "No image file provided" });
    }

    res.status(200).send({
      message: "Image uploaded successfully",
      image: `/${req.file.path.replace(/\\/g, "/")}`,
    });
  });
});

export default router;
