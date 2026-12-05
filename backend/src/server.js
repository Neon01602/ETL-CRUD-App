require("dotenv").config();

const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const helmet = require("helmet");
const pool = require("./config/db");
const authRoutes = require("./routes/auth");
const userRoutes = require("./routes/users");
const etlRoutes = require("./routes/etl");
const logger = require("./services/logger");

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error("JWT_SECRET must be configured and at least 32 characters long");
}

const app = express();
app.disable("x-powered-by");
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_ORIGIN || "http://localhost:5173",
  credentials: true
}));
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

app.get("/api/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ success: true, service: "etl-crud-api", database: "connected" });
  } catch {
    res.status(503).json({ success: false, service: "etl-crud-api", database: "unavailable" });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/etl", etlRoutes);

app.use((err, req, res, _next) => {
  logger.error("request_failed", {
    method: req.method,
    path: req.path,
    error: err.message,
    code: err.code
  });
  if (err.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({ success: false, message: "Image must be 5 MB or smaller" });
  }
  if (err.message?.startsWith("Only JPEG")) {
    return res.status(400).json({ success: false, message: err.message });
  }
  res.status(500).json({ success: false, message: "Internal server error" });
});

const port = Number(process.env.PORT || 3000);
app.listen(port, () => logger.info("server_started", { port, environment: process.env.NODE_ENV || "development" }));
