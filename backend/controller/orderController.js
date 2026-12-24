import asyncHandler from "../middleware/asyncHandler.js";
import Medicine from "../models/medModel.js";
import Order from "../models/orderModel.js";
import Organization from "../models/orgModel.js";
import { isOrgActive } from "../config/plans.js";
import axios from "axios";
import { v4 as uuidv4 } from "uuid";

const round2 = (n) => Math.round(n * 100) / 100;

// @desc    Create new order
// @route   POST /api/orders
// @access  Private
const addOrderItems = asyncHandler(async (req, res) => {
  const { orderItems, shippingAddress, paymentMethod, promo } = req.body;

  if (!Array.isArray(orderItems) || orderItems.length === 0) {
    res.status(400);
    throw new Error("No order items");
  }

  const required = ["name", "address", "city", "postalCode", "contact"];
  if (!shippingAddress || required.some((k) => !String(shippingAddress[k] || "").trim())) {
    res.status(400);
    throw new Error("Please provide a complete shipping address");
  }
  if (!paymentMethod) {
    res.status(400);
    throw new Error("Please select a payment method");
  }

  // Never trust client-supplied prices — recompute everything from the database.
  const ids = orderItems.map((x) => x._id || x.med);
  const medicines = await Medicine.find({ _id: { $in: ids } });
  const medMap = new Map(medicines.map((m) => [String(m._id), m]));

  const items = [];
  let orderOrg = null;
  for (const item of orderItems) {
    const med = medMap.get(String(item._id || item.med));
    if (!med) {
      res.status(404);
      throw new Error("One of the medicines in your cart no longer exists");
    }
    const medOrg = String(med.org);
    if (orderOrg && orderOrg !== medOrg) {
      res.status(400);
      throw new Error("All items in an order must come from the same pharmacy");
    }
    orderOrg = medOrg;
    const qty = Math.floor(Number(item.qty));
    if (!qty || qty < 1) {
      res.status(400);
      throw new Error(`Invalid quantity for ${med.name}`);
    }
    if (med.countInStock < qty) {
      res.status(400);
      throw new Error(`Only ${med.countInStock} unit(s) of ${med.name} left in stock`);
    }
    items.push({
      name: med.name,
      qty,
      image: med.image,
      price: med.price,
      med: med._id,
    });
  }

  const org = await Organization.findById(orderOrg);
  if (!org || !isOrgActive(org)) {
    res.status(400);
    throw new Error("This pharmacy is not accepting orders right now");
  }

  const itemsPrice = round2(
    items.reduce((acc, item) => acc + item.price * item.qty, 0)
  );
  const shippingPrice = itemsPrice > 2000 ? 120 : 60;
  const discount = promo === "NewUser" ? Math.min(100, itemsPrice) : 0;
  const totalPrice = round2(itemsPrice + shippingPrice - discount);

  // Decrement stock atomically per medicine.
  await Promise.all(
    items.map((item) =>
      Medicine.updateOne({ _id: item.med }, { $inc: { countInStock: -item.qty } })
    )
  );

  const order = new Order({
    orderItems: items,
    user: req.user._id,
    org: org._id,
    shippingAddress: {
      name: String(shippingAddress.name).trim(),
      address: String(shippingAddress.address).trim(),
      city: String(shippingAddress.city).trim(),
      postalCode: String(shippingAddress.postalCode).trim(),
      contact: String(shippingAddress.contact).trim(),
    },
    paymentMethod,
    itemsPrice,
    shippingPrice,
    totalPrice,
  });

  const createdOrder = await order.save();
  res.status(201).json(createdOrder);
});

// @desc    Get logged in user's orders
// @route   GET /api/orders/mine
// @access  Private
const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort({
    createdAt: -1,
  });
  res.status(200).json(orders);
});

// @desc    Get order by ID (owner or admin)
// @route   GET /api/orders/:id
// @access  Private
const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate(
    "user",
    "name email"
  );

  if (!order) {
    res.status(404);
    throw new Error("Order not found");
  }

  const ownerId = order.user?._id || order.user;
  if (!req.user.isAdmin && String(ownerId) !== String(req.user._id)) {
    res.status(403);
    throw new Error("Not authorized to view this order");
  }

  res.json(order);
});

// @desc    Update order to paid (PayPal)
// @route   PUT /api/orders/:id/pay
// @access  Private
const updateOrderToPaid = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);

  if (!order) {
    res.status(404);
    throw new Error("Order not found");
  }
  if (String(order.user) !== String(req.user._id) && !req.user.isAdmin) {
    res.status(403);
    throw new Error("Not authorized to pay for this order");
  }

  order.isPaid = true;
  order.paidAt = Date.now();
  order.paymentResult = {
    id: req.body?.id,
    status: req.body?.status,
    update_time: req.body?.update_time,
    email_address: req.body?.payer?.email_address,
  };

  const updatedOrder = await order.save();
  res.json(updatedOrder);
});

