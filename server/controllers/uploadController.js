// POST /api/upload   (protected)
// Converts the uploaded buffer into a Base64 data URL so it is stored in MongoDB for all users.
exports.uploadImage = (req, res) => {
  if (!req.file) return res.status(400).json({ message: "No image file provided" });

  const base64 = req.file.buffer.toString("base64");
  const imageUrl = `data:${req.file.mimetype};base64,${base64}`;

  res.status(201).json({ imageUrl });
};