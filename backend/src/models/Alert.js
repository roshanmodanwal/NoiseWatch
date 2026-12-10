import mongoose from 'mongoose';

const alertSchema = new mongoose.Schema({
  title: { type: String, required: true },
  place: { type: String, required: true },
  level: { type: Number, required: true },
  threshold: { type: Number, required: true },
  kind: { type: String, enum: ['warning','critical','info'], default: 'warning' },
  read: { type: Boolean, default: false },
  reading: { type: mongoose.Schema.Types.ObjectId, ref: 'Reading', default: null },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });
alertSchema.index({ createdBy: 1, createdAt: -1 });
export default mongoose.model('Alert', alertSchema);
