const mongoose = require("mongoose");

const chatSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

  chatTitle: { type: String, default: "New Chat" },

  messages: [
    {
      role: String,
      content: String,
      files: [String],
      images: [String],
      createdAt: { type: Date, default: Date.now },
    },
  ],
}, { timestamps: true });

chatSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model("Chat", chatSchema);