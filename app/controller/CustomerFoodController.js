const FoodItemModel = require("../model/foodItemModel");

class CustomerFoodController {
  // Get all food items with optional filtering
  async getFoodItems(req, res) {
    try {
      const { restaurantId, search, category } = req.query;
      const query = {};

      if (restaurantId) {
        query.restaurant = restaurantId;
      }

      if (search) {
        query.name = { $regex: search, $options: "i" };
      }

      if (category) {
        query.category = { $regex: category, $options: "i" };
      }

      // Only show available food items
      query.isAvailable = true;

      const foodItems = await FoodItemModel.find(query).populate("restaurant", "name");

      return res.status(200).json({
        status: true,
        count: foodItems.length,
        data: foodItems,
      });
    } catch (error) {
      console.error("Get Food Items Error:", error);
      return res.status(500).json({
        status: false,
        message: "Internal server error",
      });
    }
  }
}

module.exports = new CustomerFoodController();
