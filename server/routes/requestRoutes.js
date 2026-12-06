const router = require("express").Router();
const protect = require("../middleware/auth");
const { createRequest, getSentRequests, getReceivedRequests, answerRequest } = require("../controllers/requestController");

router.post("/", protect, createRequest);
router.get("/sent", protect, getSentRequests);
router.get("/received", protect, getReceivedRequests);
router.put("/:id", protect, answerRequest);

module.exports = router;