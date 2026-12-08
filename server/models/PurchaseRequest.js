const mongoose = require("mongoose");

const requestSchema = new mongoose.Schema(
  {
    item: { type: mongoose.Schema.Types.ObjectId, ref: "Item", required: true },
    buyer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    // The price the buyer is offering for the item (can be below, equal to, or above the listed price).
    offerPrice: {
      type: Number,
      required: [true, "Offer price is required"],
      min: [0, "Offer price cannot be negative"],
    },
    message: { type: String, default: "", trim: true, maxlength: 300 },
    status: { type: String, enum: ["pending", "accepted", "rejected"], default: "pending" },
  },
  { timestamps: true }
);

requestSchema.index({ item: 1, buyer: 1, status: 1 });

module.exports = mongoose.model("PurchaseRequest", requestSchema);
