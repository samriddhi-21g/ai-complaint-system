import express from 'express';
import multer from 'multer';
import path from 'path';
import Complaint from '../models/complaint.js';
import Admin from '../models/admin.model.js'; 

const router = express.Router();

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
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

// Helper to get or create admin settings
const getAdminSettings = async () => {
  let settings = await Admin.findOne();
  if (!settings) settings = await Admin.create({ password: "admin123" });
  return settings;
};

// 1. SECURE LOGIN
router.post("/admin-login", async (req, res) => {
  const { password } = req.body;
  const settings = await getAdminSettings();
  if (password === settings.password) {
    res.json({ success: true });
  } else {
    res.status(401).json({ success: false, message: "Invalid credentials" });
  }
});

// 2. CHANGE PASSWORD
router.put("/change-password", async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const settings = await getAdminSettings();

  if (currentPassword !== settings.password) {
    return res.status(401).json({ message: "Current password incorrect" });
  }

  settings.password = newPassword;
  await settings.save();
  res.json({ message: "Password updated in Database!" });
});

// 3. STATS
router.get("/stats", async (req, res) => {
  try {
    const stats = await Complaint.aggregate([
      { $match: { status: "Pending" } },
      { $group: { _id: { location: "$location", category: "$category" }, count: { $sum: 1 } } }
    ]);
    res.json(stats);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// 4. GET ALL
router.get("/all", async (req, res) => {
    try {
        const complaints = await Complaint.find();
        res.json(complaints);
    } catch (error) { res.status(500).json({ error: error.message }); }
});

// 5. SUBMIT WITH IMAGE, GROUPING & ESCALATION
// Added upload.single('image') middleware
router.post("/submit", upload.single('image'), async (req, res) => {
    try {
        // When using FormData, studentDetails comes as a JSON string
        const studentDetails = typeof req.body.studentDetails === 'string' 
            ? JSON.parse(req.body.studentDetails) 
            : req.body.studentDetails;

        const { group, location, category, subCategory, description } = req.body;
        const imagePath = req.file ? `/uploads/${req.file.filename}` : null;

        // Check if an identical issue already exists
        let existingComplaint = await Complaint.findOne({
            location,
            subCategory,
            status: { $ne: 'Resolved' }
        });

        if (existingComplaint) {
            // ANTI-SPAM: Check roll number
            const alreadyReported = existingComplaint.studentDetails.some(
                s => s.rollNumber === studentDetails.rollNumber
            );

            if (alreadyReported) {
                return res.status(400).json({ message: "You have already reported this issue." });
            }

            // GROUPING: Update existing
            existingComplaint.studentDetails.push(studentDetails);
            existingComplaint.reportCount = (existingComplaint.reportCount || 1) + 1;
            
            // ESCALATE: Add 15% priority
            existingComplaint.priorityScore = Math.min(existingComplaint.priorityScore + 15, 100);
            
            // Optional: Update description if student provided more info
            existingComplaint.description += ` | Update: ${description}`;

            await existingComplaint.save();
            return res.json({ success: true, message: "Priority increased for existing issue.", data: existingComplaint });
        }

        // NEW COMPLAINT
        const newComplaint = new Complaint({
            group,
            location,
            category,
            subCategory,
            description,
            image: imagePath, // Save the path to the image
            studentDetails: [studentDetails],
            reportCount: 1,
            priorityScore: 30, 
            status: 'Pending'
        });

        await newComplaint.save();
        res.json({ success: true, data: newComplaint });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 6. DELETE / RESOLVE
router.delete("/:id", async (req, res) => {
  try {
    await Complaint.findByIdAndDelete(req.params.id);
    res.json({ message: "Resolved" });
  } catch (error) { res.status(500).json({ error: error.message }); }
});

export default router;