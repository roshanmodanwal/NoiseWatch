import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 80
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  passwordHash: {
    type: String,
    required: true,
    select: false
  },
  role: {
    type: String,
    enum: ['user', 'admin', 'operator'],
    default: 'user'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  preferences: {
    threshold: { type: Number, default: 21, min: 20, max: 120 },
    notifications: { type: Boolean, default: true },
    dark: { type: Boolean, default: false },
    workspaceName: { type: String, default: 'City monitoring project' }
  }
}, { timestamps: true });

export default mongoose.model('User', userSchema);
