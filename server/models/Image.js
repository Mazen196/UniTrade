const mongoose = require("mongoose");

// The picture itself is stored inside MongoDB, so every teammate (and the deployed site)
// sees the same images, not only the person whose computer received the upload.
const imageSchema = new mongoose.Schema(
  {
    data: { type: Buffer, required: true },
    contentType: { type: String, required: true },
    size: { type: Number, required: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Image", imageSchema);