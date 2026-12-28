require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });

const mongoose = require("mongoose");
const User = require("../models/User");
const League = require("../models/League");

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);

  await User.deleteMany({});
  await League.deleteMany({});

  for (let i = 1; i <= 2; i += 1) {
    const num = String(i).padStart(2, "0");
    await User.create({
      firstName: "BDP",
      lastName: `Player ${num}`,
      email: `bdp${num}@gmail.com`,
      password: `bdp${num}@123`,
      rating: 1100 + i * 12 + (i % 5) * 7,
    });
  }

  console.log("Demo reset complete: empty DB with bdp01 + bdp02 only.");
  await mongoose.disconnect();
})();
