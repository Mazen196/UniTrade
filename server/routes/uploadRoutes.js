const router = require("express").Router();
const protect = require("../middleware/auth");
const upload = require("../middleware/upload");
const { uploadImage } = require("../controllers/uploadController");

// Wrapped manually (instead of just "upload.single('image')") so that multer
// errors (wrong file type, file over 5MB) come back as a normal JSON response
// instead of crashing/hanging the request.
router.post(
  "/",
  protect,
  (req, res, next) => {
    upload.single("image")(req, res, (err) => {
      if (err) return res.status(400).json({ message: err.message || "Upload failed" });
      next();
    });
  },
  uploadImage
);

module.exports = router;
