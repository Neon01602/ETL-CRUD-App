const express = require("express");
const multer = require("multer");
const { PutObjectCommand, DeleteObjectCommand, GetObjectCommand } = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");
const pool = require("../config/db");
const { s3 } = require("../config/s3");
const { authRequired } = require("../middleware/auth");
const logger = require("../services/logger");

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    const allowed = ["image/jpeg", "image/png", "image/webp"];
    callback(allowed.includes(file.mimetype) ? null : new Error("Only JPEG, PNG, or WEBP images are allowed"), allowed.includes(file.mimetype));
  }
});

async function getProfile(userId) {
  const [rows] = await pool.execute(
    "SELECT id, name, email, phone, bio, profile_image_key, created_at, updated_at FROM users WHERE id = ?",
    [userId]
  );
  const user = rows[0];
  if (!user) return null;

  let profileImageUrl = null;
  if (user.profile_image_key && process.env.S3_BUCKET) {
    profileImageUrl = await getSignedUrl(
      s3,
      new GetObjectCommand({ Bucket: process.env.S3_BUCKET, Key: user.profile_image_key }),
      { expiresIn: 900 }
    );
  }
  return { ...user, profile_image_url: profileImageUrl };
}

router.get("/me", authRequired, async (req, res, next) => {
  try {
    const user = await getProfile(req.user.id);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    res.json({ success: true, user });
  } catch (error) { next(error); }
});

router.put("/me", authRequired, async (req, res, next) => {
  try {
    const name = String(req.body.name || "").trim();
    const phone = req.body.phone ? String(req.body.phone).trim() : null;
    const bio = req.body.bio ? String(req.body.bio).trim() : null;
    if (name.length < 2 || name.length > 80) {
      return res.status(400).json({ success: false, message: "Name must be 2–80 characters" });
    }
    if (phone && phone.length > 25) return res.status(400).json({ success: false, message: "Phone is too long" });
    if (bio && bio.length > 500) return res.status(400).json({ success: false, message: "Bio is too long" });

    await pool.execute(
      "UPDATE users SET name = ?, phone = ?, bio = ? WHERE id = ?",
      [name, phone, bio, req.user.id]
    );
    logger.info("profile_updated", { userId: req.user.id });
    res.json({ success: true, user: await getProfile(req.user.id) });
  } catch (error) { next(error); }
});

router.post("/me/avatar", authRequired, upload.single("avatar"), async (req, res, next) => {
  try {
    if (!process.env.S3_BUCKET) {
      return res.status(503).json({ success: false, message: "S3 uploads are not configured" });
    }
    if (!req.file) return res.status(400).json({ success: false, message: "Choose an image first" });

    const extension = ({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" })[req.file.mimetype];
    const key = `profile-images/${req.user.id}/${Date.now()}-${require("crypto").randomUUID()}.${extension}`;
    const [rows] = await pool.execute("SELECT profile_image_key FROM users WHERE id = ?", [req.user.id]);
    await s3.send(new PutObjectCommand({
      Bucket: process.env.S3_BUCKET,
      Key: key,
      Body: req.file.buffer,
      ContentType: req.file.mimetype,
      ServerSideEncryption: "AES256"
    }));
    await pool.execute("UPDATE users SET profile_image_key = ? WHERE id = ?", [key, req.user.id]);

    if (rows[0]?.profile_image_key) {
      await s3.send(new DeleteObjectCommand({ Bucket: process.env.S3_BUCKET, Key: rows[0].profile_image_key }));
    }
    logger.info("profile_image_uploaded", { userId: req.user.id });
    res.json({ success: true, user: await getProfile(req.user.id) });
  } catch (error) { next(error); }
});

router.delete("/me", authRequired, async (req, res, next) => {
  try {
    const [rows] = await pool.execute("SELECT profile_image_key FROM users WHERE id = ?", [req.user.id]);
    await pool.execute("DELETE FROM users WHERE id = ?", [req.user.id]);
    if (rows[0]?.profile_image_key && process.env.S3_BUCKET) {
      await s3.send(new DeleteObjectCommand({ Bucket: process.env.S3_BUCKET, Key: rows[0].profile_image_key }));
    }
    res.clearCookie("session", { httpOnly: true, secure: process.env.COOKIE_SECURE === "true", sameSite: "lax", path: "/" });
    logger.info("user_deleted", { userId: req.user.id });
    res.json({ success: true });
  } catch (error) { next(error); }
});

module.exports = router;
