const Parcel = require('../models/Parcel');
const Hub = require('../models/Hub');
const Customer = require('../models/Customer');
const parcelEvents = require('../events/parcelEvents');

const NEXT_STATUS = {
  booked: 'in-transit',
  'in-transit': 'out-for-delivery',
  'out-for-delivery': 'delivered',
};

function calculateCharge(weightKg, serviceType) {
  const serviceMultiplier = serviceType === 'express' ? 1.5 : 1;
  return Math.round((50 + 20 * weightKg) * serviceMultiplier);
}

function generateTrackingId() {
  const randomDigits = Math.floor(100 + Math.random() * 900);
  return `SP${Date.now()}${randomDigits}`;
}

/**
 * POST /api/v1/parcels
 * Customer-only endpoint to book a parcel.
 */
async function createParcel(req, res, next) {
  try {
    const { originHubId, destinationCity, weightKg, serviceType } = req.body;

    const hub = await Hub.findById(originHubId);
    if (!hub) {
      return res.status(400).json({
        success: false,
        message: 'Origin hub not found.',
      });
    }

    if (!hub.isOperational) {
      return res.status(400).json({
        success: false,
        message: 'Selected origin hub is currently non-operational.',
      });
    }

    const customer = await Customer.findById(req.user.id);
    if (!customer) {
      return res.status(401).json({
        success: false,
        message: 'Authenticated customer account not found.',
      });
    }

    const numericWeight = Number(weightKg);
    const charge = calculateCharge(numericWeight, serviceType);

    const parcel = await Parcel.create({
      trackingId: generateTrackingId(),
      customerId: req.user.id,
      originHubId: hub._id,
      destinationCity: destinationCity.trim(),
      weightKg: numericWeight,
      serviceType,
      charge,
      status: 'booked',
    });

    await parcel.populate('originHubId', 'name city');

    parcelEvents.emit('parcel-booked', {
      trackingId: parcel.trackingId,
      destinationCity: parcel.destinationCity,
      customerEmail: customer.email,
    });

    return res.status(201).json({
      success: true,
      data: parcel,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/v1/parcels/my
 * Customer-only endpoint returning parcels for authenticated customer, newest first.
 */
async function getMyParcels(req, res, next) {
  try {
    const parcels = await Parcel.find({ customerId: req.user.id })
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city');

    return res.status(200).json({
      success: true,
      data: parcels,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/v1/parcels/:id/cancel
 * Owner-only endpoint to cancel a booked parcel.
 */
async function cancelParcel(req, res, next) {
  try {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found.',
      });
    }

    if (parcel.customerId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only cancel your own parcels.',
      });
    }

    if (parcel.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel parcel in '${parcel.status}' status. Only 'booked' parcels can be cancelled.`,
      });
    }

    parcel.status = 'cancelled';
    await parcel.save();
    await parcel.populate('originHubId', 'name city');

    return res.status(200).json({
      success: true,
      data: parcel,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/v1/parcels/:id/status
 * Agent-only endpoint enforcing forward-only status transitions.
 */
async function updateParcelStatus(req, res, next) {
  try {
    const { status: targetStatus } = req.body;
    if (!targetStatus) {
      return res.status(400).json({
        success: false,
        message: 'Target status is required.',
      });
    }

    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found.',
      });
    }

    const allowedNext = NEXT_STATUS[parcel.status];
    if (!allowedNext) {
      return res.status(400).json({
        success: false,
        message: `Parcels with status '${parcel.status}' cannot be updated further.`,
      });
    }

    if (targetStatus !== allowedNext) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from '${parcel.status}' to '${targetStatus}'. Next allowed status is '${allowedNext}'.`,
      });
    }

    parcel.status = targetStatus;
    await parcel.save();
    await parcel.populate('originHubId', 'name city');

    return res.status(200).json({
      success: true,
      data: parcel,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createParcel,
  getMyParcels,
  cancelParcel,
  updateParcelStatus,
};
