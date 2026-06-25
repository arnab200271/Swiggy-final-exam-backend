const express = require("express");
const router = express.Router();

const OwnerRestaurantController = require("../controller/OwnerRestaurantController");
const OwnerFoodController = require("../controller/OwnerFoodController");
const OwnerOrderController = require("../controller/OwnerOrderController");

const { protect, restrictToOwner } = require("../middleware/authMiddleware");
const upload = require("../utils/Cloudinery.upload");

// Apply authentication and role check to all owner routes
router.use(protect);
router.use(restrictToOwner);

// Restaurant Routes
router.post("/create/restaurants", upload.single("image"), OwnerRestaurantController.createRestaurant);
router.put("/restaurants/:id", upload.single("image"), OwnerRestaurantController.updateRestaurant);
router.get("/getmy/restaurants", OwnerRestaurantController.getMyRestaurants);

// Food Item Routes
router.post("/food-items", upload.single("image"), OwnerFoodController.addFoodItem);
router.put("/food-items/:id", upload.single("image"), OwnerFoodController.updateFoodItem);
router.delete("/food-items/:id", OwnerFoodController.deleteFoodItem);
router.get("/getmy/food-items", OwnerFoodController.getMyFoodItems);

// Order Routes
router.get("/getincoming/orders", OwnerOrderController.getIncomingOrders);
router.put("/orders/:id/status", OwnerOrderController.updateOrderStatus);

module.exports = router;
