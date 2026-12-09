const mongoose = require("mongoose");
const PurchaseRequest = require("../models/PurchaseRequest");
const Item = require("../models/Item");
const Review = require("../models/Review");
const Cart = require("../models/Cart");

// "reviewed" tells the buyer's screen whether to show the "Leave a review" button
// seller.phone is included ONLY once the request is accepted: that's the contact
// handoff moment (see Register's note on phone + WhatsApp), so nobody can see a
// seller's number just by sending a request. This stays true for BOTH item states
// under "accepted" (reserved, waiting for the meetup; sold, after the seller hits Done).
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
  seller: r.seller
    ? {
        id: r.seller._id,
        name: r.seller.name,
        phone: r.status === "accepted" ? r.seller.phone : undefined,
      }
    : null,
  reviewed: r.item ? reviewedIds.has(r.item._id.toString()) : false,
});

const withDetails = (query) =>
  query
    .populate("item", "title price imageUrl status")
    .populate("buyer", "name")
    .populate("seller", "name phone");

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
      { path: "seller", select: "name phone" },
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

// GET /api/requests/item/:itemId   (protected) - my own pending request for one item.
// Used by ItemDetails so the "Request to buy" button still reads "Cancel request"
// after a page refresh, instead of relying on local component state.
exports.getMyRequestForItem = async (req, res) => {
  try {
    const { itemId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(itemId)) return res.status(400).json({ message: "Invalid item id" });

    const request = await PurchaseRequest.findOne({
      item: itemId,
      buyer: req.user._id,
      status: "pending",
    });

    res.json({
      request: request
        ? { id: request._id, offerPrice: request.offerPrice, message: request.message, status: request.status }
        : null,
    });
  } catch (err) {
    res.status(500).json({ message: "Server error", detail: err.message });
  }
};

// GET /api/requests/mine?itemIds=id1,id2,id3   (protected) - my own PENDING request, if any,
// for each of the given items, as a map keyed by item id. One call instead of one per item —
// used by the Cart page, which can have several items at once (ItemDetails uses the
// single-item /requests/item/:itemId route above since it only ever needs one).
const MAX_ITEM_IDS = 200;
exports.getMyRequestsForItems = async (req, res) => {
  try {
    const raw = String(req.query.itemIds || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const itemIds = raw.filter((v) => mongoose.Types.ObjectId.isValid(v)).slice(0, MAX_ITEM_IDS);

    if (itemIds.length === 0) return res.json({ requests: {} });

    const requests = await PurchaseRequest.find({
      item: { $in: itemIds },
      buyer: req.user._id,
      status: "pending",
    });

    const requestsByItem = {};
    requests.forEach((r) => {
      requestsByItem[r.item.toString()] = { id: r._id, offerPrice: r.offerPrice, message: r.message };
    });

    res.json({ requests: requestsByItem });
  } catch (err) {
    res.status(500).json({ message: "Server error", detail: err.message });
  }
};

// PUT /api/requests/:id   (protected, seller only)   body: { status: "accepted" | "rejected" }
//
// Two flows now share this route:
//  1) request is still "pending": accepting RESERVES the item (not sold yet — the actual
//     sale is finalized later with the separate "Done" action below); rejecting just
//     declines the request and leaves the item untouched.
//  2) request is already "accepted" but the item hasn't been marked sold yet (still
//     "reserved"): the seller can still send status "rejected" here to cancel the sale,
//     which frees the item back up. Once the item is "sold" this is no longer allowed —
//     use completeRequest below for that transition instead.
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

    if (request.status === "pending") {
      if (status === "accepted") {
        // Atomic: only works if the item is still available. Note this RESERVES the
        // item instead of selling it straight away — it only becomes "sold" once the
        // seller hits Done (completeRequest), after the handoff actually happens.
        const item = await Item.findOneAndUpdate(
          { _id: request.item, status: "available" },
          { status: "reserved", buyer: request.buyer },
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
    } else if (request.status === "accepted" && status === "rejected") {
      // Cancelling after already accepting: only allowed while the item is still
      // "reserved" (i.e. Done hasn't been pressed yet). Frees the item back up.
      const item = await Item.findOneAndUpdate(
        { _id: request.item, status: "reserved", buyer: request.buyer },
        { status: "available", buyer: null },
        { new: true }
      );
      if (!item) {
        return res.status(400).json({ message: "This sale is already completed and can't be cancelled" });
      }
      request.status = "rejected";
    } else {
      return res.status(400).json({ message: "This request was already answered" });
    }

    await request.save();
    await request.populate([
      { path: "item", select: "title price imageUrl status" },
      { path: "buyer", select: "name" },
      { path: "seller", select: "name phone" },
    ]);

    res.json({ request: publicRequest(request) });
  } catch (err) {
    res.status(500).json({ message: "Server error", detail: err.message });
  }
};

// PUT /api/requests/:id/complete   (protected, seller only) - the "Done" button.
// Finishes an accepted sale once the handoff has actually happened: flips the item
// from "reserved" to "sold", which is what unlocks the buyer's review form
// (see reviewController.createItemReview, which requires item.status === "sold").
exports.completeRequest = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return res.status(404).json({ message: "Request not found" });

    const request = await PurchaseRequest.findById(id);
    if (!request) return res.status(404).json({ message: "Request not found" });
    if (request.seller.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Only the seller can mark this request as done" });
    }
    if (request.status !== "accepted") {
      return res.status(400).json({ message: "Only an accepted request can be marked done" });
    }

    // Atomic: only flips reserved -> sold, so a Done call can't race with a Cancel
    // (answerRequest above) or a second Done call.
    const item = await Item.findOneAndUpdate(
      { _id: request.item, status: "reserved", buyer: request.buyer },
      { status: "sold" },
      { new: true }
    );
    if (!item) return res.status(400).json({ message: "This sale isn't awaiting completion" });

    await request.populate([
      { path: "item", select: "title price imageUrl status" },
      { path: "buyer", select: "name" },
      { path: "seller", select: "name phone" },
    ]);

    res.json({ request: publicRequest(request) });
  } catch (err) {
    res.status(500).json({ message: "Server error", detail: err.message });
  }
};

