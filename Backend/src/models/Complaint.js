import mongoose from 'mongoose';

const complaintSchema = new mongoose.Schema({
  title: String,
  description: String,
  location: String,
  category: String,
  subCategory: String, 
  group: String, // Folder support preserved
  priorityScore: { type: Number, default: 30 }, 
  reportCount: { type: Number, default: 1 }, // Report count preserved
  status: { type: String, default: 'Pending' },
  
  // 📸 NEW FEATURE: Image support
  image: { type: String }, 

  // Student details array preserved
  studentDetails: [{
    name: String,
    rollNumber: String,
    reportedAt: { type: Date, default: Date.now }
  }],

  // Duplicate prevention logic preserved
  reportedByRollNumbers: [String], 
  
  createdAt: { type: Date, default: Date.now }
}, {
  // Essential for the frontend to see the calculated priority
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

/**
 * 📈 THE AUTO-INCREASE LOGIC (PRESERVED)
 * This calculates the score every time the Admin fetches data.
 */
complaintSchema.virtual('calculatedPriority').get(function() {
  const now = new Date();
  const diffInMs = now - this.createdAt;
  const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));
  
  // 1. Time Boost: +15 points per 24 hours
  const timeBoost = diffInDays * 15; 
  
  // 2. Crowd Boost: +10 points for every additional reporter
  const popularityBoost = (this.reportCount - 1) * 10; 
  
  let finalScore = this.priorityScore + timeBoost + popularityBoost;
  
  return finalScore > 100 ? 100 : finalScore;
});

const Complaint = mongoose.models.Complaint || mongoose.model('Complaint', complaintSchema);
export default Complaint;