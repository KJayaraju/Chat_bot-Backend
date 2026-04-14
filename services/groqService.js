const axios = require("axios");
const pdf = require("pdf-parse");

const pdfParse = pdf.default || pdf;

// 📥 Download file from URL → buffer
const downloadFile = async (url) => {
  try {
    const response = await axios.get(url, {
      responseType: "arraybuffer",
    });
    return Buffer.from(response.data);
  } catch (err) {
    console.error("DOWNLOAD ERROR:", err.response?.status || err.message);
    throw new Error("File not accessible");
  }
};

// 📄 Extract text from file URL (PDF / TXT)
const extractFileFromUrl = async (url) => {
  try {
    // ✅ FIX: use includes instead of endsWith
    if (url.includes(".pdf")) {
      const buffer = await downloadFile(url);
      const data = await pdfParse(buffer);

      console.log("PDF text length:", data.text.length);

      return data.text;
    }

    if (url.includes(".txt")) {
      const buffer = await downloadFile(url);
      return buffer.toString("utf-8");
    }

    throw new Error("Unsupported file type");
  } catch (err) {
    console.error("FILE EXTRACT ERROR:", err.message);
    throw err;
  }
};

// 🧠 Main AI Response Function
exports.getAIResponse = async (messages) => {
  try {
    const cleanMessages = [];

    for (const msg of messages) {
      // 📄 FILE HANDLING (SAFE)
      if (msg.fileUrl) {
        let fileText = "";

        try {
          fileText = await extractFileFromUrl(msg.fileUrl);
        } catch {
          fileText = "Could not read file content.";
        }

        cleanMessages.push({
          role: msg.role,
          content: fileText.substring(0, 8000), // ✅ safe limit
        });

        continue;
      }

      // 🖼️ IMAGE HANDLING (TEXT-ONLY for Groq)
      if (msg.image) {
        cleanMessages.push({
          role: msg.role,
          content: `${msg.content || "Describe this image"}\nImage URL: ${msg.image}`,
        });

        continue;
      }

      // 💬 NORMAL TEXT
      cleanMessages.push({
        role: msg.role,
        content: msg.content || "",
      });
    }

    // ✅ ALWAYS USE STABLE MODEL
    const model = "llama-3.1-8b-instant";

    const response = await axios.post(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        model,
        messages: cleanMessages.slice(-10), // ✅ last 10 messages only
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
          "Content-Type": "application/json",
        },
      }
    );

    return response.data.choices[0].message;

  } catch (err) {
    console.error("GROQ ERROR:", err.response?.data || err.message);

    throw new Error("AI response failed");
  }
};