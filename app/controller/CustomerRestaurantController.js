const RestaurantModel = require("../model/restruranModel");

class CustomerRestaurantController {
  // Get all restaurants with optional filtering
  async getAllRestaurants(req, res) {
    try {
      const { search, cuisine, address } = req.query;
      const query = {};

      if (search) {
        query.name = { $regex: search, $options: "i" };
      }

      if (cuisine) {
        // Search in cuisines array
        query.cuisine = { $regex: cuisine, $options: "i" };
      }

      if (address) {
        query.address = { $regex: address, $options: "i" };
      }

      const restaurants = await RestaurantModel.find(query);

      return res.status(200).json({
        status: true,
        count: restaurants.length,
        data: restaurants,
      });
    } catch (error) {
      console.error("Get All Restaurants Error:", error);
      return res.status(500).json({
        status: false,
        message: "Internal server error",
      });
    }
  }

  // Get restaurant by ID
  async getRestaurantDetails(req, res) {
    try {
      const { id } = req.params;
      const restaurant = await RestaurantModel.findById(id);

      if (!restaurant) {
        return res.status(404).json({
          status: false,
          message: "Restaurant not found",
        });
      }

      return res.status(200).json({
        status: true,
        data: restaurant,
      });
    } catch (error) {
      console.error("Get Restaurant Details Error:", error);
      return res.status(500).json({
        status: false,
        message: "Internal server error",
      });
    }
  }
}

module.exports = new CustomerRestaurantController();
