const mongoose = require("mongoose");
const Item = require("../models/Item");
const { getSellerReviewStats } = require("../utils/reviewStats");
const { isTrustedSeller } = require("../utils/trustBadge");

// Makes user text safe to use inside a regex (so "(" or "[" will not crash the search)
const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const Review = require("../models/Review");
const Cart = require("../models/Cart");
const PurchaseRequest = require("../models/PurchaseRequest");





// Helper: attach rating stats to one item or a list of items
async function attachRatingStats(itemDoc) {
  const item = itemDoc.toObject ? itemDoc.toObject() : itemDoc;
  // rating now belongs to the SELLER, not the item
  const sellerId = item.seller?._id || item.seller;
  const stats = await getSellerReviewStats(sellerId);
  return { ...item, averageRating: stats.average, reviewsCount: stats.count };
}

// @desc   Get available items with filtering, search, sorting and pagination
// @route   GET /api/items
// @access  Public
exports.getItems = async (req, res) => {
  try {
    const {
      search,
      category,
      condition,
      minPrice,
      maxPrice,
      sort,
      page = 1,
      limit = 12,
    } = req.query;

    const filter = { status: "available", isBlocked: { $ne: true } };

    if (category) {
      filter.category = { $regex: "^" + escapeRegex(category) + "$", $options: "i" };
    }

    if (condition) {
      filter.condition = condition;
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};
      if (minPrice !== undefined && minPrice !== "") {
        filter.price.$gte = Number(minPrice);
      }
      if (maxPrice !== undefined && maxPrice !== "") {
        filter.price.$lte = Number(maxPrice);
      }
    }

    if (search && search.trim() !== "") {
      filter.$or = [
        { title: { $regex: escapeRegex(search.trim()), $options: "i" } },
        { description: { $regex: escapeRegex(search.trim()), $options: "i" } },
      ];
    }

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.max(parseInt(limit, 10) || 12, 1);
    const skip = (pageNum - 1) * limitNum;

    let sortOption = { createdAt: -1 };
    if (sort) {
      switch (sort) {
        case "price_asc":
          sortOption = { price: 1 };
          break;
        case "price_desc":
          sortOption = { price: -1 };
          break;
        case "oldest":
          sortOption = { createdAt: 1 };
          break;
        case "newest":
          sortOption = { createdAt: -1 };
          break;
        default:

        if (sort.startsWith("-")) {
            sortOption = { [sort.substring(1)]: -1 };
          } else {
            sortOption = { [sort]: 1 };
          }
      }
    }



    const queryBuilder = Item.find(filter)
      .populate("seller", "name faculty")
      .sort(sortOption)
      .skip(skip)
      .limit(limitNum);




    const [items, total] = await Promise.all([
      queryBuilder,
      Item.countDocuments(filter),
    ]);

    const itemsWithRatings = await Promise.all(
      items.map((item) => attachRatingStats(item))
    );

    return res.status(200).json({
      success: true,
      page: pageNum,
      limit: limitNum,
      total,
      Pages: Math.ceil(total / limitNum),
      totalPages: Math.ceil(total / limitNum),
      count: itemsWithRatings.length,
      data: itemsWithRatings,
      items: itemsWithRatings,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "An error occurred while fetching items",
      error: error.message,
    });
  }
};

// @desc   get current user's items
// @route   GET /api/items/mine
// @access  Private
exports.getMyItems = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;

    const items = await Item.find({ seller: userId })
      .populate("seller", "name faculty")
      .sort({ createdAt: -1 });

    const itemsWithRatings = await Promise.all(
      items.map((item) => attachRatingStats(item))
    );

    return res.status(200).json({
      success: true,
      count: itemsWithRatings.length,
      data: itemsWithRatings,
      items: itemsWithRatings,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "An error occurred while fetching items",
    });
  }
};

