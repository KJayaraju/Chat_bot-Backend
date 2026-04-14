const router = require("express").Router();
const auth = require("../middleware/authMiddleware");
const { sendMessage } = require("../controllers/chatController");
const { getAllChats,deleteChat } = require("../controllers/chatController");


router.post("/", auth, sendMessage);
router.get("/all", auth, getAllChats);
router.delete("/:id", auth, deleteChat);

module.exports = router;