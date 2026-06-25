const express = require("express");
const router = express.Router();

const CustomerRestaurantController = require("../controller/CustomerRestaurantController");
const CustomerFoodController = require("../controller/CustomerFoodController");
const CustomerCartController = require("../controller/CustomerCartController");
const CustomerOrderController = require("../controller/CustomerOrderController");

const { protect } = require("../middleware/authMiddleware");

// Secure all customer routes using protect middleware
router.use(protect);

// Restaurant browsing & filtering
router.get("/customer/restaurants", CustomerRestaurantController.getAllRestaurants);
router.get("/customer/restaurants/:id", CustomerRestaurantController.getRestaurantDetails);

// Food item browsing & searching
router.get("/food-items", CustomerFoodController.getFoodItems);

// Cart management
router.get("/cart", CustomerCartController.getCart);
router.post("/cart/items", CustomerCartController.addToCart);
router.put("/cart/items/:foodItemId", CustomerCartController.updateCartItemQuantity);
router.delete("/cart/items/:foodItemId", CustomerCartController.removeFromCart);
router.delete("/clear/cart", CustomerCartController.clearCart);

// Order placement & history
router.post("/orders", CustomerOrderController.placeOrder);
router.get("/orders", CustomerOrderController.getOrderHistory);
router.get("/orders/:id", CustomerOrderController.getOrderDetails);

module.exports = router;
