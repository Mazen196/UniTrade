const router = require("express").Router();
const protect = require("../middleware/auth");
const { createItemReview, deleteReview } = require("../controllers/reviewController");

// Only the buyer of a sold item can review it
router.post("/items/:id/reviews", protect, createItemReview);
router.delete("/reviews/:id", protect, deleteReview);

module.exports = router;