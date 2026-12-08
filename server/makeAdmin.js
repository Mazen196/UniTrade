// Usage (from the server folder):   npm run make-admin -- someone@example.com
// Add "--revoke" at the end to turn an admin back into a normal student.
require("dotenv").config();
const mongoose = require("mongoose");
const User = require("./models/User");

(async () => {
  const email = (process.argv[2] || "").toLowerCase().trim();
  const revoke = process.argv.includes("--revoke");
  if (!email || email.startsWith("--")) {
    console.error("Usage: npm run make-admin -- <email> [--revoke]");
    process.exit(1);
  }
  if (!process.env.MONGO_URI) {
    console.error("MONGO_URI is missing. Create server/.env first (see .env.example).");
    process.exit(1);
  }
  try {
    await mongoose.connect(process.env.MONGO_URI);
    const user = await User.findOneAndUpdate(
      { email },
      { role: revoke ? "student" : "admin" },
      { new: true }
    );
    if (!user) {
      console.error("No user found with email: " + email);
      process.exitCode = 1;
    } else {
      console.log(user.email + " is now: " + user.role);
    }
  } catch (err) {
    console.error("Failed:", err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
