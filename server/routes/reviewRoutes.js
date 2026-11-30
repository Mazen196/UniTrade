const router = require("express").Router();
const protect = require("../middleware/auth");
const { getItemReviews, createReview, deleteReview } = require("../controllers/reviewController");

router.get("/items/:id/reviews", getItemReviews);
router.post("/items/:id/reviews", protect, createReview);
router.delete("/reviews/:id", protect, deleteReview);

module.exports = router;
