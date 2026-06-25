const OrderModel = require("../model/orderModel");

class OwnerOrderController {
  // Get incoming orders for owner's restaurants
  async getIncomingOrders(req, res) {
    try {
      const orders = await OrderModel.find({ owner: req.user._id })
        .populate("restaurant", "name address")
        .populate("customer", "name email")
        .populate("items.foodItem", "name price");

      return res.status(200).json({
        status: true,
        count: orders.length,
        data: orders,
      });
    } catch (error) {
      console.error("Get Incoming Orders Error:", error);
      return res.status(500).json({
        status: false,
        message: "Internal server error",
      });
    }
  }

  // Update order status
  async updateOrderStatus(req, res) {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const allowedStatuses = ["Preparing", "Out for delivery", "Delivered"];
      if (!status || !allowedStatuses.includes(status)) {
        return res.status(400).json({
          status: false,
          message: `Invalid or missing status. Status must be one of: ${allowedStatuses.join(", ")}`,
        });
      }

      const order = await OrderModel.findById(id);
      if (!order) {
        return res.status(404).json({
          status: false,
          message: "Order not found",
        });
      }

      // Ensure the logged-in owner owns the restaurant processing this order
      if (order.owner.toString() !== req.user._id.toString()) {
        return res.status(403).json({
          status: false,
          message: "Access denied: You are not authorized to update this order's status",
        });
      }

      order.status = status;
      await order.save();

      return res.status(200).json({
        status: true,
        message: `Order status updated to: ${status}`,
        data: order,
      });
    } catch (error) {
      console.error("Update Order Status Error:", error);
      return res.status(500).json({
        status: false,
        message: "Internal server error",
      });
    }
  }
}

module.exports = new OwnerOrderController();
