const mongoose = require("mongoose");
const Review = require("../models/Review");

// Returns { average, count } for one seller's reviews.
// average is rounded to 1 decimal place; both are 0 when the seller has no reviews yet.
async function getSellerReviewStats(sellerId) {
  if (!sellerId || !mongoose.Types.ObjectId.isValid(sellerId)) return { average: 0, count: 0 };

  const result = await Review.aggregate([
    { $match: { seller: new mongoose.Types.ObjectId(sellerId) } },
    { $group: { _id: "$seller", average: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);

  if (result.length === 0) return { average: 0, count: 0 };

  return {
    average: Math.round(result[0].average * 10) / 10,
    count: result[0].count,
  };
}

module.exports = { getSellerReviewStats };