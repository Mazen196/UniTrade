const mongoose = require("mongoose");
const Item = require("../models/Item");
const { getItemReviewStats } = require("../utils/reviewStats");
const Review = require("../models/Review");
const Cart = require("../models/Cart");

// Placeholder لحد ما دالة شخص 3 تجهز
// لو دالة شخص 3 جاهزة، استبدليها هنا بحيث ترجع { averageRating, reviewsCount }
async function getItemRatingStats(itemId) {
  return {
    averageRating: 0,
    reviewsCount: 0,
  };
}

// Helper لإرفاق التقييمات مع إعلان واحد أو قائمة إعلانات
async function attachRatingStats(itemDoc) {
  const item = itemDoc.toObject ? itemDoc.toObject() : itemDoc;
  const stats = await getItemReviewStats(item._id);
  return { ...item, averageRating: stats.average, reviewsCount: stats.count };
}

// @desc    جلب الإعلانات المتاحة مع الفلترة والبحث والترتيب والـ pagination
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

    const filter = { status: "available" };

    if (category) {
      filter.category = { regex: "^" + category + "", $options: "i" };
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
        { title: { $regex: search.trim(), $options: "i" } },
        { description: { $regex: search.trim(), $options: "i" } },
      ];
    }

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.max(parseInt(limit, 10) || 12, 1);
    const skip = (pageNum - 1) * limitNum;

    // تحديد الترتيب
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
          // دعم صيغة مثل price أو -createdAt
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
      message: "حدث خطأ أثناء جلب الإعلانات",
      error: error.message,
    });
  }
};

// @desc    جلب إعلانات المستخدم الحالي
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
      message: "حدث خطأ أثناء جلب إعلاناتك",
      error: error.message,
    });
  }
};

// @desc    جلب تفاصيل إعلان واحد
// @route   GET /api/items/:id
// @access  Public
exports.getItemById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({
        success: false,
        message: "الإعلان غير موجود",
      });
    }

    const item = await Item.findById(id).populate("seller", "name faculty");

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "الإعلان غير موجود",
      });
    }
    const itemWithRating = await attachRatingStats(item);

    return res.status(200).json({
      success: true,
      data: itemWithRating,
      item: itemWithRating,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "حدث خطأ أثناء جلب الإعلان",
      error: error.message,
    });
  }
};

// @desc    إنشاء إعلان جديد
// @route   POST /api/items
// @access  Private
exports.createItem = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;
    const { title, description, price, category, condition, imageUrl, status } =
      req.body;

    // نتجاهل أي seller مبعوت في الـ body ونعتمد req.user فقط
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
      message: "تم إنشاء الإعلان بنجاح",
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
      message: "حدث خطأ أثناء إنشاء الإعلان",
      error: error.message,
    });
  }
};

// @desc    تعديل إعلان (لصاحب الإعلان فقط)
// @route   PUT /api/items/:id
// @access  Private
exports.updateItem = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id || req.user.id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({
        success: false,
        message: "الإعلان غير موجود",
      });
    }

    const item = await Item.findById(id);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "الإعلان غير موجود",
      });
    }

    if (item.seller.toString() !== userId.toString()) {
      return res.status(403).json({
        success: false,
        message: "غير مسموح لك بتعديل هذا الإعلان لأنك لست صاحبه",
      });
    }

    // منع تعديل seller من الـ body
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
      message: "تم تعديل الإعلان بنجاح",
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
      message: "حدث خطأ أثناء تعديل الإعلان",
      error: error.message,
    });
  }
};

// @desc    حذف إعلان (لصاحب الإعلان فقط)
// @route   DELETE /api/items/:id
// @access  Private
exports.deleteItem = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id || req.user.id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({
        success: false,
        message: "الإعلان غير موجود",
      });
    }

    const item = await Item.findById(id);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "الإعلان غير موجود",
      });
    }

    if (item.seller.toString() !== userId.toString()) {
      return res.status(403).json({
        success: false,
        message: "غير مسموح لك بحذف هذا الإعلان لأنك لست صاحبه",
      });
    }

    await Review.deleteMany({ item: item._id });
    await Cart.updateMany({}, { $pull: { items: item._id } });
    await item.deleteOne();

    return res.status(200).json({
      success: true,
      message: "تم حذف الإعلان بنجاح",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "حدث خطأ أثناء حذف الإعلان",
      error: error.message,
    });
  }
};