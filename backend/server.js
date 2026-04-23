require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const studentRoutes = require("./routes/studentRoutes");
const itemRoutes = require("./routes/itemRoutes");

const app = express();
const PORT = process.env.PORT || 5000;

// ─── Middleware ───────────────────────────────
app.use(cors({
  origin: process.env.FRONTEND_URL || "*",
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ─── Routes ───────────────────────────────────
app.use("/api", studentRoutes);
app.use("/api/items", itemRoutes);

// ─── Root health check ────────────────────────
app.get("/", (req, res) => {
  res.json({
    message: "Lost & Found API is running 🚀",
    status: "OK",
    endpoints: [
      "POST /api/register",
      "POST /api/login",
      "GET  /api/dashboard (protected)",
      "POST /api/items (protected)",
      "GET  /api/items",
      "GET  /api/items/search?name=xyz",
      "GET  /api/items/:id",
      "PUT  /api/items/:id (protected)",
      "DELETE /api/items/:id (protected)",
    ],
  });
});

// ─── 404 handler ─────────────────────────────
app.use((req, res) => {
  res.status(404).json({ message: "Route not found." });
});

// ─── Global error handler ─────────────────────
app.use((err, req, res, next) => {
  console.error("❌ Unhandled error:", err.stack);
  res.status(500).json({ message: "An unexpected server error occurred." });
});

// ─── Connect to MongoDB & start server ───────
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("✅ MongoDB connected successfully");
    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("❌ MongoDB connection failed:", err.message);
    process.exit(1);
  });
