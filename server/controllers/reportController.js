const Report = require("../models/Report");
const Item = require("../models/Item");

// @desc   A logged in user reports an item
// @route  POST /api/reports
// @access Logged in
exports.createReport = async (req, res) => {
  try {
    const { itemId, reason } = req.body;
    if (!itemId) return res.status(400).json({ message: "Item id is required" });
    if (!reason || reason.trim().length < 3) {
      return res.status(400).json({ message: "Please write a reason (at least 3 characters)" });
    }
    const item = await Item.findById(itemId);
    if (!item) return res.status(404).json({ message: "Item not found" });
    if (item.seller.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: "You cannot report your own item" });
    }
    const already = await Report.findOne({ reporter: req.user._id, item: itemId, status: "pending" });
    if (already) return res.status(409).json({ message: "You already reported this item" });
    const report = await Report.create({ reporter: req.user._id, item: itemId, reason: reason.trim() });
    return res.status(201).json({ message: "Report sent to the admin", report });
  } catch (error) {
    return res.status(500).json({ message: "An error occurred", error: error.message });
  }
};

// @desc   Admin lists reports
// @route  GET /api/admin/reports
// @access Admin
exports.getReports = async (req, res) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    const reports = await Report.find(filter)
      .populate("reporter", "name email")
      .populate("item", "title price imageUrl isBlocked")
      .sort({ createdAt: -1 });
    return res.status(200).json({ count: reports.length, reports });
  } catch (error) {
    return res.status(500).json({ message: "An error occurred", error: error.message });
  }
};

// @desc   Admin resolves or dismisses a report
// @route  PUT /api/admin/reports/:id
// @access Admin
exports.updateReport = async (req, res) => {
  try {
    const { status } = req.body;
    if (!["resolved", "dismissed", "pending"].includes(status)) {
      return res.status(400).json({ message: "Status must be resolved, dismissed or pending" });
    }
    const report = await Report.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!report) return res.status(404).json({ message: "Report not found" });
    return res.status(200).json({ message: "Report updated", report });
  } catch (error) {
    return res.status(500).json({ message: "An error occurred", error: error.message });
  }
};
