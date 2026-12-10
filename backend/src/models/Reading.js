import mongoose from 'mongoose';

const readingSchema = new mongoose.Schema({
  place: { type: String, required: true, trim: true },
  area: { type: String, default: 'Unspecified' },
  value: { type: Number, required: true, min: 0, max: 200 },
  unit: { type: String, default: 'relative-estimate' },
  source: { type: String, enum: ['browser-microphone', 'iot-device', 'manual'], default: 'browser-microphone' },
  deviceId: { type: String, default: null },
  location: { type: mongoose.Schema.Types.ObjectId, ref: 'Location', default: null },
  latitude: Number,
  longitude: Number,
  recordedAt: { type: Date, default: Date.now, index: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

readingSchema.index({ createdBy: 1, recordedAt: -1 });
export default mongoose.model('Reading', readingSchema);
