const mongoose = require("mongoose");
const schema = mongoose.Schema;

const CartItemSchema = new schema({
  foodItem: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "fooditem",
    required: true,
  },
  quantity: {
    type: Number,
    required: true,
    min: 1,
    default: 1,
  },
});

const CartSchema = new schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",
      required: true,
      unique: true, // One cart per user
    },
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "restaurant",
      default: null,
    },
    items: [CartItemSchema],
  },
  {
    timestamps: true,
  }
);

const CartModel = mongoose.model("cart", CartSchema);
module.exports = CartModel;
