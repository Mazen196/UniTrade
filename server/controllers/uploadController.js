// POST /api/upload   (protected)
// multer has already saved the file to /uploads by the time this runs.
exports.uploadImage = (req, res) => {
  if (!req.file) return res.status(400).json({ message: "No image file provided" });

  res.status(201).json({ imageUrl: `/uploads/${req.file.filename}` });
};
