import mongoose from 'mongoose';

const locationSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  type: { type: String, enum: ['Residential','Commercial','Educational','Transport','Industrial','Sensitive','Other'], default: 'Residential' },
  status: { type: String, enum: ['Active','Inactive'], default: 'Active' },
  address: { type: String, trim: true, default: '' },
  latitude: Number,
  longitude: Number,
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });
locationSchema.index({ createdBy: 1, name: 1 }, { unique: true });
export default mongoose.model('Location', locationSchema);
