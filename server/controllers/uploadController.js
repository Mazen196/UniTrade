const mongoose = require("mongoose");
const Image = require("../models/Image");
const cloudinary = require("../config/cloudinary");

// Sends the picture to Cloudinary and resolves with its result (including the public link)
function uploadToCloudinary(buffer) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "unitrade",
        resource_type: "image",
        // keep files small: max 1200px, automatic quality and format
        transformation: [{ width: 1200, height: 1200, crop: "limit" }, { quality: "auto", fetch_format: "auto" }],
      },
      (err, result) => (err ? reject(err) : resolve(result))
    );
    stream.end(buffer);
  });
}

// POST /api/upload   (protected)
// The picture lives on Cloudinary; the database only stores its link.
exports.uploadImage = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: "No image file provided" });

    if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
      return res.status(500).json({ message: "Image storage is not configured (missing CLOUDINARY_* values in server/.env)" });
    }

    const result = await uploadToCloudinary(req.file.buffer);
    res.status(201).json({ imageUrl: result.secure_url });
  } catch (err) {
    res.status(500).json({ message: "Could not upload image", detail: err.message });
  }
};

// GET /api/upload/:id   (public)
// Only for OLD pictures that were saved inside MongoDB before we moved to Cloudinary.
exports.getImage = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return res.status(404).json({ message: "Image not found" });

    const image = await Image.findById(id);
    if (!image) return res.status(404).json({ message: "Image not found" });

    res.set("Content-Type", image.contentType);
    res.set("Cache-Control", "public, max-age=31536000, immutable");
    res.send(image.data);
  } catch (err) {
    res.status(500).json({ message: "Could not load image", detail: err.message });
  }
};