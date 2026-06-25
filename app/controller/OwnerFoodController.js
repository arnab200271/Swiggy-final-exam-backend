const FoodItemModel = require("../model/foodItemModel");
const RestaurantModel = require("../model/restruranModel");
const cloudinary = require("../utils/Cloudinery.config");

class OwnerFoodController {
  // Add food item
  async addFoodItem(req, res) {
    try {
      const { name, description, price, category, restaurantId } = req.body;

      if (!name || !price || !category || !restaurantId) {
        return res.status(400).json({
          status: false,
          message: "Name, price, category, and restaurantId are required",
        });
      }

      // Check if restaurant exists and belongs to the current owner
      const restaurant = await RestaurantModel.findById(restaurantId);
      if (!restaurant) {
        return res.status(404).json({
          status: false,
          message: "Restaurant not found",
        });
      }

      if (restaurant.owner.toString() !== req.user._id.toString()) {
        return res.status(403).json({
          status: false,
          message: "Access denied: You are not the owner of this restaurant",
        });
      }

      let image_url = "";
      let public_id = "";

      if (req.file) {
        image_url = req.file.path || req.file.secure_url;
        public_id = req.file.filename;
      }

      const foodItem = new FoodItemModel({
        name,
        description,
        price,
        category,
        restaurant: restaurantId,
        owner: req.user._id,
        image: image_url,
        public_Id: public_id,
      });

      await foodItem.save();

      return res.status(201).json({
        status: true,
        message: "Food item added successfully",
        data: foodItem,
      });
    } catch (error) {
      console.error("Add Food Item Error:", error);
      return res.status(500).json({
        status: false,
        message: "Internal server error",
      });
    }
  }

  // Update food item
  async updateFoodItem(req, res) {
    try {
      const { id } = req.params;
      const { name, description, price, category, isAvailable } = req.body;

      const foodItem = await FoodItemModel.findById(id);
      if (!foodItem) {
        return res.status(404).json({
          status: false,
          message: "Food item not found",
        });
      }

      // Ensure the food item belongs to the owner
      if (foodItem.owner.toString() !== req.user._id.toString()) {
        return res.status(403).json({
          status: false,
          message: "Access denied: You are not the owner of this food item",
        });
      }

      // Handle image upload
      if (req.file) {
        if (foodItem.public_Id) {
          try {
            await cloudinary.uploader.destroy(foodItem.public_Id);
          } catch (destroyErr) {
            console.error("Failed to delete old food image from Cloudinary:", destroyErr);
          }
        }
        foodItem.image = req.file.path || req.file.secure_url;
        foodItem.public_Id = req.file.filename;
      }

      if (name) foodItem.name = name;
      if (description) foodItem.description = description;
      if (price) foodItem.price = price;
      if (category) foodItem.category = category;
      if (isAvailable !== undefined) {
        // Convert to boolean since form-data might send it as string
        foodItem.isAvailable = isAvailable === "true" || isAvailable === true;
      }

      await foodItem.save();

      return res.status(200).json({
        status: true,
        message: "Food item updated successfully",
        data: foodItem,
      });
    } catch (error) {
      console.error("Update Food Item Error:", error);
      return res.status(500).json({
        status: false,
        message: "Internal server error",
      });
    }
  }

  // Delete food item
  async deleteFoodItem(req, res) {
    try {
      const { id } = req.params;

      const foodItem = await FoodItemModel.findById(id);
      if (!foodItem) {
        return res.status(404).json({
          status: false,
          message: "Food item not found",
        });
      }

      // Ensure the food item belongs to the owner
      if (foodItem.owner.toString() !== req.user._id.toString()) {
        return res.status(403).json({
          status: false,
          message: "Access denied: You are not the owner of this food item",
        });
      }

      // Clean up Cloudinary image
      if (foodItem.public_Id) {
        try {
          await cloudinary.uploader.destroy(foodItem.public_Id);
        } catch (destroyErr) {
          console.error("Failed to delete food image from Cloudinary:", destroyErr);
        }
      }

      await foodItem.deleteOne();

      return res.status(200).json({
        status: true,
        message: "Food item deleted successfully",
      });
    } catch (error) {
      console.error("Delete Food Item Error:", error);
      return res.status(500).json({
        status: false,
        message: "Internal server error",
      });
    }
  }

  // Get food items for the owner
  async getMyFoodItems(req, res) {
    try {
      const foodItems = await FoodItemModel.find({ owner: req.user._id }).populate("restaurant", "name");
      return res.status(200).json({
        status: true,
        count: foodItems.length,
        data: foodItems,
      });
    } catch (error) {
      console.error("Get My Food Items Error:", error);
      return res.status(500).json({
        status: false,
        message: "Internal server error",
      });
    }
  }
}

module.exports = new OwnerFoodController();