// DELETE /api/requests/:id   (protected, buyer only) - cancel a request before the seller answers it
exports.cancelRequest = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return res.status(404).json({ message: "Request not found" });

    const request = await PurchaseRequest.findById(id);
    if (!request) return res.status(404).json({ message: "Request not found" });
    if (request.buyer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Only the buyer can cancel this request" });
    }
    if (request.status !== "pending") {
      return res.status(400).json({ message: "Only a pending request can be cancelled" });
    }

    await request.deleteOne();
    res.json({ message: "Request cancelled" });
  } catch (err) {
    res.status(500).json({ message: "Server error", detail: err.message });
  }
};
// DELETE /api/requests/:id   (protected, buyer only, only while pending)
exports.cancelRequest = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return res.status(404).json({ message: "Request not found" });

    const request = await PurchaseRequest.findById(id);
    if (!request) return res.status(404).json({ message: "Request not found" });

    if (request.buyer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Only the buyer can cancel this request" });
    }
    if (request.status !== "pending") {
      return res.status(400).json({ message: "Only pending requests can be cancelled" });
    }

    await request.deleteOne();
    res.json({ message: "Request cancelled" });
  } catch (err) {
    res.status(500).json({ message: "Server error", detail: err.message });
  }
};
// DELETE /api/requests/:id   (protected, buyer only, only while pending)
exports.cancelRequest = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return res.status(404).json({ message: "Request not found" });

    const request = await PurchaseRequest.findById(id);
    if (!request) return res.status(404).json({ message: "Request not found" });

    if (request.buyer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Only the buyer can cancel this request" });
    }
    if (request.status !== "pending") {
      return res.status(400).json({ message: "Only pending requests can be cancelled" });
    }

    await request.deleteOne();
    res.json({ message: "Request cancelled" });
  } catch (err) {
    res.status(500).json({ message: "Server error", detail: err.message });
  }
};