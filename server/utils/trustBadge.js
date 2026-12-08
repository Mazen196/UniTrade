const Item = require("../models/Item");
const { getSellerReviewStats } = require("./reviewStats");

// A seller earns the "Trusted Seller" badge once BOTH are true:
//   - they have sold at least TRUSTED_MIN_SALES items (Item.status === "sold")
//   - their average seller rating is at least TRUSTED_MIN_RATING
const TRUSTED_MIN_SALES = 3;
const TRUSTED_MIN_RATING = 4.5;

async function isTrustedSeller(sellerId) {
  if (!sellerId) return false;

  const [soldCount, stats] = await Promise.all([
    Item.countDocuments({ seller: sellerId, status: "sold" }),
    getSellerReviewStats(sellerId),
  ]);

  return soldCount >= TRUSTED_MIN_SALES && (stats.average || 0) >= TRUSTED_MIN_RATING;
}

module.exports = { isTrustedSeller, TRUSTED_MIN_SALES, TRUSTED_MIN_RATING };
