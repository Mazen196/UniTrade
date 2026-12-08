const mongoose = require("mongoose");

const reportSchema = new mongoose.Schema(
  {
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: [true, "Reporter is required"] },
    item: { type: mongoose.Schema.Types.ObjectId, ref: "Item", required: [true, "Item is required"] },
    reason: { type: String, required: [true, "Reason is required"], trim: true, minlength: [3, "Reason must be at least 3 characters"] },
    status: { type: String, enum: ["pending", "resolved", "dismissed"], default: "pending" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Report", reportSchema);
