const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema(
  {
    item: { type: mongoose.Schema.Types.ObjectId, ref: "Item", required: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, default: "", trim: true, maxlength: 500 },
  },
  { timestamps: true }
);

// One review per user per item — this is what makes the double-review case a DB-level 409, not just an app check.
reviewSchema.index({ item: 1, author: 1 }, { unique: true });

module.exports = mongoose.model("Review", reviewSchema);
