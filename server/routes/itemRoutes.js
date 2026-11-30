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

// عدّلي المسار واسم الـ middleware حسب ملف الـ auth في مشروعكم
const protect = require("../middleware/auth");
// ترتيب مهم: /mine لازم يتعرّف قبل /:id
router.get("/", getItems);
router.get("/mine", protect, getMyItems);
router.get("/:id", getItemById);

router.post("/", protect, createItem);
router.put("/:id", protect, updateItem);
router.delete("/:id", protect, deleteItem);

module.exports = router;