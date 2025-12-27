import express from 'express';
import multer from 'multer';
import path from 'path';
import Sentiment from 'sentiment'; // New AI Dependency
import Complaint from '../models/complaint.js';
import Admin from '../models/admin.model.js'; 

const router = express.Router();
const sentimentAnalyzer = new Sentiment();

// --- MULTER CONFIGURATION ---
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});

const upload = multer({ 
    storage,
    limits: { fileSize: 5 * 1024 * 1024 } 
});

// Helper to get or create admin settings
const getAdminSettings = async () => {
    let settings = await Admin.findOne();
    if (!settings) settings = await Admin.create({ password: "admin123" });
    return settings;
};

// 1. SECURE LOGIN & 2. CHANGE PASSWORD (Unchanged)
router.post("/admin-login", async (req, res) => {
    const { password } = req.body;
    const settings = await getAdminSettings();
    if (password === settings.password) res.json({ success: true });
    else res.status(401).json({ success: false, message: "Invalid credentials" });
});

router.put("/change-password", async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    const settings = await getAdminSettings();
    if (currentPassword !== settings.password) return res.status(401).json({ message: "Current password incorrect" });
    settings.password = newPassword;
    await settings.save();
    res.json({ message: "Password updated!" });
});

// 3. STATS & 4. GET ALL (Unchanged)
router.get("/stats", async (req, res) => {
    try {
        const stats = await Complaint.aggregate([
            { $match: { status: "Pending" } },
            { $group: { _id: { location: "$location", category: "$category" }, count: { $sum: 1 } } }
        ]);
        res.json(stats);
    } catch (error) { res.status(500).json({ error: error.message }); }
});

router.get("/all", async (req, res) => {
    try {
        const complaints = await Complaint.find();
        res.json(complaints);
    } catch (error) { res.status(500).json({ error: error.message }); }
});

// 5. SUBMIT WITH AI ANALYSIS, IMAGE, GROUPING & ESCALATION
router.post("/submit", upload.single('image'), async (req, res) => {
    try {
        const studentDetails = typeof req.body.studentDetails === 'string' 
            ? JSON.parse(req.body.studentDetails) 
            : req.body.studentDetails;

        const { group, location, category, subCategory, description } = req.body;
        const imagePath = req.file ? `/uploads/${req.file.filename}` : null;

        // --- 🧠 AI ENGINE: SENTIMENT & SAFETY SCAN ---
        const sentimentResult = sentimentAnalyzer.analyze(description);
        const dangerKeywords = ['fire', 'shock', 'wire', 'exposed', 'smoke', 'blood', 'danger', 'emergency', 'broken glass', 'gas leak'];
        
        const hasDanger = dangerKeywords.some(word => description.toLowerCase().includes(word));
        const isVeryNegative = sentimentResult.score < -2; // Detects anger/frustration

        let aiBoost = 0;
        if (hasDanger) aiBoost = 70;      // Emergency bypass
        else if (isVeryNegative) aiBoost = 20; // Priority for frustrated users
        // --------------------------------------------

        let existingComplaint = await Complaint.findOne({
            location,
            subCategory,
            status: { $ne: 'Resolved' }
        });

        if (existingComplaint) {
            const alreadyReported = existingComplaint.studentDetails.some(
                s => s.rollNumber === studentDetails.rollNumber
            );

            if (alreadyReported) {
                return res.status(400).json({ message: "You have already reported this issue." });
            }

            existingComplaint.studentDetails.push(studentDetails);
            existingComplaint.reportCount = (existingComplaint.reportCount || 1) + 1;
            
            // ESCALATE: Base (15) + AI Boost (if description is newly aggressive/dangerous)
            existingComplaint.priorityScore = Math.min(existingComplaint.priorityScore + 15 + aiBoost, 100);
            existingComplaint.description += ` | Additional Info: ${description}`;

            await existingComplaint.save();
            return res.json({ success: true, message: "Added to existing issue with AI prioritization.", aiBoosted: aiBoost > 0 });
        }

        const newComplaint = new Complaint({
            group,
            location,
            category,
            subCategory,
            description,
            image: imagePath,
            studentDetails: [studentDetails],
            reportCount: 1,
            priorityScore: Math.min(30 + aiBoost, 100), // Start higher if AI detects danger
            status: 'Pending'
        });

        await newComplaint.save();
        res.json({ success: true, data: newComplaint, dangerDetected: hasDanger });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.delete("/:id", async (req, res) => {
    try {
        await Complaint.findByIdAndDelete(req.params.id);
        res.json({ message: "Resolved" });
    } catch (error) { res.status(500).json({ error: error.message }); }
});

export default router;