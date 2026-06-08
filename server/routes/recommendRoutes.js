import express from "express";
import { generateRecommendation } from "../controllers/recommendController.js";
import protect from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/", protect, generateRecommendation);

export default router;