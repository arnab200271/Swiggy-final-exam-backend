const UserModel = require("../model/Usermodel");
const RestaurantModel = require("../model/restruranModel");
const FoodItemModel = require("../model/foodItemModel");
const OrderModel = require("../model/orderModel");
const CategoryModel = require("../model/categoryModel");
const cloudinary = require("../utils/Cloudinery.config");

class AdminController {
  // ================= User Management =================

  // Get all users
  async getAllUsers(req, res) {
    try {
      const users = await UserModel.find().select("-password");
      return res.status(200).json({
        status: true,
        count: users.length,
        data: users,
      });
    } catch (error) {
      console.error("Admin Get All Users Error:", error);
      return res.status(500).json({
        status: false,
        message: "Internal server error",
      });
    }
  }

  // Block a user
  async blockUser(req, res) {
    try {
      const { id } = req.params;
      const user = await UserModel.findById(id);

      if (!user) {
        return res.status(404).json({
          status: false,
          message: "User not found",
        });
      }

      if (user.role === "admin") {
        return res.status(400).json({
          status: false,
          message: "Cannot block an administrator account",
        });
      }

      user.isBlocked = true;
      await user.save();

      return res.status(200).json({
        status: true,
        message: `User '${user.name}' has been blocked successfully`,
        data: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          isBlocked: user.isBlocked,
        },
      });
    } catch (error) {
      console.error("Admin Block User Error:", error);
      return res.status(500).json({
        status: false,
        message: "Internal server error",
      });
    }
  }

  // Unblock a user
  async unblockUser(req, res) {
    try {
      const { id } = req.params;
      const user = await UserModel.findById(id);

      if (!user) {
        return res.status(404).json({
          status: false,
          message: "User not found",
        });
      }

      user.isBlocked = false;
      await user.save();

      return res.status(200).json({
        status: true,
        message: `User '${user.name}' has been unblocked successfully`,
        data: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          isBlocked: user.isBlocked,
        },
      });
    } catch (error) {
      console.error("Admin Unblock User Error:", error);
      return res.status(500).json({
        status: false,
        message: "Internal server error",
      });
    }
  }

  // ================= Restaurant Management =================

  // Get all restaurants
  async getAllRestaurants(req, res) {
    try {
      const restaurants = await RestaurantModel.find().populate("owner", "name email");
      return res.status(200).json({
        status: true,
        count: restaurants.length,
        data: restaurants,
      });
    } catch (error) {
      console.error("Admin Get All Restaurants Error:", error);
      return res.status(500).json({
        status: false,
        message: "Internal server error",
      });
    }
  }

  // Delete a restaurant and its menu items
  async deleteRestaurant(req, res) {
    try {
      const { id } = req.params;
      const restaurant = await RestaurantModel.findById(id);

      if (!restaurant) {
        return res.status(404).json({
          status: false,
          message: "Restaurant not found",
        });
      }

      // Cleanup image on Cloudinary
      if (restaurant.public_Id) {
        try {
          await cloudinary.uploader.destroy(restaurant.public_Id);
        } catch (destroyErr) {
          console.error("Failed to delete restaurant image from Cloudinary:", destroyErr);
        }
      }

      // Delete all food items belonging to the restaurant
      await FoodItemModel.deleteMany({ restaurant: id });

      // Delete the restaurant
      await restaurant.deleteOne();

      return res.status(200).json({
        status: true,
        message: "Restaurant and its associated food items deleted successfully",
      });
    } catch (error) {
      console.error("Admin Delete Restaurant Error:", error);
      return res.status(500).json({
        status: false,
        message: "Internal server error",
      });
    }
  }

  // ================= Order Management =================

  // View all orders
  async getAllOrders(req, res) {
    try {
      const orders = await OrderModel.find()
        .populate("restaurant", "name address")
        .populate("customer", "name email")
        .populate("items.foodItem", "name price")
        .sort({ createdAt: -1 });

      return res.status(200).json({
        status: true,
        count: orders.length,
        data: orders,
      });
    } catch (error) {
      console.error("Admin Get All Orders Error:", error);
      return res.status(500).json({
        status: false,
        message: "Internal server error",
      });
    }
  }

  // ================= Category Management =================

  // Create Category
  async createCategory(req, res) {
    try {
      const { name, description } = req.body;
      if (!name) {
        return res.status(400).json({
          status: false,
          message: "Category name is required",
        });
      }

      const existing = await CategoryModel.findOne({ name: { $regex: `^${name}$`, $options: "i" } });
      if (existing) {
        return res.status(400).json({
          status: false,
          message: "Category already exists",
        });
      }

      const category = new CategoryModel({ name, description });
      await category.save();

      return res.status(201).json({
        status: true,
        message: "Category created successfully",
        data: category,
      });
    } catch (error) {
      console.error("Admin Create Category Error:", error);
      return res.status(500).json({
        status: false,
        message: "Internal server error",
      });
    }
  }

  // Get all categories
  async getAllCategories(req, res) {
    try {
      const categories = await CategoryModel.find();
      return res.status(200).json({
        status: true,
        count: categories.length,
        data: categories,
      });
    } catch (error) {
      console.error("Admin Get All Categories Error:", error);
      return res.status(500).json({
        status: false,
        message: "Internal server error",
      });
    }
  }

  // Update Category
  async updateCategory(req, res) {
    try {
      const { id } = req.params;
      const { name, description } = req.body;

      const category = await CategoryModel.findById(id);
      if (!category) {
        return res.status(404).json({
          status: false,
          message: "Category not found",
        });
      }

      if (name) {
        const existing = await CategoryModel.findOne({
          name: { $regex: `^${name}$`, $options: "i" },
          _id: { $ne: id },
        });
        if (existing) {
          return res.status(400).json({
            status: false,
            message: "Another category already exists with this name",
          });
        }
        category.name = name;
      }

      if (description !== undefined) category.description = description;

      await category.save();

      return res.status(200).json({
        status: true,
        message: "Category updated successfully",
        data: category,
      });
    } catch (error) {
      console.error("Admin Update Category Error:", error);
      return res.status(500).json({
        status: false,
        message: "Internal server error",
      });
    }
  }

  // Delete Category
  async deleteCategory(req, res) {
    try {
      const { id } = req.params;
      const category = await CategoryModel.findByIdAndDelete(id);

      if (!category) {
        return res.status(404).json({
          status: false,
          message: "Category not found",
        });
      }

      return res.status(200).json({
        status: true,
        message: "Category deleted successfully",
      });
    } catch (error) {
      console.error("Admin Delete Category Error:", error);
      return res.status(500).json({
        status: false,
        message: "Internal server error",
      });
    }
  }

  // ================= Analytics Dashboard =================

  // Get Platform Analytics
  async getAnalytics(req, res) {
    try {
      const totalUsers = await UserModel.countDocuments();
      const totalOwners = await UserModel.countDocuments({ role: "owner" });
      const totalCustomers = await UserModel.countDocuments({ role: "user" });
      const totalRestaurants = await RestaurantModel.countDocuments();
      const totalFoodItems = await FoodItemModel.countDocuments();
      const totalOrders = await OrderModel.countDocuments();

      // Sum of delivered order totals
      const revenueResult = await OrderModel.aggregate([
        { $match: { status: "Delivered" } },
        { $group: { _id: null, total: { $sum: "$totalAmount" } } },
      ]);
      const totalRevenue = revenueResult.length > 0 ? revenueResult[0].total : 0;

      // Group orders by status
      const statusCountsResult = await OrderModel.aggregate([
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]);
      const ordersByStatus = {
        Pending: 0,
        Preparing: 0,
        "Out for delivery": 0,
        Delivered: 0,
        Cancelled: 0,
      };
      statusCountsResult.forEach((item) => {
        if (ordersByStatus[item._id] !== undefined) {
          ordersByStatus[item._id] = item.count;
        }
      });

      return res.status(200).json({
        status: true,
        data: {
          users: {
            total: totalUsers,
            owners: totalOwners,
            customers: totalCustomers,
          },
          restaurantsCount: totalRestaurants,
          foodItemsCount: totalFoodItems,
          orders: {
            total: totalOrders,
            byStatus: ordersByStatus,
          },
          totalRevenue: totalRevenue,
        },
      });
    } catch (error) {
      console.error("Admin Get Analytics Error:", error);
      return res.status(500).json({
        status: false,
        message: "Internal server error",
      });
    }
  }
}

module.exports = new AdminController();
