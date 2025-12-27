import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import cron from 'node-cron';
import multer from 'multer'; // New
import path from 'path';   // New
import fs from 'fs';       // New
import complaintRoutes from './src/routes/complaint.routes.js';
import Complaint from './src/models/Complaint.js';

dotenv.config();
const app = express();

// --- 1. FILE STORAGE CONFIGURATION ---
// Ensure 'uploads' directory exists
const uploadDir = 'uploads';
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        // Unique name: timestamp + original extension
        cb(null, Date.now() + path.extname(file.originalname));
    }
});

const upload = multer({ 
    storage,
    limits: { fileSize: 5 * 1024 * 1024 } // Strict 5MB limit
});

// --- 2. MIDDLEWARE ---
app.use(cors());
app.use(express.json());
// Make the uploads folder public so the frontend can display images
app.use('/uploads', express.static('uploads'));

// --- 3. ROUTES ---
// We pass 'upload' to the routes if needed, or handle it inside the router
app.use('/api/complaints', complaintRoutes);

/**
 * NOTE: Ensure your /submit route in complaint.routes.js uses:
 * router.post('/submit', upload.single('image'), controller.submitComplaint);
 */

// --- 4. CRON JOB (PRESERVED) ---
cron.schedule('0 * * * *', async () => {
    try {
        const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
        const result = await Complaint.updateMany(
            { 
                createdAt: { $lt: oneDayAgo }, 
                status: "Pending", 
                priorityScore: { $lt: 100 } 
            },
            [
                {
                    $set: {
                        priorityScore: {
                            $min: [100, { $add: ["$priorityScore", 10] }]
                        }
                    }
                }
            ]
        );

        if (result.modifiedCount > 0) {
            console.log(`⏰ Time-Escalation: Boosted priority for ${result.modifiedCount} issues.`);
        }
    } catch (err) {
        console.error("❌ Cron Job Error:", err);
    }
});

// Database Connection & Server Start
mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        console.log("✅ DB Connected");
        const PORT = process.env.PORT || 5000;
        app.listen(PORT, () => console.log(`🚀 Server running at ${PORT}`));
    })
    .catch((err) => console.error("❌ DB Connection Failed:", err));