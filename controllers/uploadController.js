const cloudinary = require("../config/cloudinary");
const streamifier = require("streamifier");

exports.uploadFile = async (req, res) => {
  try {
    // ❌ No file
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    // 🔥 Allowed types
    const allowedTypes = [
      "image/",
      "application/pdf",
      "text/plain",
    ];

    const isAllowed = allowedTypes.some((type) =>
      req.file.mimetype.startsWith(type)
    );

    if (!isAllowed) {
      return res.status(400).json({
        error: "Unsupported file type",
      });
    }

    // 🔥 Detect type safely
    const isImage = req.file.mimetype.startsWith("image/");
    const resourceType = isImage ? "image" : "raw";

    // 🔥 File size limit (5MB)
    if (req.file.size > 5 * 1024 * 1024) {
      return res.status(400).json({
        error: "File too large (max 5MB)",
      });
    }

    // 🔥 Extract extension (VERY IMPORTANT)
    const ext = req.file.originalname.split(".").pop().toLowerCase();

    // 🔥 Clean filename (WITHOUT extension)
    const baseName = req.file.originalname
  .replace(/\.[^/.]+$/, "")
  .replace(/\s+/g, "_")
  .replace(/[^\w-]/g, "");

    // 🔥 Final public_id WITH extension
    const publicId = `chatbot_uploads/${Date.now()}_${baseName}.${ext}`;

    // 🔥 Upload function
    const streamUpload = (buffer) => {
      return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            resource_type: resourceType,
            type: "upload",
            access_mode: "public",
            public_id: publicId, // ✅ correct file path
            overwrite: false,
          },
          (error, result) => {
            if (error) {
              console.error("Cloudinary Upload Error:", error);
              return reject(error);
            }
            resolve(result);
          }
        );

        streamifier.createReadStream(buffer).pipe(stream);
      });
    };

    // 🔥 Upload
    const result = await streamUpload(req.file.buffer);

    // ✅ NEVER MODIFY THIS URL
    const fileUrl = result.secure_url;

    console.log("✅ Uploaded File URL:", fileUrl);

    // ✅ Response
    res.json({
      url: fileUrl,
      type: resourceType,
      originalName: req.file.originalname,
      size: req.file.size,
    });

  } catch (err) {
    console.error("UPLOAD ERROR:", err);

    res.status(500).json({
      error: "File upload failed",
      details: err.message,
    });
  }
};