import mongoose from "mongoose";

const settingsSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  value: { type: String, required: true }
});

const Settings = mongoose.models.Settings || mongoose.model("Settings", settingsSchema);
export default Settings;