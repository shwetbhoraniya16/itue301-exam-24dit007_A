const Hub = require('../models/Hub');
const cache = require('../config/cache');

const HUBS_CACHE_KEY = 'hubs:all';

/**
 * GET /api/v1/hubs
 * Public endpoint with 60s node-cache and X-Cache header.
 */
async function getHubs(req, res, next) {
  try {
    const cachedHubs = cache.get(HUBS_CACHE_KEY);

    if (cachedHubs !== undefined) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        data: cachedHubs,
      });
    }

    const hubs = await Hub.find().sort({ name: 1 }).lean();
    cache.set(HUBS_CACHE_KEY, hubs, 60);

    res.set('X-Cache', 'MISS');
    return res.status(200).json({
      success: true,
      data: hubs,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/v1/hubs/:id
 * Agent-only endpoint to update hub fields and invalidate cache.
 */
async function updateHub(req, res, next) {
  try {
    const allowedFields = ['name', 'city', 'pincode', 'isOperational'];
    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid hub update fields provided.',
      });
    }

    const hub = await Hub.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    if (!hub) {
      return res.status(404).json({
        success: false,
        message: 'Hub not found.',
      });
    }

    cache.del(HUBS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      data: hub,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getHubs, updateHub };
