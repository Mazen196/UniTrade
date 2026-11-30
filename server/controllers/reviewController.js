const mongoose = require("mongoose");
const Review = require("../models/Review");
const Item = require("../models/Item");
const { getItemReviewStats } = require("../utils/reviewStats");

const publicReview = (r) => ({
  id: r._id,
  item: r.item,
  author: { id: r.author._id, name: r.author.name },
  rating: r.rating,
  comment: r.comment,
  createdAt: r.createdAt,
});

// GET /api/items/:id/reviews
exports.getItemReviews = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ message: "Invalid item id" });

    const reviews = await Review.find({ item: id }).populate("author", "name").sort({ createdAt: -1 });
    const { average, count } = await getItemReviewStats(id);

    res.json({ reviews: reviews.map(publicReview), average, count });
  } catch (err) {
    res.status(500).json({ message: "Server error", detail: err.message });
  }
};

// POST /api/items/:id/reviews   (protected)
exports.createReview = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ message: "Invalid item id" });

    const rating = Number(req.body.rating);
    const comment = req.body.comment || "";
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ message: "Rating must be an integer between 1 and 5" });
    }
    if (comment.length > 500) return res.status(400).json({ message: "Comment must be 500 characters or fewer" });

    const item = await Item.findById(id);
    if (!item) return res.status(404).json({ message: "Item not found" });

    // NOTE: assumes Item has an "owner" field (ObjectId ref to User). Rename below if yours is called something else (e.g. "seller").
    if (item.owner.toString() === req.user._id.toString()) {
      return res.status(403).json({ message: "You can't review your own listing" });
    }

    const review = await Review.create({ item: id, author: req.user._id, rating, comment });
    const populated = await review.populate("author", "name");

    res.status(201).json({ review: publicReview(populated) });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: "You already reviewed this item" });
    res.status(500).json({ message: "Server error", detail: err.message });
  }
};

// DELETE /api/reviews/:id   (protected, author only)
exports.deleteReview = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ message: "Invalid review id" });

    const review = await Review.findById(id);
    if (!review) return res.status(404).json({ message: "Review not found" });

    if (review.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "You can only delete your own review" });
    }

    await review.deleteOne();
    res.json({ message: "Review deleted" });
  } catch (err) {
    res.status(500).json({ message: "Server error", detail: err.message });
  }
};
