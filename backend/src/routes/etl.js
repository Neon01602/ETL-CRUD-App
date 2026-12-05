const express = require("express");
const pool = require("../config/db");
const { etlAuthRequired } = require("../middleware/etlAuth");
const logger = require("../services/logger");

const router = express.Router();

// This endpoint exports only non-sensitive profile fields. Never include password_hash.
router.get("/users", etlAuthRequired, async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 100, 1), 500);
    const offset = Math.max(Number.parseInt(req.query.offset, 10) || 0, 0);
    const [rows] = await pool.execute(
      `SELECT id, name, email, phone, bio, profile_image_key, created_at, updated_at
       FROM users ORDER BY id ASC LIMIT ? OFFSET ?`,
      [limit, offset]
    );

    const [countRows] = await pool.execute("SELECT COUNT(*) AS total FROM users");
    const total = Number(countRows[0].total);
    logger.info("etl_users_extracted", { returned: rows.length, offset, limit });

    res.json({
      success: true,
      total,
      limit,
      offset,
      count: rows.length,
      has_more: offset + rows.length < total,
      data: rows
    });
  } catch (error) { next(error); }
});

module.exports = router;
