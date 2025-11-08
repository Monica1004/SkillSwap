// routes/requests.js
const express = require("express");
const router = express.Router();
const Request = require("../models/Request");
const auth = require("../utils/auth");

// CREATE A NEW SWAP REQUEST
router.post("/", auth, async (req, res) => {
  try {
    const { toUser, offerSkill, learnSkill, message } = req.body;

    if (!toUser || !offerSkill || !learnSkill) {
      return res.status(400).json({ msg: "Missing required fields" });
    }

    const newRequest = new Request({
      fromUser: req.user.id,
      toUser,
      offerSkill,
      learnSkill,
      message,
    });

    await newRequest.save();
    res.json({ msg: "Swap request sent successfully", request: newRequest });
  } catch (err) {
    console.error("Request Save Error:", err);
    res.status(500).json({ msg: "Server error" });
  }
});

// GET all requests for logged-in user
router.get("/", auth, async (req, res) => {
  try {
    const requests = await Request.find({
      $or: [{ fromUser: req.user.id }, { toUser: req.user.id }],
    })
      .populate("fromUser", "name email teach learn")
      .populate("toUser", "name email teach learn")
      .sort({ createdAt: -1 });

    res.json(requests);
  } catch (err) {
    console.error("Request Fetch Error:", err);
    res.status(500).json({ msg: "Server error" });
  }
});

module.exports = router;
