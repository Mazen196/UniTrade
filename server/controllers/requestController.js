const mongoose = require("mongoose");
const PurchaseRequest = require("../models/PurchaseRequest");
const Item = require("../models/Item");
const Review = require("../models/Review");
const Cart = require("../models/Cart");

// "reviewed" tells the buyer's screen whether to show the "Leave a review" button
const publicRequest = (r, reviewedIds = new Set()) => ({
  id: r._id,
  status: r.status,
  message: r.message,
  offerPrice: r.offerPrice,
  createdAt: r.createdAt,
  item: r.item
    ? { id: r.item._id, title: r.item.title, price: r.item.price, imageUrl: r.item.imageUrl, status: r.item.status }
    : null,
  buyer: r.buyer ? { id: r.buyer._id, name: r.buyer.name } : null,
  seller: r.seller ? { id: r.seller._id, name: r.seller.name } : null,
  reviewed: r.item ? reviewedIds.has(r.item._id.toString()) : false,
});

const withDetails = (query) =>
  query
    .populate("item", "title price imageUrl status")
    .populate("buyer", "name")
    .populate("seller", "name");

async function reviewedSet(requests) {
  const ids = requests.filter((r) => r.item).map((r) => r.item._id);
  if (ids.length === 0) return new Set();
  const reviews = await Review.find({ item: { $in: ids } }).select("item");
  return new Set(reviews.map((rv) => rv.item.toString()));
}

// Same rule as validatePrice on the frontend (0 or more, numeric).
const offerPriceOk = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0;
};

// POST /api/requests   (protected)   body: { itemId, message, offerPrice }
exports.createRequest = async (req, res) => {
  try {
    const { itemId } = req.body;
    const message = (req.body.message || "").trim();
    const offerPrice = Number(req.body.offerPrice);

    if (!mongoose.Types.ObjectId.isValid(itemId)) return res.status(400).json({ message: "Invalid item id" });
    if (message.length > 300) return res.status(400).json({ message: "Message must be 300 characters or fewer" });
    if (!offerPriceOk(offerPrice)) return res.status(400).json({ message: "Enter a valid offer price (0 or more)" });

    const item = await Item.findById(itemId);
    if (!item) return res.status(404).json({ message: "Item not found" });
    if (item.status !== "available") return res.status(400).json({ message: "This item is no longer available" });
    if (item.seller.toString() === req.user._id.toString()) {
      return res.status(403).json({ message: "You can't request your own item" });
    }

    const existing = await PurchaseRequest.findOne({ item: itemId, buyer: req.user._id, status: "pending" });
    if (existing) return res.status(409).json({ message: "You already have a pending request for this item" });

    const request = await PurchaseRequest.create({
      item: itemId,
      buyer: req.user._id,
      seller: item.seller,
      offerPrice,
      message,
    });
    await request.populate([
      { path: "item", select: "title price imageUrl status" },
      { path: "buyer", select: "name" },
      { path: "seller", select: "name" },
    ]);

    res.status(201).json({ request: publicRequest(request) });
  } catch (err) {
    res.status(500).json({ message: "Server error", detail: err.message });
  }
};

// GET /api/requests/sent   (protected) - requests I sent as a buyer
exports.getSentRequests = async (req, res) => {
  try {
    const requests = await withDetails(PurchaseRequest.find({ buyer: req.user._id }).sort({ createdAt: -1 }));
    const reviewedIds = await reviewedSet(requests);
    res.json({ requests: requests.map((r) => publicRequest(r, reviewedIds)) });
  } catch (err) {
    res.status(500).json({ message: "Server error", detail: err.message });
  }
};

// GET /api/requests/received   (protected) - requests sent to me as a seller
// Optional ?status=pending|accepted|rejected to filter (used by the Navbar badge)
exports.getReceivedRequests = async (req, res) => {
  try {
    const filter = { seller: req.user._id };
    if (req.query.status) filter.status = req.query.status;

    const requests = await withDetails(PurchaseRequest.find(filter).sort({ createdAt: -1 }));
    const reviewedIds = await reviewedSet(requests);
    res.json({ count: requests.length, requests: requests.map((r) => publicRequest(r, reviewedIds)) });
  } catch (err) {
    res.status(500).json({ message: "Server error", detail: err.message });
  }
};

// PUT /api/requests/:id   (protected, seller only)   body: { status: "accepted" | "rejected" }
exports.answerRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) return res.status(404).json({ message: "Request not found" });
    if (!["accepted", "rejected"].includes(status)) {
      return res.status(400).json({ message: 'Status must be "accepted" or "rejected"' });
    }

    const request = await PurchaseRequest.findById(id);
    if (!request) return res.status(404).json({ message: "Request not found" });
    if (request.seller.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Only the seller can answer this request" });
    }
    if (request.status !== "pending") return res.status(400).json({ message: "This request was already answered" });

    if (status === "accepted") {
      // Atomic: only works if the item is still available (so it can't be sold twice)
      const item = await Item.findOneAndUpdate(
        { _id: request.item, status: "available" },
        { status: "sold", buyer: request.buyer },
        { new: true }
      );
      if (!item) return res.status(400).json({ message: "This item is no longer available" });

      // everyone else who asked for the same item is rejected, and it leaves all carts
      await PurchaseRequest.updateMany(
        { item: item._id, _id: { $ne: request._id }, status: "pending" },
        { status: "rejected" }
      );
      await Cart.updateMany({}, { $pull: { items: item._id } });
    }

    request.status = status;
    await request.save();
    await request.populate([
      { path: "item", select: "title price imageUrl status" },
      { path: "buyer", select: "name" },
      { path: "seller", select: "name" },
    ]);

    res.json({ request: publicRequest(request) });
  } catch (err) {
    res.status(500).json({ message: "Server error", detail: err.message });
  }
};