// @desc    // @desc   Get single item details
// @route   GET /api/items/:id
// @access  Public
exports.getItemById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({
        success: false,
        message: "Item not found",
      });
    }

    const item = await Item.findById(id).populate("seller", "name faculty");

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Item not found",
      });
    }
    const itemWithRating = await attachRatingStats(item);

    // "Trusted Seller" badge: 3+ sold items and a 4.5+ average seller rating
    const sellerId = item.seller?._id || item.seller;
    itemWithRating.sellerIsTrusted = await isTrustedSeller(sellerId);

    return res.status(200).json({
      success: true,
      data: itemWithRating,
      item: itemWithRating,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "An error occurred while fetching items",
      error: error.message,
    });
  }
};

// @desc    create new Item
// @route   POST /api/items
// @access  Private
exports.createItem = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;
    const { title, description, price, category, condition, imageUrl, status } =
      req.body;


      const newItem = await Item.create({
      title,
      description,
      price,
      category,
      condition,
      imageUrl,
      status: status || "available",
      seller: userId,
    });

    await newItem.populate("seller", "name faculty");
    const itemWithRating = await attachRatingStats(newItem);

    return res.status(201).json({
      success: true,
      message: "Item created successfully",
      data: itemWithRating,
      item: itemWithRating,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((val) => val.message);
      return res.status(400).json({
        success: false,
        message: messages.join("، "),
      });
    }

    return res.status(500).json({
      success: false,
      message: "An error occurred while creating items",
      error: error.message,
    });
  }
};

// @desc   Update an item (owner only)
// // @route   PUT /api/items/:id
// @access  Private
exports.updateItem = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id || req.user.id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({
        success: false,
        message: "Item not found",
      });
    }

    const item = await Item.findById(id);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Item not found",
      });
    }

    if (item.seller.toString() !== userId.toString() && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Not allowed: you are not the owner of this item",
      });
    }

// Prevent updating the seller from the request body
     const allowedFields = [
      "title",
      "description",
      "price",
      "category",
      "condition",
      "imageUrl",
      "status",
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        item[field] = req.body[field];
      }
    });

    await item.save();
    await item.populate("seller", "name faculty");
    const itemWithRating = await attachRatingStats(item);

    return res.status(200).json({
      success: true,
      message: "Item updated successfully",
      data: itemWithRating,
      item: itemWithRating,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((val) => val.message);
      return res.status(400).json({
        success: false,
        message: messages.join("، "),
      });
    }

    return res.status(500).json({
      success: false,
      message: "An error occurred while updating items",
      error: error.message,
    });
  }
};

// @desc   delete an item (owner only)
// @route   DELETE /api/items/:id
// @access  Private
exports.deleteItem = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id || req.user.id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({
        success: false,
        message: "Item not found",
      });
    }

    const item = await Item.findById(id);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Item not found",
      });
    }

    if (item.seller.toString() !== userId.toString() && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Not allowed to delete: you are not the owner of this item",
      });
    }
    if ((item.status === "sold" || item.status === "reserved") && req.user.role !== "admin") {
  return res.status(400).json({
    success: false,
    message:
      item.status === "sold"
        ? "Sold items can't be deleted"
        : "This item is reserved for a buyer and can't be deleted until the sale is cancelled or completed",
  });
}

    await Cart.updateMany({}, { $pull: { items: item._id } });
    await PurchaseRequest.deleteMany({ item: item._id });
    await Review.deleteMany({ item: item._id });
    await item.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Item deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "An error occurred while deleting items",
      error: error.message,
    });
  }
};

// @desc   Admin blocks or unblocks an item (hides it without deleting it)
// @route  PUT /api/items/:id/block
// @access Admin
exports.blockItem = async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ success: false, message: "Item not found" });
    }
    item.isBlocked = !item.isBlocked;
    await item.save();
    return res.status(200).json({
      success: true,
      message: item.isBlocked ? "Item blocked" : "Item unblocked",
      item,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "An error occurred", error: error.message });
  }
};

// @desc   Admin lists the items that are currently blocked
// @route  GET /api/items/blocked
// @access Admin
exports.getBlockedItems = async (req, res) => {
  try {
    const items = await Item.find({ isBlocked: true }).sort({ updatedAt: -1 });
    return res.status(200).json({ success: true, count: items.length, items });
  } catch (error) {
    return res.status(500).json({ success: false, message: "An error occurred", error: error.message });
  }
};
