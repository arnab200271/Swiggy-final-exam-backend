const CartModel = require("../model/cartModel");
const FoodItemModel = require("../model/foodItemModel");

class CustomerCartController {
  // Fetch user's cart
  async getCart(req, res) {
    try {
      let cart = await CartModel.findOne({ user: req.user._id })
        .populate("items.foodItem")
        .populate("restaurant", "name address");

      if (!cart) {
        cart = new CartModel({ user: req.user._id, items: [] });
        await cart.save();
      }

      return res.status(200).json({
        status: true,
        data: cart,
      });
    } catch (error) {
      console.error("Get Cart Error:", error);
      return res.status(500).json({
        status: false,
        message: "Internal server error",
      });
    }
  }

  // Add item to cart
  async addToCart(req, res) {
    try {
      const { foodItemId, quantity = 1 } = req.body;

      if (!foodItemId) {
        return res.status(400).json({
          status: false,
          message: "foodItemId is required",
        });
      }

      if (quantity < 1) {
        return res.status(400).json({
          status: false,
          message: "Quantity must be at least 1",
        });
      }

      const foodItem = await FoodItemModel.findById(foodItemId);
      if (!foodItem) {
        return res.status(404).json({
          status: false,
          message: "Food item not found",
        });
      }

      if (!foodItem.isAvailable) {
        return res.status(400).json({
          status: false,
          message: "Food item is currently not available",
        });
      }

      let cart = await CartModel.findOne({ user: req.user._id });
      if (!cart) {
        cart = new CartModel({ user: req.user._id, items: [] });
      }

      // Enforce single restaurant policy
      if (cart.restaurant && cart.items.length > 0) {
        if (cart.restaurant.toString() !== foodItem.restaurant.toString()) {
          return res.status(400).json({
            status: false,
            message: "Cannot add items from a different restaurant. Clear your cart first.",
          });
        }
      } else {
        // Set the cart's restaurant
        cart.restaurant = foodItem.restaurant;
      }

      // Check if food item is already in cart
      const itemIndex = cart.items.findIndex(
        (item) => item.foodItem.toString() === foodItemId
      );

      if (itemIndex > -1) {
        cart.items[itemIndex].quantity += Number(quantity);
      } else {
        cart.items.push({ foodItem: foodItemId, quantity: Number(quantity) });
      }

      await cart.save();

      // Populate response
      const populatedCart = await CartModel.findById(cart._id)
        .populate("items.foodItem")
        .populate("restaurant", "name address");

      return res.status(200).json({
        status: true,
        message: "Item added to cart successfully",
        data: populatedCart,
      });
    } catch (error) {
      console.error("Add To Cart Error:", error);
      return res.status(500).json({
        status: false,
        message: "Internal server error",
      });
    }
  }

  // Update item quantity
  async updateCartItemQuantity(req, res) {
    try {
      const { foodItemId } = req.params;
      const { quantity } = req.body;

      if (quantity === undefined || quantity < 0) {
        return res.status(400).json({
          status: false,
          message: "Valid non-negative quantity is required",
        });
      }

      const cart = await CartModel.findOne({ user: req.user._id });
      if (!cart) {
        return res.status(404).json({
          status: false,
          message: "Cart not found",
        });
      }

      const itemIndex = cart.items.findIndex(
        (item) => item.foodItem.toString() === foodItemId
      );

      if (itemIndex === -1) {
        return res.status(404).json({
          status: false,
          message: "Item not found in cart",
        });
      }

      if (Number(quantity) === 0) {
        // Remove item from cart
        cart.items.splice(itemIndex, 1);
      } else {
        cart.items[itemIndex].quantity = Number(quantity);
      }

      // If cart is empty, clear restaurant reference
      if (cart.items.length === 0) {
        cart.restaurant = null;
      }

      await cart.save();

      const populatedCart = await CartModel.findById(cart._id)
        .populate("items.foodItem")
        .populate("restaurant", "name address");

      return res.status(200).json({
        status: true,
        message: "Cart updated successfully",
        data: populatedCart,
      });
    } catch (error) {
      console.error("Update Cart Quantity Error:", error);
      return res.status(500).json({
        status: false,
        message: "Internal server error",
      });
    }
  }

  // Remove item from cart
  async removeFromCart(req, res) {
    try {
      const { foodItemId } = req.params;

      const cart = await CartModel.findOne({ user: req.user._id });
      if (!cart) {
        return res.status(404).json({
          status: false,
          message: "Cart not found",
        });
      }

      const itemIndex = cart.items.findIndex(
        (item) => item.foodItem.toString() === foodItemId
      );

      if (itemIndex === -1) {
        return res.status(404).json({
          status: false,
          message: "Item not found in cart",
        });
      }

      cart.items.splice(itemIndex, 1);

      if (cart.items.length === 0) {
        cart.restaurant = null;
      }

      await cart.save();

      const populatedCart = await CartModel.findById(cart._id)
        .populate("items.foodItem")
        .populate("restaurant", "name address");

      return res.status(200).json({
        status: true,
        message: "Item removed from cart",
        data: populatedCart,
      });
    } catch (error) {
      console.error("Remove From Cart Error:", error);
      return res.status(500).json({
        status: false,
        message: "Internal server error",
      });
    }
  }

  // Clear cart
  async clearCart(req, res) {
    try {
      let cart = await CartModel.findOne({ user: req.user._id });
      if (!cart) {
        cart = new CartModel({ user: req.user._id, items: [] });
      } else {
        cart.items = [];
        cart.restaurant = null;
      }

      await cart.save();

      return res.status(200).json({
        status: true,
        message: "Cart cleared successfully",
        data: cart,
      });
    } catch (error) {
      console.error("Clear Cart Error:", error);
      return res.status(500).json({
        status: false,
        message: "Internal server error",
      });
    }
  }
}

module.exports = new CustomerCartController();
