const User = require("../models/User");

// @desc   Admin lists every user
// @route  GET /api/admin/users
// @access Admin
exports.getUsers = async (req, res) => {
  try {
    const users = await User.find().select("-password").sort({ createdAt: -1 });
    return res.status(200).json({ count: users.length, users });
  } catch (error) {
    return res.status(500).json({ message: "An error occurred", error: error.message });
  }
};

// @desc   Admin bans or unbans a user
// @route  PUT /api/admin/users/:id/ban
// @access Admin
exports.banUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-password");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    if (user.role === "admin") {
      return res.status(400).json({ message: "You cannot ban another admin" });
    }
    user.isBanned = !user.isBanned;
    await user.save();
    return res.status(200).json({
      message: user.isBanned ? "User banned" : "User unbanned",
      user,
    });
  } catch (error) {
    return res.status(500).json({ message: "An error occurred", error: error.message });
  }
};
