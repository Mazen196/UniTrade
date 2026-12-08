const router = require("express").Router();
const protect = require("../middleware/auth");
const {
  createRequest,
  getSentRequests,
  getReceivedRequests,
  answerRequest,
  completeRequest,
  getMyRequestForItem,
  getMyRequestsForItems,
  cancelRequest,
} = require("../controllers/requestController");

router.post("/", protect, createRequest);
router.get("/sent", protect, getSentRequests);
router.get("/received", protect, getReceivedRequests);
router.get("/mine", protect, getMyRequestsForItems);
router.get("/item/:itemId", protect, getMyRequestForItem);
router.put("/:id", protect, answerRequest);
router.put("/:id/complete", protect, completeRequest); // the "Done" button
router.delete("/:id", protect, cancelRequest);

module.exports = router;