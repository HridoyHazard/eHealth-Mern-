import asyncHandler from "../middleware/asyncHandler.js";
import RequestBlood from "../models/requestModel.js";

// @desc    Create new blood request
// @route   POST /api/requests
// @access  Private
const addRequestDonor = asyncHandler(async (req, res) => {
  const { requestItems } = req.body;

  if (!Array.isArray(requestItems) || requestItems.length === 0) {
    res.status(400);
    throw new Error("No blood request items provided");
  }

  const items = requestItems.map((x) => ({
    name: String(x.name || "").trim(),
    age: String(x.age || "").trim(),
    date: x.date,
    group: String(x.group || "").trim(),
    contact: String(x.contact || "").trim(),
    unit: Number(x.unit) || 0,
    hospital: String(x.hospital || "").trim(),
  }));

  const missing = items.some(
    (i) => !i.name || !i.age || !i.date || !i.group || !i.contact || !i.unit || !i.hospital
  );
  if (missing) {
    res.status(400);
    throw new Error("Please fill in all blood request fields");
  }

  const request = new RequestBlood({
    requestItems: items,
    user: req.user._id,
  });
  const createdRequest = await request.save();
  res.status(201).json(createdRequest);
});

// @desc    Attach an available donor number to a request
// @route   POST /api/requests/available
// @access  Private/Admin
const availableDonor = asyncHandler(async (req, res) => {
  const number = String(req.body.availableDonor || "").trim();
  const { id } = req.body;

  if (!number || !id) {
    res.status(400);
    throw new Error("Donor number and request id are required");
  }

  const request = await RequestBlood.findByIdAndUpdate(
    id,
    { $push: { availableDonor: { number } } },
    { new: true }
  );

  if (!request) {
    res.status(404);
    throw new Error("Request not found");
  }
  res.status(201).json(request);
});

// @desc    Get logged in user's requests
// @route   GET /api/requests/mine
// @access  Private
const getMyRequests = asyncHandler(async (req, res) => {
  const requests = await RequestBlood.find({ user: req.user._id }).sort({
    createdAt: -1,
  });
  res.status(200).json(requests);
});

// @desc    Get request by ID (owner or admin)
// @route   GET /api/requests/:id
// @access  Private
const getRequestById = asyncHandler(async (req, res) => {
  const request = await RequestBlood.findById(req.params.id).populate(
    "user",
    "name email"
  );

  if (!request) {
    res.status(404);
    throw new Error("Request not found");
  }

  const ownerId = request.user?._id || request.user;
  if (!req.user.isAdmin && String(ownerId) !== String(req.user._id)) {
    res.status(403);
    throw new Error("Not authorized to view this request");
  }

  res.status(200).json(request);
});

// @desc    Approve a blood request
// @route   PUT /api/requests/:id/approve
// @access  Private/Admin
const updateRequestToApproved = asyncHandler(async (req, res) => {
  const request = await RequestBlood.findById(req.params.id);

  if (!request) {
    res.status(404);
    throw new Error("Request not found");
  }

  request.isApproved = true;
  request.ApprovedAt = Date.now();
  const updatedRequest = await request.save();
  res.json(updatedRequest);
});

// @desc    Get all blood requests
// @route   GET /api/requests
// @access  Private/Admin
const getRequests = asyncHandler(async (req, res) => {
  const requests = await RequestBlood.find({})
    .populate("user", "name email")
    .sort({ createdAt: -1 });
  res.json(requests);
});

export {
  addRequestDonor,
  getMyRequests,
  getRequestById,
  getRequests,
  updateRequestToApproved,
  availableDonor,
};
