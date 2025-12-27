import Complaint from "../models/complaint.js";
import { analyzeComplaint } from "../services/ai.service.js";

// --- GET ALL PENDING COMPLAINTS (Sorted by Priority) ---
export const getAllComplaints = async (req, res) => {
  try {
    const complaints = await Complaint.find({ status: "Pending" })
      .sort({ priorityScore: -1 }); // High priority first
    res.status(200).json(complaints);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// --- CREATE NEW COMPLAINT ---
export const createComplaint = async (req, res) => {
  try {
    const { title, description, location, category, subCategory, studentDetails } = req.body;
    const { rollNumber } = studentDetails;

    // Check for existing active issue for grouping
    const existingIssue = await Complaint.findOne({ 
      location, category, subCategory, status: "Pending" 
    });

    if (existingIssue) {
      if (existingIssue.reportedByRollNumbers.includes(rollNumber)) {
        return res.status(403).json({ 
          message: `🚫 You have already registered a ${subCategory} complaint for this location. You can only register another once it is resolved.` 
        });
      }
      existingIssue.priorityScore = Math.min(existingIssue.priorityScore + 10, 100);
      existingIssue.reportCount += 1;
      existingIssue.reportedByRollNumbers.push(rollNumber);
      await existingIssue.save();
      return res.status(409).json({ message: "Vote added to existing issue!" });
    }

    const aiAnalysis = await analyzeComplaint(description);
    const newComplaint = await Complaint.create({
      title, description, location, category, subCategory,
      priorityScore: aiAnalysis.urgencyScore * 100,
      studentDetails,
      reportedByRollNumbers: [rollNumber]
    });

    res.status(201).json(newComplaint);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};