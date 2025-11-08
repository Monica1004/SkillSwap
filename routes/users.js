// routes/users.js
const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const auth = require("../utils/auth");

// ========================================
// REGISTER
// ========================================
router.post("/register", async (req, res) => {
  try {
    const { name, email, password, teach, learn, bio } = req.body;

    if (!name || !email || !password || !teach || !learn) {
      return res.status(400).json({ msg: "Please fill all required fields" });
    }

    let existingUser = await User.findOne({ email });
    if (existingUser)
      return res.status(400).json({ msg: "User already exists" });

    const salt = await bcrypt.genSalt(10);
    const hashed = await bcrypt.hash(password, salt);

    const user = new User({ name, email, password: hashed, teach, learn, bio });
    await user.save();

    const payload = { user: { id: user.id } };
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: "7d" });

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        teach: user.teach,
        learn: user.learn,
        bio: user.bio,
      },
    });
  } catch (err) {
    console.error("Register Error:", err.message);
    res.status(500).send("Server Error");
  }
});

// ========================================
// LOGIN
// ========================================
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ msg: "Invalid credentials" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ msg: "Invalid credentials" });

    const payload = { user: { id: user.id } };
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: "7d" });

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        teach: user.teach,
        learn: user.learn,
        bio: user.bio,
      },
    });
  } catch (err) {
    console.error("Login Error:", err.message);
    res.status(500).send("Server Error");
  }
});

// ========================================
// GET LOGGED-IN USER PROFILE
// ========================================
router.get("/me", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    if (!user) return res.status(404).json({ msg: "User not found" });
    res.json(user);
  } catch (err) {
    console.error("Get Profile Error:", err.message);
    res.status(500).send("Server Error");
  }
});

// ========================================
// UPDATE PROFILE
// ========================================
router.put("/update/:id", auth, async (req, res) => {
  try {
    const { name, teach, learn, bio } = req.body;
    const updated = await User.findByIdAndUpdate(
      req.params.id,
      { name, teach, learn, bio },
      { new: true }
    ).select("-password");

    if (!updated) return res.status(404).json({ msg: "User not found" });

    res.json(updated);
  } catch (err) {
    console.error("Update Profile Error:", err.message);
    res.status(500).send("Server Error");
  }
});

// ========================================
// FIND MATCHES (Complementary Skills)
// ========================================
router.get("/matches", auth, async (req, res) => {
  try {
    const me = await User.findById(req.user.id);
    if (!me) return res.status(400).json({ msg: "User not found" });

    const matches = await User.find({
      teach: me.learn,
      learn: me.teach,
      _id: { $ne: me._id },
    }).select("-password");

    res.json(matches);
  } catch (err) {
    console.error("Matches Error:", err.message);
    res.status(500).send("Server Error");
  }
});

// ========================================
// SEARCH USERS BY SKILL
// ========================================
router.get("/search", async (req, res) => {
  try {
    const q = req.query.q || "";
    const users = await User.find({
      $or: [
        { teach: new RegExp(q, "i") },
        { learn: new RegExp(q, "i") },
        { name: new RegExp(q, "i") },
      ],
    }).select("-password");

    res.json(users);
  } catch (err) {
    console.error("Search Error:", err.message);
    res.status(500).send("Server Error");
  }
});

module.exports = router;
