const mongoose = require("mongoose");
const Review = require("../models/Review");

// Returns { average, count } for one item's reviews.
// average is rounded to 1 decimal place; both are 0 when the item has no reviews yet.
async function getItemReviewStats(itemId) {
  const result = await Review.aggregate([
    { $match: { item: new mongoose.Types.ObjectId(itemId) } },
    { $group: { _id: "$item", average: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);

  if (result.length === 0) return { average: 0, count: 0 };

  return {
    average: Math.round(result[0].average * 10) / 10,
    count: result[0].count,
  };
}

module.exports = { getItemReviewStats };
