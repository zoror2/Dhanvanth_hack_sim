import FinalReport from "../models/FinalReport.js";
import IdeaEvaluation from "../models/IdeaEvaluation.js";
import CodeEvaluation from "../models/CodeEvaluation.js";
import RepoEvaluation from "../models/RepoEvaluation.js";
import UserProjectData from "../models/UserProjectData.js";
import { generateJudgeComments } from "../services/geminiService.js";
import crypto from "crypto";

/**
 * Generate a unique random seed for anti-plagiarism
 * @param {string} roomId - Room identifier
 * @returns {string} - Unique seed
 */
const generateUniqueSeed = (roomId) => {
  const timestamp = Date.now();
  const random = crypto.randomBytes(16).toString("hex");
  return `${roomId}-${timestamp}-${random}`;
};

/**
 * Determine style variant based on seed
 * @param {string} seed - Random seed
 * @returns {string} - Style variant
 */
const getStyleVariant = (seed) => {
  const variants = [
    "professional",
    "encouraging",
    "technical",
    "conversational",
    "analytical",
  ];
  const hash = crypto.createHash("md5").update(seed).digest("hex");
  const index = parseInt(hash.substring(0, 8), 16) % variants.length;
  return variants[index];
};

/**
 * POST /api/report/generate
 * Generate final comprehensive report with anti-plagiarism features
 */
export const generateReportController = async (req, res) => {
  try {
    const { roomId } = req.body;

    if (!roomId) {
      return res.status(400).json({
        success: false,
        message: "Missing required field: roomId",
      });
    }

    console.log(`📊 Generating final report for room: ${roomId}`);

    // Check if report already exists
    const existingReport = await FinalReport.findOne({ roomId });
    if (existingReport) {
      console.log(`📄 Report already exists for room: ${roomId}`);
      return res.status(200).json({
        success: true,
        message: "Report retrieved successfully",
        data: existingReport,
      });
    }

    // Fetch all evaluations
    const ideaEval = await IdeaEvaluation.findOne({ roomId }).sort({ evaluatedAt: -1 });
    const codeEval = await CodeEvaluation.findOne({ roomId }).sort({ evaluatedAt: -1 });
    const repoEval = await RepoEvaluation.findOne({ roomId }).sort({ evaluatedAt: -1 });

    if (!ideaEval && !codeEval && !repoEval) {
      return res.status(404).json({
        success: false,
        message: "No evaluations found. Please complete at least one evaluation first.",
      });
    }

    // Calculate weighted scores
    const weights = {
      idea: 0.4,
      code: 0.35,
      repo: 0.25,
    };

    const ideaScore = ideaEval?.scores.average || 0;
    const codeScore = codeEval?.scores.average || 0;
    const repoScore = repoEval?.scores.average || 0;

    // Adjust weights if some evaluations are missing
    let totalWeight = 0;
    if (ideaEval) totalWeight += weights.idea;
    if (codeEval) totalWeight += weights.code;
    if (repoEval) totalWeight += weights.repo;

    const finalScore = (
      (ideaScore * (ideaEval ? weights.idea : 0) +
        codeScore * (codeEval ? weights.code : 0) +
        repoScore * (repoEval ? weights.repo : 0)) /
      totalWeight
    ).toFixed(2);

    // Generate unique context for anti-plagiarism
    const uniqueSeed = generateUniqueSeed(roomId);
    const styleVariant = getStyleVariant(uniqueSeed);

    // Generate judge comments using Gemini AI
    const judgeData = await generateJudgeComments(
      {
        ideaScore,
        codeScore,
        repoScore,
        finalScore,
      },
      `${uniqueSeed}-${styleVariant}`
    );

    // Compile improvements from all evaluations
    const allImprovements = [
      ...(ideaEval?.improvements || []),
      ...(codeEval?.improvements || []),
      ...(repoEval?.improvements || []),
    ];

    // Compile strengths
    const allStrengths = [
      ...(repoEval?.strengths || []),
      ...(judgeData.strengths || []),
    ];

    // Create final report
    const finalReport = new FinalReport({
      roomId,
      userId: req.user?.id || null,
      ideaEvaluationId: ideaEval?._id || null,
      codeEvaluationId: codeEval?._id || null,
      repoEvaluationId: repoEval?._id || null,
      scores: {
        ideaScore: parseFloat(ideaScore),
        codeScore: parseFloat(codeScore),
        repoScore: parseFloat(repoScore),
        finalScore: parseFloat(finalScore),
      },
      weights,
      judgeComments: judgeData.judgeComments,
      strengths: allStrengths,
      weaknesses: judgeData.weaknesses || [],
      improvements: [...new Set(allImprovements)], // Remove duplicates
      suggestedNextSteps: judgeData.suggestedNextSteps || [],
      uniqueContext: {
        randomSeed: uniqueSeed,
        generationTimestamp: new Date(),
        styleVariant,
      },
    });

    await finalReport.save();

    // Update UserProjectData
    await UserProjectData.findOneAndUpdate(
      { roomId },
      {
        $set: {
          "evaluations.finalReportId": finalReport._id,
        },
      },
      { upsert: true, new: true }
    );

    console.log(`✅ Final report generated for room: ${roomId}`);

    return res.status(200).json({
      success: true,
      message: "Final report generated successfully",
      data: {
        reportId: finalReport._id,
        scores: finalReport.scores,
        weights: finalReport.weights,
        judgeComments: finalReport.judgeComments,
        strengths: finalReport.strengths,
        weaknesses: finalReport.weaknesses,
        improvements: finalReport.improvements,
        suggestedNextSteps: finalReport.suggestedNextSteps,
        generatedAt: finalReport.generatedAt,
      },
    });
  } catch (error) {
    console.error("❌ Error in generateReportController:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to generate report",
      error: error.message,
    });
  }
};

/**
 * GET /api/report/:roomId
 * Retrieve existing report for a room
 */
export const getReportController = async (req, res) => {
  try {
    const { roomId } = req.params;

    const report = await FinalReport.findOne({ roomId })
      .populate("ideaEvaluationId")
      .populate("codeEvaluationId")
      .populate("repoEvaluationId");

    if (!report) {
      return res.status(404).json({
        success: false,
        message: "No report found for this room",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Report retrieved successfully",
      data: report,
    });
  } catch (error) {
    console.error("❌ Error in getReportController:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve report",
      error: error.message,
    });
  }
};

export default {
  generateReportController,
  getReportController,
};
