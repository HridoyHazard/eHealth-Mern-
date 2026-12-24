import asyncHandler from "../middleware/asyncHandler.js";
import Order from "../models/orderModel.js";

const listOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ org: req.org._id })
    .populate("user", "name email")
    .sort({ createdAt: -1 });
  res.json(orders);
});

const getOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, org: req.org._id }).populate(
    "user",
    "name email"
  );
  if (!order) {
    res.status(404);
    throw new Error("Order not found");
  }
  res.json(order);
});

const deliverOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, org: req.org._id });
  if (!order) {
    res.status(404);
    throw new Error("Order not found");
  }
  order.isDelivered = true;
  order.deliveredAt = new Date();
  const updated = await order.save();
  res.json(updated);
});

export { listOrders, getOrder, deliverOrder };
