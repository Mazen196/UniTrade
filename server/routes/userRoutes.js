const router = require("express").Router();
const { getUserProfile, getUserItems } = require("../controllers/userController");
const { getSellerReviews } = require("../controllers/reviewController");

router.get("/:id", getUserProfile);
router.get("/:id/items", getUserItems);
router.get("/:id/reviews", getSellerReviews);

module.exports = router;