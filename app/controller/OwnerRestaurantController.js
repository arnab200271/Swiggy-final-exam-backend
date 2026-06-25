const RestaurantModel = require("../model/restruranModel");
const cloudinary = require("../utils/Cloudinery.config");

class OwnerRestaurantController {
  // Create a new restaurant
  async createRestaurant(req, res) {
    try {
      const { name, description, address, cuisine } = req.body;

      if (!name || !address || !cuisine) {
        return res.status(400).json({
          status: false,
          message: "Name, address, and cuisine are required",
        });
      }

      let image_url = "";
      let public_id = "";

      if (req.file) {
        // Since we are using multer-storage-cloudinary, the file is already uploaded to Cloudinary!
        // The path in req.file.path or req.file.secure_url contains the cloudinary URL.
        // Let's check how Multer upload is implemented in Cloudinery.upload.js.
        // If storage is CloudinaryStorage, req.file.path is the URL, and req.file.filename is the public_id.
        image_url = req.file.path || req.file.secure_url;
        public_id = req.file.filename;
      }

      // Convert cuisine to array if it is a string (e.g. from multipart form)
      let cuisineArray = [];
      if (typeof cuisine === "string") {
        cuisineArray = cuisine.split(",").map((c) => c.trim());
      } else if (Array.isArray(cuisine)) {
        cuisineArray = cuisine;
      }

      const restaurant = new RestaurantModel({
        name,
        description,
        address,
        cuisine: cuisineArray,
        image: image_url,
        public_Id: public_id,
        owner: req.user._id,
      });

      await restaurant.save();

      return res.status(201).json({
        status: true,
        message: "Restaurant created successfully",
        data: restaurant,
      });
    } catch (error) {
      console.error("Create Restaurant Error:", error);
      return res.status(500).json({
        status: false,
        message: "Internal server error",
      });
    }
  }

  // Update restaurant details
  async updateRestaurant(req, res) {
    try {
      const { id } = req.params;
      const { name, description, address, cuisine } = req.body;

      const restaurant = await RestaurantModel.findById(id);
      if (!restaurant) {
        return res.status(404).json({
          status: false,
          message: "Restaurant not found",
        });
      }

      // Ensure the logged-in owner is the owner of this restaurant
      if (restaurant.owner.toString() !== req.user._id.toString()) {
        return res.status(403).json({
          status: false,
          message: "Access denied: You are not the owner of this restaurant",
        });
      }

      // If there's a new image upload
      if (req.file) {
        // Optional: Destroy old image on Cloudinary
        if (restaurant.public_Id) {
          try {
            await cloudinary.uploader.destroy(restaurant.public_Id);
          } catch (destroyErr) {
            console.error("Failed to delete old image from Cloudinary:", destroyErr);
          }
        }
        restaurant.image = req.file.path || req.file.secure_url;
        restaurant.public_Id = req.file.filename;
      }

      if (name) restaurant.name = name;
      if (description) restaurant.description = description;
      if (address) restaurant.address = address;
      
      if (cuisine) {
        if (typeof cuisine === "string") {
          restaurant.cuisine = cuisine.split(",").map((c) => c.trim());
        } else if (Array.isArray(cuisine)) {
          restaurant.cuisine = cuisine;
        }
      }

      await restaurant.save();

      return res.status(200).json({
        status: true,
        message: "Restaurant details updated successfully",
        data: restaurant,
      });
    } catch (error) {
      console.error("Update Restaurant Error:", error);
      return res.status(500).json({
        status: false,
        message: "Internal server error",
      });
    }
  }

  // Get all restaurants belonging to the owner
  async getMyRestaurants(req, res) {
    try {
      const restaurants = await RestaurantModel.find({ owner: req.user._id });
      return res.status(200).json({
        status: true,
        count: restaurants.length,
        data: restaurants,
      });
    } catch (error) {
      console.error("Get My Restaurants Error:", error);
      return res.status(500).json({
        status: false,
        message: "Internal server error",
      });
    }
  }
}

module.exports = new OwnerRestaurantController();
