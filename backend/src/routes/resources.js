import User from '../models/User.js';
import { Router } from 'express';
import Location from '../models/Location.js';
import Device from '../models/Device.js';
import Reading from '../models/Reading.js';
import Alert from '../models/Alert.js';
import { protect } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';

const router = Router();
router.use(protect);

// Locations
router.get('/locations', asyncHandler(async (req,res) => res.json({success:true,data:await Location.find({createdBy:req.user.id}).sort({createdAt:-1})})));
router.post('/locations', asyncHandler(async (req,res) => {
  const {name,type,address,latitude,longitude}=req.body;
  if(!name?.trim()) throw new AppError(400,'Location name is required.');
  const data=await Location.create({name,type,address,latitude,longitude,createdBy:req.user.id});
  res.status(201).json({success:true,data});
}));
router.patch('/locations/:id', asyncHandler(async (req, res) => {
  const allowedFields = [
    'name',
    'type',
    'address',
    'latitude',
    'longitude',
    'status'
  ];

  const updates = Object.fromEntries(
    Object.entries(req.body).filter(([key]) =>
      allowedFields.includes(key)
    )
  );

  if (Object.keys(updates).length === 0) {
    throw new AppError(400, 'No valid fields provided.');
  }

  if ('name' in updates && !updates.name?.trim()) {
    throw new AppError(400, 'Location name cannot be empty.');
  }

  const data = await Location.findOneAndUpdate(
    { _id: req.params.id, createdBy: req.user.id },
    { $set: updates },
    { returnDocument: 'after', runValidators: true }
  );

  if (!data) {
    throw new AppError(404, 'Location not found.');
  }

  res.json({ success: true, data });
}));
router.delete('/locations/:id', asyncHandler(async (req,res) => {
  const data=await Location.findOneAndDelete({_id:req.params.id,createdBy:req.user.id});
  if(!data) throw new AppError(404,'Location not found.'); res.json({success:true,message:'Location deleted.'});
}));

// Devices
router.get('/devices', asyncHandler(async (req,res)=>res.json({success:true,data:await Device.find({createdBy:req.user.id}).sort({createdAt:-1})})));
router.post('/devices', asyncHandler(async (req,res)=>{
  const {name,deviceCode,type,status}=req.body;
  if(!name?.trim()||!deviceCode?.trim()) throw new AppError(400,'Device name and device code are required.');
  const data=await Device.create({name,deviceCode,type,status,createdBy:req.user.id}); res.status(201).json({success:true,data});
}));
router.patch('/devices/:id', asyncHandler(async (req, res) => {
  const allowedFields = [
    'name',
    'deviceCode',
    'type',
    'status',
    'lastSeenAt'
  ];

  const updates = Object.fromEntries(
    Object.entries(req.body).filter(([key]) =>
      allowedFields.includes(key)
    )
  );

  if (Object.keys(updates).length === 0) {
    throw new AppError(400, 'No valid fields provided.');
  }

  if ('name' in updates && !updates.name?.trim()) {
    throw new AppError(400, 'Device name cannot be empty.');
  }

  if ('deviceCode' in updates && !updates.deviceCode?.trim()) {
    throw new AppError(400, 'Device code cannot be empty.');
  }

  const data = await Device.findOneAndUpdate(
    { _id: req.params.id, createdBy: req.user.id },
    { $set: updates },
    { returnDocument: 'after', runValidators: true }
  );

  if (!data) {
    throw new AppError(404, 'Device not found.');
  }

  res.json({ success: true, data });
}));
router.delete('/devices/:id', asyncHandler(async(req,res)=>{
  const data=await Device.findOneAndDelete({_id:req.params.id,createdBy:req.user.id});
  if(!data) throw new AppError(404,'Device not found.'); res.json({success:true,message:'Device deleted.'});
}));

