const mongoose = require("mongoose");
const Cart = require("../models/Cart");
const Item = require("../models/Item");

const cartTotal = (items) => items.reduce((sum, item) => sum + item.price, 0);

// GET /api/cart   (protected)
exports.getCart = async (req, res) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id }).populate("items");
    if (!cart) return res.json({ items: [], total: 0 });

    res.json({ items: cart.items, total: cartTotal(cart.items) });
  } catch (err) {
    res.status(500).json({ message: "Server error", detail: err.message });
  }
};

// POST /api/cart   (protected)   body: { itemId }
exports.addToCart = async (req, res) => {
  try {
    const { itemId } = req.body;
    if (!mongoose.Types.ObjectId.isValid(itemId)) return res.status(400).json({ message: "Invalid item id" });

    const item = await Item.findById(itemId);
    if (!item) return res.status(404).json({ message: "Item not found" });
    if (item.status !== "available") return res.status(400).json({ message: "This item is no longer available" });
    if (item.seller.toString() === req.user._id.toString()) {
      return res.status(403).json({ message: "You can't add your own listing to the cart" });
    }

    const existingCart = await Cart.findOne({ user: req.user._id });
    const alreadyInCart = existingCart?.items.some((id) => id.toString() === itemId);
    if (alreadyInCart) return res.status(409).json({ message: "This item is already in your cart" });

    // $addToSet (instead of $push) is a safety net against two concurrent requests
    // both passing the duplicate check above at the same time.
    const cart = await Cart.findOneAndUpdate(
      { user: req.user._id },
      { $addToSet: { items: itemId } },
      { new: true, upsert: true }
    ).populate("items");

    res.status(201).json({ items: cart.items, total: cartTotal(cart.items) });
  } catch (err) {
    res.status(500).json({ message: "Server error", detail: err.message });
  }
};

// DELETE /api/cart/:itemId   (protected) - remove one item
exports.removeFromCart = async (req, res) => {
  try {
    const { itemId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(itemId)) return res.status(400).json({ message: "Invalid item id" });

    const cart = await Cart.findOneAndUpdate(
      { user: req.user._id },
      { $pull: { items: itemId } },
      { new: true }
    ).populate("items");

    if (!cart) return res.json({ items: [], total: 0 });

    res.json({ items: cart.items, total: cartTotal(cart.items) });
  } catch (err) {
    res.status(500).json({ message: "Server error", detail: err.message });
  }
};

// DELETE /api/cart   (protected) - clear the whole cart
exports.clearCart = async (req, res) => {
  try {
    await Cart.findOneAndUpdate({ user: req.user._id }, { $set: { items: [] } });
    res.json({ items: [], total: 0 });
  } catch (err) {
    res.status(500).json({ message: "Server error", detail: err.message });
  }
};