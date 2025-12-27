import mongoose from 'mongoose';

const adminSchema = new mongoose.Schema({
  password: { type: String, default: "admin123" }
});

export default mongoose.model("Admin", adminSchema);