// @desc    Update order to delivered
// @route   PUT /api/orders/:id/deliver
// @access  Private/Admin
const updateOrderToDelivered = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);

  if (!order) {
    res.status(404);
    throw new Error("Order not found");
  }

  order.isDelivered = true;
  order.deliveredAt = Date.now();
  const updatedOrder = await order.save();
  res.json(updatedOrder);
});

// @desc    Get all orders
// @route   GET /api/orders
// @access  Private/Admin
const getOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({})
    .populate("user", "name email")
    .sort({ createdAt: -1 });
  res.json(orders);
});

// @desc    Start an AamarPay payment
// @route   POST /api/orders/:id/payment
// @access  Private
const MakePayment = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) {
    res.status(404);
    throw new Error("Order not found");
  }
  if (String(order.user) !== String(req.user._id) && !req.user.isAdmin) {
    res.status(403);
    throw new Error("Not authorized to pay for this order");
  }
  if (order.isPaid) {
    res.status(400);
    throw new Error("This order is already paid");
  }

  const {
    AAMARPAY_STORE_ID,
    AAMARPAY_SIGNATURE_KEY,
    AAMARPAY_SANDBOX,
    SERVER_URL,
  } = process.env;

  if (!AAMARPAY_STORE_ID || !AAMARPAY_SIGNATURE_KEY) {
    res.status(503);
    throw new Error("AamarPay is not configured on this server");
  }

  const serverUrl = (SERVER_URL || `http://localhost:${process.env.PORT || 5000}`).replace(/\/$/, "");
  const isSandbox = AAMARPAY_SANDBOX !== "false";
  const endpoint = isSandbox
    ? "https://sandbox.aamarpay.com/jsonpost.php"
    : "https://secure.aamarpay.com/jsonpost.php";

  const formData = {
    cus_name: order.shippingAddress.name,
    cus_email: req.user.email,
    cus_phone: order.shippingAddress.contact,
    amount: order.totalPrice,
    tran_id: uuidv4(),
    signature_key: AAMARPAY_SIGNATURE_KEY,
    store_id: AAMARPAY_STORE_ID,
    currency: "BDT",
    desc: order.orderItems[0]?.name || "eHealth order",
    cus_add1: order.shippingAddress.address,
    cus_add2: order.shippingAddress.city,
    cus_city: order.shippingAddress.city,
    cus_country: "Bangladesh",
    opt_a: String(order._id),
    success_url: `${serverUrl}/api/orders/callback`,
    fail_url: `${serverUrl}/api/orders/callback`,
    cancel_url: `${serverUrl}/api/orders/callback`,
    type: "json",
  };

  const { data } = await axios.post(endpoint, formData);

  if (data.result !== "true") {
    res.status(502);
    const reason = data.reason || data.message || "Payment gateway rejected the request";
    throw new Error(reason);
  }

  res.json(data);
});

// @desc    AamarPay callback
// @route   POST /api/orders/callback
// @access  Public (called by the payment gateway)
const callback = asyncHandler(async (req, res) => {
  const { pay_status, cus_name, cus_phone, currency, pay_time, amount, opt_a } =
    req.body || {};

  const order = await Order.findById(opt_a);

  if (!order) {
    res.status(404);
    throw new Error("Order not found");
  }

  if (pay_status === "Successful" && Number(amount) >= Number(order.totalPrice)) {
    order.isPaid = true;
    order.paidAt = Date.now();
    order.paymentResult = {
      id: req.body?.mer_txnid,
      status: pay_status,
      update_time: pay_time,
      email_address: req.body?.cus_email,
    };
    await order.save();
  }

  const baseUrl = (process.env.CLIENT_URL || "http://localhost:3000").replace(/\/$/, "");
  const params = new URLSearchParams({
    cus_name: cus_name || "",
    pay_time: pay_time || "",
    amount: amount || "",
    pay_status: pay_status || "",
    cus_phone: cus_phone || "",
    currency: currency || "",
    opt_a: opt_a || "",
  });
  res.redirect(303, `${baseUrl}/success?${params.toString()}`);
});

export {
  addOrderItems,
  getMyOrders,
  MakePayment,
  callback,
  getOrderById,
  updateOrderToPaid,
  updateOrderToDelivered,
  getOrders,
};
