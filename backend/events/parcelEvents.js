const EventEmitter = require('events');

/**
 * Custom EventEmitter for SwiftParcel domain events.
 */
class ParcelEventEmitter extends EventEmitter {}

const parcelEvents = new ParcelEventEmitter();

module.exports = parcelEvents;
