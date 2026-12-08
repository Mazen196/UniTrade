const mongoose = require("mongoose");
const User = require("../models/User");
const Item = require("../models/Item");
const Review = require("../models/Review");
const { getSellerReviewStats } = require("../utils/reviewStats");
const { isTrustedSeller } = require("../utils/trustBadge");
const { publicReview } = require("./reviewController");

// GET /api/users/:id   (public) - profile with average rating and the 2 latest reviews
// Never returns email, phone or password.
exports.getUserProfile = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return res.status(404).json({ message: "User not found" });

    const user = await User.findById(id).select("name faculty bio avatar createdAt");
    if (!user) return res.status(404).json({ message: "User not found" });

    const [stats, itemsCount, latest, isTrusted] = await Promise.all([
      getSellerReviewStats(id),
      Item.countDocuments({ seller: id, status: "available" }),
      Review.find({ seller: id })
        .populate("author", "name avatar")
        .populate("item", "title")
        .sort({ createdAt: -1 })
        .limit(2),
      isTrustedSeller(id),
    ]);

    res.json({
      user: {
        id: user._id,
        name: user.name,
        faculty: user.faculty,
        bio: user.bio,
        avatar: user.avatar,
        createdAt: user.createdAt,
        averageRating: stats.average,
        reviewsCount: stats.count,
        itemsCount,
        isTrustedSeller: isTrusted,
        latestReviews: latest.map(publicReview),
      },
    });
  } catch (err) {
    res.status(500).json({ message: "Server error", detail: err.message });
  }
};

// GET /api/users/:id/items   (public) - the seller's available items
exports.getUserItems = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return res.status(404).json({ message: "User not found" });

    const items = await Item.find({ seller: id, status: "available" })
      .populate("seller", "name faculty")
      .sort({ createdAt: -1 });
    const stats = await getSellerReviewStats(id);

    res.json({
      items: items.map((item) => ({
        ...item.toObject(),
        averageRating: stats.average,
        reviewsCount: stats.count,
      })),
    });
  } catch (err) {
    res.status(500).json({ message: "Server error", detail: err.message });
  }
};