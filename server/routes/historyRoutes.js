import express from "express";
import protect from "../middleware/authMiddleware.js";
import {
  getHistory,
  deleteHistoryItem,
  toggleFavorite  
} from "../controllers/historyController.js";

const router = express.Router();

router.get("/", protect, getHistory);
router.delete("/:id", protect, deleteHistoryItem);
router.put("/favorite/:id", protect, toggleFavorite);

export default router;