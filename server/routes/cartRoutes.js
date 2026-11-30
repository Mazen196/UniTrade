const router = require("express").Router();
const protect = require("../middleware/auth");
const { getCart, addToCart, removeFromCart, clearCart } = require("../controllers/cartController");

router.get("/", protect, getCart);
router.post("/", protect, addToCart);
router.delete("/:itemId", protect, removeFromCart);
router.delete("/", protect, clearCart);

module.exports = router;
