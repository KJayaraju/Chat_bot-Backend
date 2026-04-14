const Chat = require("../models/Chat");
const { getAIResponse } = require("../services/groqService");

exports.sendMessage = async (req, res) => {
  try {
    const { message, image, fileUrl, chatId } = req.body;
    const userId = req.user;

    // ✅ Validation
    if ((!message || message.trim() === "") && !image && !fileUrl) {
      return res.status(400).json({
        msg: "Message, image, or file is required",
      });
    }

    let chat = null;

    // ✅ If chatId exists → fetch exact chat
    if (chatId) {
      chat = await Chat.findOne({ _id: chatId, userId });
    }

    // ✅ If not found → create new chat
    if (!chat) {
      chat = await Chat.create({
        userId,
        chatTitle: message?.slice(0, 30) || "New Chat",
        messages: [],
      });
    }

    // ✅ User message
    const userMessage = {
      role: "user",
      content: message || "",
      images: image ? [image] : [],
      files: fileUrl ? [fileUrl] : [],
    };

    chat.messages.push(userMessage);

    // 🔥 Last 10 messages
    const recentMessages = chat.messages.slice(-10);

    // 🔥 Send FULL data to AI (IMPORTANT)
    const aiMessages = recentMessages.map((msg) => ({
  role: msg.role,
  content: msg.content || "",
  image: msg.images?.[0],   // 🔥 ADD THIS
  fileUrl: msg.files?.[0],  // 🔥 ADD THIS
}));

    // 🤖 AI call
    const aiReply = await getAIResponse(aiMessages);

    if (!aiReply) {
      throw new Error("AI returned empty response");
    }

    // 🔥 Normalize AI response (CRITICAL FIX)
    let replyText = "";

    if (typeof aiReply.content === "string") {
      replyText = aiReply.content;
    } else if (Array.isArray(aiReply.content)) {
      replyText = aiReply.content
        .map((c) => c.text || "")
        .join("");
    }

    // ✅ Bot message
    const botMessage = {
      role: aiReply.role || "assistant",
      content: replyText,
      images: [],
      files: [],
    };

    chat.messages.push(botMessage);
    // ✅ Generate AI title (only once)
if (!chat.chatTitle || chat.chatTitle === "New Chat") {
  try {
    const conversationText = chat.messages
      .slice(-6) // last few messages only
      .map((m) => m.content)
      .join(" ");

    const titlePrompt = [
      {
        role: "user",
        content: `Generate a short 3-6 word title for this conversation:\n${conversationText}`,
      },
    ];

    const titleRes = await getAIResponse(titlePrompt);

    let generatedTitle = "";

    if (typeof titleRes.content === "string") {
      generatedTitle = titleRes.content;
    } else if (Array.isArray(titleRes.content)) {
      generatedTitle = titleRes.content.map((c) => c.text || "").join("");
    }

    chat.chatTitle = generatedTitle.slice(0, 40) || "New Chat";

  } catch (err) {
    console.error("TITLE GENERATION ERROR:", err);
  }
}

    await chat.save();

    // ✅ Response for frontend
    res.json({
      chatId: chat._id,
      content: replyText,
      message: botMessage,
      title: chat.chatTitle
    });

  } catch (err) {
    console.error("CHAT ERROR:", err);
    res.status(500).json({ error: err.message });
  }
};
exports.getAllChats = async (req, res) => {
  try {
    const userId = req.user;

    const chats = await Chat.find({ userId }).sort({ updatedAt: -1 });
    
    res.json(chats);
  } catch (err) {
    console.error("FETCH CHATS ERROR:", err);
    res.status(500).json({ error: err.message });
  }
};
exports.deleteChat = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user;

    await Chat.findOneAndDelete({ _id: id, userId });

    res.json({ msg: "Chat deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};