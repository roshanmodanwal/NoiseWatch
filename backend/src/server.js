import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import authRoutes from './routes/auth.js';
import resourceRoutes from './routes/resources.js';

const app = express();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again after 15 minutes.'
  }
});
app.use(helmet());
const allowedOrigins=(process.env.CLIENT_ORIGIN||'http://localhost:5173').split(',').map(v=>v.trim());
app.use(cors({origin(origin,callback){if(!origin||allowedOrigins.includes(origin))return callback(null,true);callback(new Error('Origin is not allowed by CORS.'));},credentials:true}));
app.use(express.json({limit:'1mb'}));
app.use(rateLimit({windowMs:15*60*1000,limit:300,standardHeaders:'draft-7',legacyHeaders:false}));
app.get('/api/health',(_req,res)=>res.json({success:true,status:'ok',database:mongoose.connection.readyState===1?'connected':'disconnected',service:'NoiseWatch API'}));
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api',resourceRoutes);
app.use((req,res)=>res.status(404).json({success:false,message:`Route not found: ${req.method} ${req.originalUrl}`}));
app.use((err,_req,res,_next)=>{const status=err.statusCode|| (err.code===11000?409:500);const message=err.code===11000?'A record with this value already exists.':(status===500?'Internal server error.':err.message);if(status===500)console.error(err);res.status(status).json({success:false,message});});

const port=Number(process.env.PORT)||5000;
if(process.env.NODE_ENV!=='test'){
  connectDB().then(()=>app.listen(port,()=>console.log(`NoiseWatch API running on http://localhost:${port}`))).catch(err=>{console.error('Backend startup failed:',err.message);process.exit(1);});
}
export default app;
