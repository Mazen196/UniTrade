const mongoose = require("mongoose");

const CATEGORIES = ["Books", "Electronics", "Furniture", "Clothing", "Stationery", "Other"];
const CONDITIONS = ["New", "Like new", "Good"];

const itemSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, minlength: 3 },
    description: { type: String, default: "", trim: true },
    price: { type: Number, required: true, min: 0 },
    category: { type: String, enum: CATEGORIES, required: true },
    condition: { type: String, enum: CONDITIONS, required: true },
    images: { type: [String], default: [] }, // paths returned by POST /api/upload, e.g. "/uploads/xxxx.jpg"
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    isAvailable: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const Item = mongoose.model("Item", itemSchema);
Item.CATEGORIES = CATEGORIES;
Item.CONDITIONS = CONDITIONS;

module.exports = Item;
