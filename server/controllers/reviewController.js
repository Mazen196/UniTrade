const mongoose = require("mongoose");
const Review = require("../models/Review");
const Item = require("../models/Item");
const { getSellerReviewStats } = require("../utils/reviewStats");

const publicReview = (r) => ({
  id: r._id,
  seller: r.seller,
  item: r.item && r.item._id ? { id: r.item._id, title: r.item.title } : null,
  author: r.author
    ? { id: r.author._id, name: r.author.name, avatar: r.author.avatar || "" }
    : { id: null, name: "Deleted user", avatar: "" },
  rating: r.rating,
  comment: r.comment,
  createdAt: r.createdAt,
});
exports.publicReview = publicReview;

// GET /api/users/:id/reviews   (public) - all reviews the seller received
exports.getSellerReviews = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return res.status(404).json({ message: "Seller not found" });

    const reviews = await Review.find({ seller: id })
      .populate("author", "name avatar")
      .populate("item", "title")
      .sort({ createdAt: -1 });
    const { average, count } = await getSellerReviewStats(id);

    res.json({ reviews: reviews.map(publicReview), average, count });
  } catch (err) {
    res.status(500).json({ message: "Server error", detail: err.message });
  }
};

// POST /api/items/:id/reviews   (protected)   body: { rating, comment }
// Only the person who BOUGHT the item can review it, and only once.
exports.createItemReview = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return res.status(404).json({ message: "Item not found" });

    const rating = Number(req.body.rating);
    const comment = req.body.comment || "";
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ message: "Rating must be an integer between 1 and 5" });
    }
    if (comment.length > 500) return res.status(400).json({ message: "Comment must be 500 characters or fewer" });

    const item = await Item.findById(id);
    if (!item) return res.status(404).json({ message: "Item not found" });

    if (item.status !== "sold" || !item.buyer) {
      return res.status(400).json({ message: "You can review only after the purchase is completed" });
    }
    if (item.buyer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Only the buyer of this item can review it" });
    }

    const review = await Review.create({
      item: id,
      seller: item.seller,
      author: req.user._id,
      rating,
      comment,
    });
    const populated = await review.populate([
      { path: "author", select: "name avatar" },
      { path: "item", select: "title" },
    ]);

    res.status(201).json({ review: publicReview(populated) });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: "This purchase was already reviewed" });
    res.status(500).json({ message: "Server error", detail: err.message });
  }
};

// DELETE /api/reviews/:id   (protected: the author, or an admin)
exports.deleteReview = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return res.status(404).json({ message: "Review not found" });

    const review = await Review.findById(id);
    if (!review) return res.status(404).json({ message: "Review not found" });

    const isAuthor = review.author.toString() === req.user._id.toString();
    const isAdmin = req.user.role === "admin";
    if (!isAuthor && !isAdmin) {
      return res.status(403).json({ message: "You can only delete your own review" });
    }

    await review.deleteOne();
    res.json({ message: "Review deleted" });
  } catch (err) {
    res.status(500).json({ message: "Server error", detail: err.message });
  }
};