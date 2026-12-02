  const express = require("express");
  const router = express.Router();

  const {
    getItems,
    getMyItems,
    getItemById,
    createItem,
    updateItem,
    deleteItem,
  } = require("../controllers/itemController");

  const protect = require("../middleware/auth");
  // /mine must come before /:id
  router.get("/", getItems);
  router.get("/mine", protect, getMyItems);
  router.get("/:id", getItemById);

  router.post("/", protect, createItem);
  router.put("/:id", protect, updateItem);
  router.delete("/:id", protect, deleteItem);

  module.exports = router;