const mongoose = require("mongoose");
const schema = mongoose.Schema;

const FoodItemSchema = new schema(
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
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    image: {
      type: String, // Cloudinary image URL
    },
    public_Id: {
      type: String, // Cloudinary public ID
    },
    category: {
      type: String,
      required: true,
      trim: true,
    },
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "restaurant",
      required: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",
      required: true,
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

const FoodItemModel = mongoose.model("fooditem", FoodItemSchema);
module.exports = FoodItemModel;
