const mongoose = require('mongoose');

/**
 * Validate parcel booking fields before any database call.
 */
function validateParcel(req, res, next) {
  const { originHubId, destinationCity, weightKg, serviceType } = req.body;

  if (!originHubId || !mongoose.Types.ObjectId.isValid(originHubId)) {
    return res.status(400).json({
      success: false,
      message: 'A valid originHubId is required.',
    });
  }

  if (typeof destinationCity !== 'string' || destinationCity.trim().length === 0) {
    return res.status(400).json({
      success: false,
      message: 'destinationCity is required and must be a non-empty string.',
    });
  }

  const numericWeight = Number(weightKg);
  if (
    weightKg === undefined ||
    weightKg === null ||
    weightKg === '' ||
    !Number.isFinite(numericWeight) ||
    numericWeight < 0.1 ||
    numericWeight > 30
  ) {
    return res.status(400).json({
      success: false,
      message: 'weightKg must be a number between 0.1 and 30.',
    });
  }

  if (serviceType !== 'standard' && serviceType !== 'express') {
    return res.status(400).json({
      success: false,
      message: 'serviceType must be either standard or express.',
    });
  }

  return next();
}

module.exports = validateParcel;
