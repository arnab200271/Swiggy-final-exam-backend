const OrderModel = require("../model/orderModel");
const CartModel = require("../model/cartModel");
const RestaurantModel = require("../model/restruranModel");
const FoodItemModel = require("../model/foodItemModel");

class CustomerOrderController {
  // Place an order
  async placeOrder(req, res) {
    try {
      const { deliveryAddress, restaurantId, items } = req.body;

      if (!deliveryAddress) {
        return res.status(400).json({
          status: false,
          message: "Delivery address is required",
        });
      }

      let orderItems = [];
      let finalRestaurantId = restaurantId;
      let isFromCart = false;
      let cart = null;

      // Determine if order is from Cart or direct payload
      if (!items || items.length === 0) {
        // Retrieve cart
        cart = await CartModel.findOne({ user: req.user._id });
        if (!cart || cart.items.length === 0) {
          return res.status(400).json({
            status: false,
            message: "Your cart is empty. Please add items or specify items in the request body.",
          });
        }
        orderItems = cart.items;
        finalRestaurantId = cart.restaurant;
        isFromCart = true;
      } else {
        if (!restaurantId) {
          return res.status(400).json({
            status: false,
            message: "restaurantId is required when placing a direct order",
          });
        }
        orderItems = items;
      }

      // Check if restaurant exists
      const restaurantDoc = await RestaurantModel.findById(finalRestaurantId);
      if (!restaurantDoc) {
        return res.status(404).json({
          status: false,
          message: "Restaurant not found",
        });
      }

      // Process items and calculate total amount securely
      const validatedItems = [];
      let totalAmount = 0;

      for (const item of orderItems) {
        const foodId = item.foodItem || item.foodItemId;
        const quantity = item.quantity;

        if (!foodId || !quantity || quantity < 1) {
          return res.status(400).json({
            status: false,
            message: "Each item must have a valid foodItemId and quantity (min 1)",
          });
        }

        const food = await FoodItemModel.findById(foodId);
        if (!food) {
          return res.status(404).json({
            status: false,
            message: `Food item with ID ${foodId} not found`,
          });
        }

        if (!food.isAvailable) {
          return res.status(400).json({
            status: false,
            message: `Food item '${food.name}' is currently not available`,
          });
        }

        if (food.restaurant.toString() !== finalRestaurantId.toString()) {
          return res.status(400).json({
            status: false,
            message: `Food item '${food.name}' does not belong to the selected restaurant`,
          });
        }

        const itemTotal = food.price * quantity;
        totalAmount += itemTotal;

        validatedItems.push({
          foodItem: foodId,
          quantity: quantity,
          price: food.price, // Store price at the time of purchase
        });
      }

      // Create the order
      const order = new OrderModel({
        restaurant: finalRestaurantId,
        customer: req.user._id,
        items: validatedItems,
        totalAmount: totalAmount,
        deliveryAddress: deliveryAddress,
        owner: restaurantDoc.owner, // Set the owner of the restaurant
        status: "Pending",
      });

      await order.save();

      // Clear cart if placed from cart
      if (isFromCart && cart) {
        cart.items = [];
        cart.restaurant = null;
        await cart.save();
      }

      return res.status(201).json({
        status: true,
        message: "Order placed successfully",
        data: order,
      });
    } catch (error) {
      console.error("Place Order Error:", error);
      return res.status(500).json({
        status: false,
        message: "Internal server error",
      });
    }
  }

  // Get order history for the logged-in customer
  async getOrderHistory(req, res) {
    try {
      const orders = await OrderModel.find({ customer: req.user._id })
        .populate("restaurant", "name address image")
        .populate("items.foodItem", "name price image")
        .sort({ createdAt: -1 });

      return res.status(200).json({
        status: true,
        count: orders.length,
        data: orders,
      });
    } catch (error) {
      console.error("Get Order History Error:", error);
      return res.status(500).json({
        status: false,
        message: "Internal server error",
      });
    }
  }

  // Get details of a specific order
  async getOrderDetails(req, res) {
    try {
      const { id } = req.params;
      const order = await OrderModel.findById(id)
        .populate("restaurant", "name address description image")
        .populate("items.foodItem", "name price description image");

      if (!order) {
        return res.status(404).json({
          status: false,
          message: "Order not found",
        });
      }

      // Ensure the logged-in user is the customer who placed the order
      if (order.customer.toString() !== req.user._id.toString()) {
        return res.status(403).json({
          status: false,
          message: "Access denied: You are not authorized to view this order",
        });
      }

      return res.status(200).json({
        status: true,
        data: order,
      });
    } catch (error) {
      console.error("Get Order Details Error:", error);
      return res.status(500).json({
        status: false,
        message: "Internal server error",
      });
    }
  }
}

module.exports = new CustomerOrderController();
