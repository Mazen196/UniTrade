const express = require("express");
const router = express.Router();

const { getUsers, banUser } = require("../controllers/adminController");
const { getReports, updateReport } = require("../controllers/reportController");
const protect = require("../middleware/auth");
const { adminOnly } = require("../middleware/auth");

// Every route below is admin only.
router.use(protect, adminOnly);

router.get("/users", getUsers);
router.put("/users/:id/ban", banUser);

router.get("/reports", getReports);
router.put("/reports/:id", updateReport);

module.exports = router;
