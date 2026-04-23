const express = require("express");
const Item = require("../models/Item");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// ─────────────────────────────────────────────────────────
// GET /api/items/search?name=xyz  — Search by name or type
// NOTE: Must be defined BEFORE /:id to avoid route collision
// ─────────────────────────────────────────────────────────
router.get("/search", async (req, res) => {
  try {
    const { name } = req.query;

    if (!name) {
      return res.status(400).json({ message: "Search query 'name' is required." });
    }

    const items = await Item.find({
      $or: [
        { itemName: { $regex: name, $options: "i" } },
        { type: { $regex: name, $options: "i" } },
        { location: { $regex: name, $options: "i" } },
      ],
    }).populate("postedBy", "name email");

    return res.status(200).json({ count: items.length, items });
  } catch (error) {
    console.error("❌ Search error:", error.message);
    return res.status(500).json({ message: "Server error. Please try again." });
  }
});

// ─────────────────────────────────────────────────────────
// POST /api/items — Add a new item (protected)
// ─────────────────────────────────────────────────────────
router.post("/", authMiddleware, async (req, res) => {
  try {
    const { itemName, description, type, location, date, contactInfo } = req.body;

    if (!itemName || !type || !location || !contactInfo) {
      return res.status(400).json({ message: "itemName, type, location, and contactInfo are required." });
    }

    if (!["Lost", "Found"].includes(type)) {
      return res.status(400).json({ message: "Type must be either 'Lost' or 'Found'." });
    }

    const item = new Item({
      itemName,
      description,
      type,
      location,
      date: date || Date.now(),
      contactInfo,
      postedBy: req.user.id,
    });

    await item.save();
    await item.populate("postedBy", "name email");

    console.log(`✅ New item added: ${itemName} [${type}] by user ${req.user.id}`);
    return res.status(201).json({ message: "Item reported successfully!", item });
  } catch (error) {
    console.error("❌ Add item error:", error.message);
    return res.status(500).json({ message: "Server error. Please try again." });
  }
});

// ─────────────────────────────────────────────────────────
// GET /api/items — View all items
// ─────────────────────────────────────────────────────────
router.get("/", async (req, res) => {
  try {
    const items = await Item.find().sort({ createdAt: -1 }).populate("postedBy", "name email");
    return res.status(200).json({ count: items.length, items });
  } catch (error) {
    console.error("❌ Get items error:", error.message);
    return res.status(500).json({ message: "Server error. Please try again." });
  }
});

// ─────────────────────────────────────────────────────────
// GET /api/items/:id — View item by ID
// ─────────────────────────────────────────────────────────
router.get("/:id", async (req, res) => {
  try {
    const item = await Item.findById(req.params.id).populate("postedBy", "name email");
    if (!item) {
      return res.status(404).json({ message: "Item not found." });
    }
    return res.status(200).json({ item });
  } catch (error) {
    console.error("❌ Get item by ID error:", error.message);
    if (error.kind === "ObjectId") {
      return res.status(400).json({ message: "Invalid item ID." });
    }
    return res.status(500).json({ message: "Server error. Please try again." });
  }
});

// ─────────────────────────────────────────────────────────
// PUT /api/items/:id — Update item (protected, owner only)
// ─────────────────────────────────────────────────────────
router.put("/:id", authMiddleware, async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ message: "Item not found." });
    }

    // Only the owner can update
    if (item.postedBy.toString() !== req.user.id) {
      return res.status(403).json({ message: "Unauthorized: You can only update your own items." });
    }

    const { itemName, description, type, location, date, contactInfo } = req.body;

    if (type && !["Lost", "Found"].includes(type)) {
      return res.status(400).json({ message: "Type must be 'Lost' or 'Found'." });
    }

    const updated = await Item.findByIdAndUpdate(
      req.params.id,
      { itemName, description, type, location, date, contactInfo },
      { new: true, runValidators: true }
    ).populate("postedBy", "name email");

    console.log(`✏️ Item updated: ${updated.itemName} [${updated.type}]`);
    return res.status(200).json({ message: "Item updated successfully!", item: updated });
  } catch (error) {
    console.error("❌ Update item error:", error.message);
    if (error.kind === "ObjectId") {
      return res.status(400).json({ message: "Invalid item ID." });
    }
    return res.status(500).json({ message: "Server error. Please try again." });
  }
});

// ─────────────────────────────────────────────────────────
// DELETE /api/items/:id — Delete item (protected, owner only)
// ─────────────────────────────────────────────────────────
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ message: "Item not found." });
    }

    // Only the owner can delete
    if (item.postedBy.toString() !== req.user.id) {
      return res.status(403).json({ message: "Unauthorized: You can only delete your own items." });
    }

    await Item.findByIdAndDelete(req.params.id);

    console.log(`🗑️ Item deleted: ${item.itemName}`);
    return res.status(200).json({ message: "Item deleted successfully!" });
  } catch (error) {
    console.error("❌ Delete item error:", error.message);
    if (error.kind === "ObjectId") {
      return res.status(400).json({ message: "Invalid item ID." });
    }
    return res.status(500).json({ message: "Server error. Please try again." });
  }
});

module.exports = router;
