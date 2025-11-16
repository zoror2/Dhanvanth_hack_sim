import express from "express";
import {
  generateReportController,
  getReportController,
} from "../controllers/reportController.js";

const router = express.Router();

// POST /api/report/generate - Generate final comprehensive report
router.post("/generate", generateReportController);

// GET /api/report/:roomId - Get existing report for a room
router.get("/:roomId", getReportController);

export default router;
