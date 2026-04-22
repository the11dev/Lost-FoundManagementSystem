const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Student = require("../models/Student");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// ─────────────────────────────────────────────
// POST /api/register — Register a new student
// ─────────────────────────────────────────────
router.post("/register", async (req, res) => {
  try {
    const { name, email, password, course } = req.body;

    // Validate required fields
    if (!name || !email || !password || !course) {
      return res.status(400).json({ message: "All fields are required." });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const student = new Student({
      name,
      email,
      password: hashedPassword,
      course,
    });

    await student.save();
    console.log(`✅ New student registered: ${email}`);

    return res.status(201).json({ message: "Registration successful! Please log in." });
  } catch (error) {
    console.error("❌ Register error:", error.message);

    // Duplicate email (MongoDB error code 11000)
    if (error.code === 11000) {
      return res.status(409).json({ message: "Email already registered. Please log in." });
    }

    return res.status(500).json({ message: "Server error. Please try again." });
  }
});

// ─────────────────────────────────────────────
// POST /api/login — Login and return JWT
// ─────────────────────────────────────────────
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required." });
    }

    const student = await Student.findOne({ email });
    if (!student) {
      return res.status(401).json({ message: "Invalid credentials. Please check your email and password." });
    }

    const isMatch = await bcrypt.compare(password, student.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials. Please check your email and password." });
    }

    const token = jwt.sign(
      { id: student._id },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    console.log(`✅ Student logged in: ${email}`);

    return res.status(200).json({
      message: "Login successful!",
      token,
      student: {
        id: student._id,
        name: student.name,
        email: student.email,
        course: student.course,
      },
    });
  } catch (error) {
    console.error("❌ Login error:", error.message);
    return res.status(500).json({ message: "Server error. Please try again." });
  }
});

// ─────────────────────────────────────────────
// GET /api/dashboard — Protected: get student info
// ─────────────────────────────────────────────
router.get("/dashboard", authMiddleware, async (req, res) => {
  try {
    const student = await Student.findById(req.user.id).select("-password");

    if (!student) {
      return res.status(404).json({ message: "Student not found." });
    }

    console.log(`📋 Dashboard accessed by: ${student.email}`);
    return res.status(200).json({ student });
  } catch (error) {
    console.error("❌ Dashboard error:", error.message);
    return res.status(500).json({ message: "Server error. Please try again." });
  }
});

// ─────────────────────────────────────────────
// PUT /api/update-password — Protected: update password
// ─────────────────────────────────────────────
router.put("/update-password", authMiddleware, async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;

    if (!oldPassword || !newPassword) {
      return res.status(400).json({ message: "Old and new password are required." });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ message: "New password must be at least 6 characters." });
    }

    const student = await Student.findById(req.user.id);
    if (!student) {
      return res.status(404).json({ message: "Student not found." });
    }

    const isMatch = await bcrypt.compare(oldPassword, student.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Old password is incorrect." });
    }

    const salt = await bcrypt.genSalt(10);
    student.password = await bcrypt.hash(newPassword, salt);
    await student.save();

    console.log(`🔑 Password updated for: ${student.email}`);
    return res.status(200).json({ message: "Password updated successfully!" });
  } catch (error) {
    console.error("❌ Update password error:", error.message);
    return res.status(500).json({ message: "Server error. Please try again." });
  }
});

// ─────────────────────────────────────────────
// PUT /api/update-course — Protected: update course
// ─────────────────────────────────────────────
router.put("/update-course", authMiddleware, async (req, res) => {
  try {
    const { course } = req.body;

    if (!course) {
      return res.status(400).json({ message: "Course field is required." });
    }

    const student = await Student.findByIdAndUpdate(
      req.user.id,
      { course },
      { new: true, runValidators: true }
    ).select("-password");

    if (!student) {
      return res.status(404).json({ message: "Student not found." });
    }

    console.log(`📚 Course updated for: ${student.email} → ${course}`);
    return res.status(200).json({
      message: "Course updated successfully!",
      student,
    });
  } catch (error) {
    console.error("❌ Update course error:", error.message);
    return res.status(500).json({ message: "Server error. Please try again." });
  }
});

module.exports = router;
