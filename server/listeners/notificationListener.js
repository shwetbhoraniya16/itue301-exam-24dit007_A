const parcelEvents = require('../events/parcelEvents');

let registered = false;

/**
 * Simulate sending an asynchronous SMS notification taking 2 seconds.
 */
function simulateSmsNotification({ trackingId, destinationCity, customerEmail }) {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(
        `SMS sent to ${customerEmail} for parcel ${trackingId} bound for ${destinationCity}`
      );
    }, 2000);
  });
}

/**
 * Register parcel event listeners once at server startup.
 */
function registerNotificationListener() {
  if (registered) return;
  registered = true;

  parcelEvents.on('parcel-booked', async (payload) => {
    try {
      const startTime = new Date().toISOString();
      console.log(
        `[NOTIFY] start ${startTime} trackingId=${payload.trackingId} destination=${payload.destinationCity} email=${payload.customerEmail}`
      );

      await simulateSmsNotification(payload);

      const doneTime = new Date().toISOString();
      console.log(
        `[NOTIFY] done ${doneTime} trackingId=${payload.trackingId} email=${payload.customerEmail}`
      );
    } catch (err) {
      console.error('[NOTIFY] error:', err.message);
    }
  });
}

module.exports = registerNotificationListener;
