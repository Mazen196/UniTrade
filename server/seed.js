const dns = require("dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);
require("dotenv").config();

const bcrypt = require("bcryptjs");
const connectDB = require("./config/db");
const cloudinary = require("./config/cloudinary");

const User = require("./models/User");
const Item = require("./models/Item");
const Review = require("./models/Review");
const Cart = require("./models/Cart");
const PurchaseRequest = require("./models/PurchaseRequest");

const hasCloudinary = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
);

async function resolveSeedImage(sourceUrl, publicId) {
  if (!hasCloudinary) return sourceUrl;
  try {
    const res = await cloudinary.uploader.upload(sourceUrl, {
      folder: "unitrade/seed",
      public_id: publicId,
      overwrite: true,
    });
    return res.secure_url;
  } catch (err) {
    console.warn(`Cloudinary upload skipped for ${publicId}: ${err.message}`);
    return sourceUrl;
  }
}

async function seed() {
  await connectDB();
  console.log("Connected to MongoDB. Clearing existing collections...");

  await Promise.all([
    Review.deleteMany({}),
    Cart.deleteMany({}),
    PurchaseRequest.deleteMany({}),
    Item.deleteMany({}),
  ]);

  const hashedPassword = await bcrypt.hash("123456", 10);

  // 5 users: Admin, Seller, Buyer + 2 additional campus students
  const demoUsers = [
    {
      name: "Admin UniTrade",
      email: "admin@unitrade.edu",
      password: hashedPassword,
      phone: "01000000001",
      faculty: "Administration",
      bio: "UniTrade campus marketplace administrator.",
      role: "admin",
    },
    {
      name: "Ahmed Hassan",
      email: "seller@unitrade.edu",
      password: hashedPassword,
      phone: "01012345678",
      faculty: "Engineering",
      bio: "Senior Computer Engineering student selling textbooks, lab kits, and electronics.",
      role: "student",
    },
    {
      name: "Sara Mohamed",
      email: "buyer@unitrade.edu",
      password: hashedPassword,
      phone: "01123456789",
      faculty: "Computer Science",
      bio: "CS junior always looking for clean textbooks and study tools.",
      role: "student",
    },
    {
      name: "Omar Khaled",
      email: "omar@unitrade.edu",
      password: hashedPassword,
      phone: "01234567890",
      faculty: "Architecture",
      bio: "Architecture student selling drafting supplies and dorm furniture.",
      role: "student",
    },
    {
      name: "Nour Ibrahim",
      email: "nour@unitrade.edu",
      password: hashedPassword,
      phone: "01512345678",
      faculty: "Business",
      bio: "Business student selling lightly used tech, books, and campus essentials.",
      role: "student",
    },
  ];
  // Keep any real accounts: only add the demo users if they are missing.
  const users = [];
  for (const u of demoUsers) {
    const existing = await User.findOneAndUpdate(
      { email: u.email },
      { $setOnInsert: u },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    users.push(existing);
  }

  const [admin, seller, buyer, omar, nour] = users;

  // 15 items (10 available + 5 sold with buyers so seller reviews match the Review schema)
  const rawItems = [
    // --- Available Items (10) ---
    {
      slug: "calculus-textbook",
      title: "Calculus: Early Transcendentals (8th Ed)",
      description: "Clean hardcover copy used for one semester, minimal pencil notes on chapter 2.",
      price: 220,
      category: "Books",
      condition: "Like New",
      status: "available",
      seller: seller._id,
      sourceImage: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=800&q=80",
    },
    {
      slug: "scientific-calculator",
      title: "Casio fx-991EX ClassWiz Calculator",
      description: "Original Casio scientific calculator in perfect working order with slide cover.",
      price: 650,
      category: "Electronics",
      condition: "Like New",
      status: "available",
      seller: seller._id,
      sourceImage: "https://images.unsplash.com/photo-1587145820266-a5951ee6f620?auto=format&fit=crop&w=800&q=80",
    },
    {
      slug: "wireless-headphones",
      title: "Over-Ear Noise Isolating Headphones",
      description: "Great battery life (20+ hours), ideal for studying in the library. Includes charging cable.",
      price: 850,
      category: "Electronics",
      condition: "Good",
      status: "available",
      seller: seller._id,
      sourceImage: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80",
    },
    {
      slug: "study-desk-lamp",
      title: "Adjustable LED Study Desk Lamp",
      description: "Warm and cool light modes with flexible arm. Barely used during finals week.",
      price: 300,
      category: "Furniture",
      condition: "New",
      status: "available",
      seller: omar._id,
      sourceImage: "https://images.unsplash.com/photo-1534073828943-f801091bb18c?auto=format&fit=crop&w=800&q=80",
    },
    {
      slug: "drafting-ruler-set",
      title: "Architecture Drafting & Drawing Kit",
      description: "Complete T-square, triangles, and technical pens pouch for engineering drawing.",
      price: 420,
      category: "Stationery",
      condition: "Good",
      status: "available",
      seller: omar._id,
      sourceImage: "https://images.unsplash.com/photo-1513542789411-b6a5d4f31634?auto=format&fit=crop&w=800&q=80",
    },
    {
      slug: "ergonomic-desk-chair",
      title: "Dorm Mesh Study Chair",
      description: "Comfortable breathable mesh chair with height adjustment, great condition.",
      price: 1450,
      category: "Furniture",
      condition: "Good",
      status: "available",
      seller: omar._id,
      sourceImage: "https://images.unsplash.com/photo-1580480055273-228ff5388ef8?auto=format&fit=crop&w=800&q=80",
    },
    {
      slug: "laptop-stand",
      title: "Aluminum Foldable Laptop Stand",
      description: "Sturdy ergonomic stand that fits 13 to 16 inch laptops. Keeps laptop cool.",
      price: 280,
      category: "Electronics",
      condition: "New",
      status: "available",
      seller: nour._id,
      sourceImage: "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=800&q=80",
    },
    {
      slug: "campus-hoodie",
      title: "Cotton Oversized Campus Hoodie (Size L)",
      description: "Soft heavyweight fleece hoodie worn twice, freshly washed and spotless.",
      price: 380,
      category: "Clothing",
      condition: "Like New",
      status: "available",
      seller: nour._id,
      sourceImage: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=800&q=80",
    },
    {
      slug: "notebooks-pack",
      title: "Pack of 5 Grid Spiral Notebooks (A4)",
      description: "Brand new 100-page thick paper spiral notebooks, great for math and CS notes.",
      price: 160,
      category: "Stationery",
      condition: "New",
      status: "available",
      seller: nour._id,
      sourceImage: "https://images.unsplash.com/photo-1531346878377-a5be20888e57?auto=format&fit=crop&w=800&q=80",
    },
    {
      slug: "campus-backpack",
      title: "Water-Resistant Laptop Backpack (15.6 inch)",
      description: "Padded laptop compartment with side bottle pockets, clean zippers and straps.",
      price: 520,
      category: "Other",
      condition: "Good",
      status: "available",
      seller: seller._id,
      sourceImage: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80",
    },

    // --- Sold Items (5) so we can seed real verified reviews for sellers ---
    {
      slug: "algorithms-book",
      title: "Introduction to Algorithms (CLRS)",
      description: "Essential CS reference book, clean pages and intact binding.",
      price: 350,
      category: "Books",
      condition: "Good",
      status: "sold",
      seller: seller._id,
      buyer: buyer._id,
      sourceImage: "https://images.unsplash.com/photo-1532012197267-da84d127e765?auto=format&fit=crop&w=800&q=80",
    },
    {
      slug: "mechanical-keyboard",
      title: "Compact 65% Mechanical Keyboard",
      description: "Tactile switches with white backlight and detachable USB-C cable.",
      price: 1100,
      category: "Electronics",
      condition: "Like New",
      status: "sold",
      seller: seller._id,
      buyer: nour._id,
      sourceImage: "https://images.unsplash.com/photo-1595225476474-87563907a212?auto=format&fit=crop&w=800&q=80",
    },
    {
      slug: "wood-bookshelf",
      title: "3-Tier Dorm Wooden Bookshelf",
      description: "Compact shelf that fits beside any dorm desk. Easy to carry.",
      price: 700,
      category: "Furniture",
      condition: "Good",
      status: "sold",
      seller: omar._id,
      buyer: buyer._id,
      sourceImage: "https://images.unsplash.com/photo-1594620302200-9a762244a156?auto=format&fit=crop&w=800&q=80",
    },
    {
      slug: "economics-textbook",
      title: "Principles of Microeconomics Textbook",
      description: "Latest edition used in first-year Business courses, no torn pages.",
      price: 200,
      category: "Books",
      condition: "Like New",
      status: "sold",
      seller: nour._id,
      buyer: omar._id,
      sourceImage: "https://images.unsplash.com/photo-1495446815901-a7297e633e8d?auto=format&fit=crop&w=800&q=80",
    },
    {
      slug: "usb-c-hub",
      title: "7-in-1 USB-C Hub with HDMI",
      description: "Works with Mac and Windows laptops for presentations and extra USB ports.",
      price: 450,
      category: "Electronics",
      condition: "Like New",
      status: "sold",
      seller: seller._id,
      buyer: omar._id,
      sourceImage: "https://images.unsplash.com/photo-1625842268584-8f3296236761?auto=format&fit=crop&w=800&q=80",
    },
  ];

  console.log(
    hasCloudinary
      ? "Uploading 15 item images to Cloudinary..."
      : "Cloudinary env keys not found — using direct HTTPS image URLs."
  );

  const itemsToInsert = [];
  for (const item of rawItems) {
    const imageUrl = await resolveSeedImage(item.sourceImage, item.slug);
    itemsToInsert.push({
      title: item.title,
      description: item.description,
      price: item.price,
      category: item.category,
      condition: item.condition,
      status: item.status,
      seller: item.seller,
      buyer: item.buyer || null,
      imageUrl,
    });
  }

  const insertedItems = await Item.insertMany(itemsToInsert);
  const soldItems = insertedItems.slice(10); // last 5 items are sold

  // Seed verified seller reviews (4 reviews; the 5th sold item stays unreviewed for live testing)
  await Review.insertMany([
    {
      item: soldItems[0]._id,
      seller: seller._id,
      author: buyer._id,
      rating: 5,
      comment: "Super punctual on campus and the book looked brand new!",
    },
    {
      item: soldItems[1]._id,
      seller: seller._id,
      author: nour._id,
      rating: 4,
      comment: "Keyboard works great and matches the description. Smooth meetup.",
    },
    {
      item: soldItems[2]._id,
      seller: omar._id,
      author: buyer._id,
      rating: 5,
      comment: "Very helpful seller, even helped me carry the shelf to the gate.",
    },
    {
      item: soldItems[3]._id,
      seller: nour._id,
      author: omar._id,
      rating: 5,
      comment: "Quick replies and fair price. Would definitely buy from Nour again.",
    },
  ]);

  console.log("\nSeed completed successfully!");
  console.log(`- Users created: ${users.length}`);
  console.log(`- Items created: ${insertedItems.length} (10 available, 5 sold)`);
  console.log("- Seller reviews created: 4");
  console.log("\nDemo Accounts (password for all: 123456):");
  console.log(`  Admin  : ${admin.email}`);
  console.log(`  Seller : ${seller.email}`);
  console.log(`  Buyer  : ${buyer.email}`);
  console.log(`  Student: ${omar.email}`);
  console.log(`  Student: ${nour.email}`);

  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});