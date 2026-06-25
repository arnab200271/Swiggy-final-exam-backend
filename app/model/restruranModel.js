const mongoose = require("mongoose");
const schema = mongoose.Schema;

const RestaurantSchema = new schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    address: {
      type: String,
      required: true,
      trim: true,
    },
    cuisine: {
      type: [String], // Array of cuisines, e.g., ["Indian", "Chinese"]
      required: true,
    },
    image: {
      type: String, // Cloudinary image URL
    },
    public_Id: {
      type: String, // Cloudinary public ID
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

const RestaurantModel = mongoose.model("restaurant", RestaurantSchema);
module.exports = RestaurantModel;
