const router = require("express").Router();
const upload = require("../middleware/upload");
const auth = require("../middleware/authMiddleware");
const { uploadFile } = require("../controllers/uploadController");

router.post("/", auth, upload.single("file"), uploadFile);

module.exports = router;