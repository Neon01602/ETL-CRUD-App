const crypto = require("crypto");

function etlAuthRequired(req, res, next) {
  const expected = process.env.ETL_API_TOKEN;
  if (!expected) {
    return res.status(503).json({
      success: false,
      message: "ETL authentication is not configured"
    });
  }

  const match = (req.get("authorization") || "").match(/^Bearer\s+(\S+)$/i);
  if (!match) {
    return res.status(401).json({ success: false, message: "Unauthorized" });
  }

  const receivedBuffer = Buffer.from(match[1]);
  const expectedBuffer = Buffer.from(expected);
  if (
    receivedBuffer.length !== expectedBuffer.length ||
    !crypto.timingSafeEqual(receivedBuffer, expectedBuffer)
  ) {
    return res.status(401).json({ success: false, message: "Unauthorized" });
  }

  next();
}

module.exports = { etlAuthRequired };