// Readings and threshold-based alert generation. Browser microphone readings remain uncalibrated estimates.
router.get('/readings', asyncHandler(async(req,res)=>{
  const limit=Math.min(Math.max(Number(req.query.limit)||100,1),500);
  const filter={createdBy:req.user.id};
  if(req.query.from||req.query.to){filter.recordedAt={};if(req.query.from)filter.recordedAt.$gte=new Date(req.query.from);if(req.query.to)filter.recordedAt.$lte=new Date(req.query.to);}
  const data=await Reading.find(filter).sort({recordedAt:-1}).limit(limit);res.json({success:true,data});
}));
router.post('/readings', asyncHandler(async(req,res)=>{
  const {place,area,value,source,deviceId,location,latitude,longitude}=req.body;
  if(!place?.trim()||!Number.isFinite(Number(value))||Number(value)<0||Number(value)>200) throw new AppError(400,'A place and valid numeric reading (0–200) are required.');
  const reading=await Reading.create({place,area,value:Number(value),source,deviceId,location,latitude,longitude,createdBy:req.user.id});
  let alert=null;
  const user = await User.findById(req.user.id);
const limit = user?.preferences?.threshold ?? 21;
  if(Number(value)>=limit){alert=await Alert.create({title:'Noise threshold exceeded',place,level:Number(value),threshold:limit,kind:Number(value)>=limit+15?'critical':'warning',reading:reading.id,createdBy:req.user.id});}
  res.status(201).json({success:true,data:reading,alert});
}));


// Settings
router.get('/settings', asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);

  if (!user) throw new AppError(404, 'User not found.');

  res.json({
    success: true,
    data: {
      profileName: user.name,
      threshold: user.preferences?.threshold ?? 21,
      notifications: user.preferences?.notifications ?? true,
      dark: user.preferences?.dark ?? false,
      workspaceName: user.preferences?.workspaceName ?? 'City monitoring project'
    }
  });
}));

router.put('/settings', asyncHandler(async (req, res) => {
  const { profileName, workspaceName, threshold, notifications, dark } = req.body;
  const updates = {};

  if (profileName !== undefined) {
    if (typeof profileName !== 'string' || !profileName.trim()) {
      throw new AppError(400, 'Valid profile name is required.');
    }
    updates.name = profileName.trim();
  }

  if (workspaceName !== undefined) {
    if (typeof workspaceName !== 'string' || !workspaceName.trim()) {
      throw new AppError(400, 'Valid workspace name is required.');
    }
    updates['preferences.workspaceName'] = workspaceName.trim();
  }

  if (threshold !== undefined) {
    const value = Number(threshold);
    if (!Number.isFinite(value) || value < 20 || value > 120) {
      throw new AppError(400, 'Threshold must be between 20 and 120.');
    }
    updates['preferences.threshold'] = value;
  }

  if (notifications !== undefined) {
    if (typeof notifications !== 'boolean') {
      throw new AppError(400, 'Notifications must be true or false.');
    }
    updates['preferences.notifications'] = notifications;
  }

  if (dark !== undefined) {
    if (typeof dark !== 'boolean') {
      throw new AppError(400, 'Appearance must be true or false.');
    }
    updates['preferences.dark'] = dark;
  }

  const user = await User.findByIdAndUpdate(
    req.user.id,
    { $set: updates },
    { returnDocument: 'after', runValidators: true }
  );

  if (!user) throw new AppError(404, 'User not found.');

  res.json({
    success: true,
    message: 'Settings saved successfully.',
    data: {
      profileName: user.name,
      threshold: user.preferences?.threshold ?? 21,
      notifications: user.preferences?.notifications ?? true,
      dark: user.preferences?.dark ?? false,
      workspaceName: user.preferences?.workspaceName ?? 'City monitoring project'
    }
  });
}));

// Alerts
router.get('/alerts', asyncHandler(async(req,res)=>res.json({success:true,data:await Alert.find({createdBy:req.user.id}).sort({createdAt:-1})})));
router.patch('/alerts/:id/read', asyncHandler(async(req,res)=>{
  const data=await Alert.findOneAndUpdate({_id:req.params.id,createdBy:req.user.id},{$set:{read:true}},{new:true});
  if(!data) throw new AppError(404,'Alert not found.');res.json({success:true,data});
}));
router.patch('/alerts/read-all', asyncHandler(async(req,res)=>{
  const result=await Alert.updateMany({createdBy:req.user.id,read:false},{$set:{read:true}});res.json({success:true,modified:result.modifiedCount});
}));
router.get('/dashboard/summary', asyncHandler(async(req,res)=>{
  const [readingCount,locationCount,deviceCount,unreadAlerts,latest]=await Promise.all([
    Reading.countDocuments({createdBy:req.user.id}),Location.countDocuments({createdBy:req.user.id}),Device.countDocuments({createdBy:req.user.id}),Alert.countDocuments({createdBy:req.user.id,read:false}),Reading.findOne({createdBy:req.user.id}).sort({recordedAt:-1})
  ]);
  res.json({success:true,data:{readingCount,locationCount,deviceCount,unreadAlerts,latestReading:latest}});
}));
export default router;
