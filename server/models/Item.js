const mongoose = require("mongoose");

const itemSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "عنوان الإعلان مطلوب"],
      trim: true,
      minlength: [3, "عنوان الإعلان يجب أن يكون 3 أحرف على الأقل"],
    },
    description: {
      type: String,
      required: [true, "وصف الإعلان مطلوب"],
      trim: true,
      minlength: [10, "وصف الإعلان يجب أن يكون 10 أحرف على الأقل"],
    },
    price: {
      type: Number,
      required: [true, "السعر مطلوب"],
      min: [0, "السعر لا يمكن أن يكون سالبًا"],
    },
    category: {
      type: String,
      required: [true, "التصنيف مطلوب"],
      trim: true,
    },
    condition: {
      type: String,
      required: [true, "حالة المنتج مطلوبة"],
      trim: true,
    },
    imageUrl: {
      type: String,
      default: "",
      trim: true,
    },
    status: {
      type: String,
      enum: ["available", "sold", "reserved", "unavailable"],
      default: "available",
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "البائع مطلوب"],
    },
  },
  {
    timestamps: true,
  }
);

// Text index للبحث في العنوان والوصف
itemSchema.index({ title: "text", description: "text" });

module.exports = mongoose.model("Item", itemSchema);