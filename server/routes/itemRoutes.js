  const express = require("express");
  const router = express.Router();

  const {
  getItems,
  getMyItems,
  getItemById,
  createItem,
  updateItem,
  deleteItem,
  blockItem,
  getBlockedItems,
} = require("../controllers/itemController");

  const protect = require("../middleware/auth");
  const { adminOnly } = require("../middleware/auth");
  // /mine must come before /:id
  router.get("/", getItems);
  router.get("/mine", protect, getMyItems);
  router.get("/blocked", protect, adminOnly, getBlockedItems);
  router.get("/:id", getItemById);

  router.post("/", protect, createItem);
  router.put("/:id", protect, updateItem);
  router.delete("/:id", protect, deleteItem);
  router.put("/:id/block", protect, adminOnly, blockItem);

  module.exports = router;