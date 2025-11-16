import mongoose from "mongoose";

const finalReportSchema = new mongoose.Schema({
  roomId: {
    type: String,
    required: true,
    unique: true,
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  },
  ideaEvaluationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "IdeaEvaluation",
  },
  codeEvaluationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "CodeEvaluation",
  },
  repoEvaluationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "RepoEvaluation",
  },
  scores: {
    ideaScore: {
      type: Number,
      min: 0,
      max: 10,
    },
    codeScore: {
      type: Number,
      min: 0,
      max: 10,
    },
    repoScore: {
      type: Number,
      min: 0,
      max: 10,
    },
    finalScore: {
      type: Number,
      min: 0,
      max: 10,
    },
  },
  weights: {
    ideaWeight: {
      type: Number,
      default: 0.4, // 40%
    },
    codeWeight: {
      type: Number,
      default: 0.35, // 35%
    },
    repoWeight: {
      type: Number,
      default: 0.25, // 25%
    },
  },
  judgeComments: String,
  strengths: [String],
  weaknesses: [String],
  improvements: [String],
  suggestedNextSteps: [String],
  uniqueContext: {
    randomSeed: String,
    generationTimestamp: Date,
    styleVariant: String,
  },
  generatedAt: {
    type: Date,
    default: Date.now,
  },
});

const FinalReport = mongoose.model("FinalReport", finalReportSchema);

export default FinalReport;
