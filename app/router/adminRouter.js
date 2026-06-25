const express = require("express");
const router = express.Router();

const AdminController = require("../controller/AdminController");
const { protect, restrictToAdmin } = require("../middleware/authMiddleware");

// Apply authentication and admin role check to all admin routes
router.use(protect);
router.use(restrictToAdmin);

// User Management Routes
router.get("/users", AdminController.getAllUsers);
router.put("/users/:id/block", AdminController.blockUser);
router.put("/users/:id/unblock", AdminController.unblockUser);

// Restaurant Management Routes
router.get("/restaurants", AdminController.getAllRestaurants);
router.delete("/restaurants/:id", AdminController.deleteRestaurant);

// Order Management Routes
router.get("/orders", AdminController.getAllOrders);

// Category Management Routes
router.post("/categories", AdminController.createCategory);
router.get("/categories", AdminController.getAllCategories);
router.put("/categories/:id", AdminController.updateCategory);
router.delete("/categories/:id", AdminController.deleteCategory);

// Analytics Dashboard Routes
router.get("/analytics", AdminController.getAnalytics);

module.exports = router;
