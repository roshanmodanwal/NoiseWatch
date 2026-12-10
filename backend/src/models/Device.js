import mongoose from 'mongoose';

const deviceSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  deviceCode: { type: String, required: true, trim: true },
  type: { type: String, enum: ['Browser','IoT sensor','External meter'], default: 'Browser' },
  status: { type: String, enum: ['Ready','Offline','Planned'], default: 'Ready' },
  lastSeenAt: Date,
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });
deviceSchema.index({ createdBy: 1, deviceCode: 1 }, { unique: true });
export default mongoose.model('Device', deviceSchema);
