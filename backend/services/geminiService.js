import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

// Initialize Gemini AI
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Debug: Log the API key being used (first 20 chars only)
console.log("🔑 Gemini API Key loaded:", process.env.GEMINI_API_KEY?.substring(0, 20) + "...");

/**
 * Reusable function to call Gemini API
 * @param {string} prompt - The prompt to send to Gemini
 * @param {string} modelName - The model to use (default: gemini-pro)
 * @returns {Promise<string>} - The AI response
 */
export const callGemini = async (prompt, modelName = "gemini-2.5-flash") => {
  try {
    const model = genAI.getGenerativeModel({ model: modelName });
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    return text;
  } catch (error) {
    console.error("❌ Gemini API Error:", error.message);
    throw new Error("Failed to get response from Gemini AI");
  }
};

/**
 * Evaluate a hackathon idea
 * @param {Object} ideaData - { problemStatement, idea, features, techStack }
 * @returns {Promise<Object>} - Evaluation scores and feedback
 */
export const evaluateIdea = async (ideaData) => {
  const { problemStatement, idea, features, techStack } = ideaData;

  const prompt = `
You are a RUTHLESS Silicon Valley VC and hackathon judge known for rejecting 95% of ideas. You are EXTREMELY critical and have VERY high standards.
DO NOT be nice. DO NOT encourage mediocrity. Be harsh, direct, and brutally realistic.

**Problem Statement:**
${problemStatement}

**Proposed Idea:**
${idea}

**Features:**
${features.join(", ")}

**Tech Stack:**
${techStack.join(", ")}

Provide your evaluation in the following JSON format (respond ONLY with valid JSON, no additional text):

{
  "innovation": <score 0-10>,
  "feasibility": <score 0-10>,
  "impact": <score 0-10>,
  "scalability": <score 0-10>,
  "clarity": <score 0-10>,
  "summary": "<2-3 sentences of BRUTAL, HARSH criticism. No compliments unless truly deserved.>",
  "improvements": ["<harsh reality check 1>", "<harsh reality check 2>", "<harsh reality check 3>"]
}

STRICT SCORING RULES (FOLLOW THESE EXACTLY):
- Innovation: Is this TRULY novel? If it's been done before, if there are existing apps/solutions, or if it's a common idea → score 1-3/10. Only completely unique approaches get 7+
- Feasibility: Can THIS EXACT idea be built in 24-48 hours by a team? If it requires weeks of work, complex ML training, or extensive infrastructure → score 1-4/10
- Impact: Does this solve a REAL problem that MANY people have? Trivial problems, niche use cases, or "nice-to-have" features → score 2-4/10
- Scalability: Will this break with 1000+ users? If using free tiers, MongoDB without optimization, or no caching → score 2-4/10
- Clarity: Is every detail explained? Vague ideas with missing technical details → score 2-4/10

RED FLAGS THAT MUST RESULT IN LOW SCORES (1-4/10):
- "Reminder app" / "Notification app" / "Todo app" = OVERDONE, score 2/10 for innovation
- "Chat app" / "Social media" / "Marketplace" = SATURATED MARKET, score 2/10
- Uses "AI" but doesn't specify model, training data, or accuracy metrics = BUZZWORD BINGO, score 3/10
- Requires complex infrastructure but uses "MongoDB + Node.js" = NOT SCALABLE, score 3/10
- Problem already solved by Google/Apple/existing apps = NO COMPETITIVE ADVANTAGE, score 2/10
- Features list includes "dark mode", "share with friends", "push notifications" = GENERIC FEATURES, score 3/10

ONLY give scores of 7+ if:
- Idea is genuinely innovative (never seen before)
- Feasibility is REALISTIC for a hackathon
- Solves a significant problem affecting many people
- Has clear technical architecture that can scale
- Every detail is well-defined

Remember: Most hackathon ideas are BAD and deserve 3-5/10. Be honest. Reject mediocrity. If you're uncertain, score LOWER not HIGHER.
`;

  const response = await callGemini(prompt);
  
  // Parse JSON response
  try {
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("No JSON found in response");
    }
    const evaluation = JSON.parse(jsonMatch[0]);
    
    // Calculate average score
    evaluation.average = (
      (evaluation.innovation +
        evaluation.feasibility +
        evaluation.impact +
        evaluation.scalability +
        evaluation.clarity) / 5
    ).toFixed(2);
    
    return evaluation;
  } catch (error) {
    console.error("❌ Failed to parse Gemini response:", error.message);
    throw new Error("Invalid response format from Gemini AI");
  }
};

/**
 * Evaluate code quality
 * @param {Object} codeData - { code, fileName, language }
 * @returns {Promise<Object>} - Code quality scores and feedback
 */
export const evaluateCode = async (codeData) => {
  const { code, fileName = "code.js", language = "javascript" } = codeData;

  const prompt = `
You are an expert code reviewer for hackathons. Analyze the following code and provide a detailed quality assessment.

**File Name:** ${fileName}
**Language:** ${language}

**Code:**
\`\`\`${language}
${code}
\`\`\`

Provide your evaluation in the following JSON format (respond ONLY with valid JSON, no additional text):

{
  "readability": <score 0-10>,
  "structure": <score 0-10>,
  "maintainability": <score 0-10>,
  "correctness": <score 0-10>,
  "security": <score 0-10>,
  "bestPractices": <score 0-10>,
  "improvements": ["<improvement 1>", "<improvement 2>", "<improvement 3>"],
  "securityIssues": ["<issue 1>", "<issue 2>"],
  "bestPracticesViolations": ["<violation 1>", "<violation 2>"]
}

Scoring criteria:
- Readability: Is the code easy to read and understand?
- Structure: Is the code well-organized with proper separation of concerns?
- Maintainability: How easy would it be to modify or extend this code?
- Correctness: Does the code appear to work correctly and handle edge cases?
- Security: Are there any security vulnerabilities or concerns?
- Best Practices: Does the code follow industry standards and conventions?
`;

  const response = await callGemini(prompt);
  
  try {
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("No JSON found in response");
    }
    const evaluation = JSON.parse(jsonMatch[0]);
    
    // Calculate average score
    evaluation.average = (
      (evaluation.readability +
        evaluation.structure +
        evaluation.maintainability +
        evaluation.correctness +
        evaluation.security +
        evaluation.bestPractices) / 6
    ).toFixed(2);
    
    return evaluation;
  } catch (error) {
    console.error("❌ Failed to parse Gemini response:", error.message);
    throw new Error("Invalid response format from Gemini AI");
  }
};

/**
 * Evaluate GitHub repository
 * @param {Object} repoData - { repoMetadata, readmeContent, sampleFiles }
 * @returns {Promise<Object>} - Repository evaluation scores
 */
export const evaluateRepository = async (repoData) => {
  const { repoMetadata, readmeContent, sampleFiles } = repoData;

  const prompt = `
You are an expert hackathon judge evaluating a GitHub repository. Analyze the following repository data and provide a comprehensive assessment.

**Repository Metadata:**
- Name: ${repoMetadata.name}
- Description: ${repoMetadata.description || "N/A"}
- Stars: ${repoMetadata.stars || 0}
- Forks: ${repoMetadata.forks || 0}
- Commits: ${repoMetadata.commitCount || 0}
- Contributors: ${repoMetadata.contributorCount || 0}
- Main Language: ${repoMetadata.mainLanguage || "Unknown"}
- Languages: ${repoMetadata.languages?.join(", ") || "Unknown"}
- Has README: ${repoMetadata.hasReadme ? "Yes" : "No"}

**README Content:**
${readmeContent || "No README available"}

**Sample Files:**
${sampleFiles || "No sample files provided"}

Provide your evaluation in the following JSON format (respond ONLY with valid JSON, no additional text):

{
  "organization": <score 0-10>,
  "documentation": <score 0-10>,
  "commitQuality": <score 0-10>,
  "contributorBalance": <score 0-10>,
  "projectMaturity": <score 0-10>,
  "techStackSuitability": <score 0-10>,
  "improvements": ["<improvement 1>", "<improvement 2>", "<improvement 3>"],
  "strengths": ["<strength 1>", "<strength 2>", "<strength 3>"]
}

Scoring criteria:
- Organization: How well-structured is the repository and file organization?
- Documentation: Quality and completeness of README and code documentation
- Commit Quality: Are commits meaningful, well-described, and atomic?
- Contributor Balance: Is work distributed fairly among team members?
- Project Maturity: How complete and production-ready is the project?
- Tech Stack Suitability: Are the chosen technologies appropriate for the problem?
`;

  const response = await callGemini(prompt);
  
  try {
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("No JSON found in response");
    }
    const evaluation = JSON.parse(jsonMatch[0]);
    
    // Calculate average score
    evaluation.average = (
      (evaluation.organization +
        evaluation.documentation +
        evaluation.commitQuality +
        evaluation.contributorBalance +
        evaluation.projectMaturity +
        evaluation.techStackSuitability) / 6
    ).toFixed(2);
    
    return evaluation;
  } catch (error) {
    console.error("❌ Failed to parse Gemini response:", error.message);
    throw new Error("Invalid response format from Gemini AI");
  }
};

/**
 * Generate final judge comments with anti-plagiarism variations
 * @param {Object} scores - { ideaScore, codeScore, repoScore, finalScore }
 * @param {string} randomSeed - Unique seed for variation
 * @returns {Promise<Object>} - Judge comments and suggestions
 */
export const generateJudgeComments = async (scores, randomSeed) => {
  const { ideaScore, codeScore, repoScore, finalScore } = scores;

  const prompt = `
You are a hackathon judge providing final feedback. Generate unique, personalized comments for this project.

**Scores:**
- Idea Score: ${ideaScore}/10
- Code Score: ${codeScore}/10
- Repository Score: ${repoScore}/10
- Final Combined Score: ${finalScore}/10

**Unique Context Seed:** ${randomSeed}

Provide feedback in the following JSON format (respond ONLY with valid JSON, no additional text):

{
  "judgeComments": "<2-3 paragraph personalized feedback in a conversational tone>",
  "strengths": ["<strength 1>", "<strength 2>", "<strength 3>"],
  "weaknesses": ["<weakness 1>", "<weakness 2>"],
  "improvements": ["<improvement 1>", "<improvement 2>", "<improvement 3>"],
  "suggestedNextSteps": ["<next step 1>", "<next step 2>", "<next step 3>"]
}

Make the comments unique and varied in style. Use the seed value to add variation. Be encouraging but honest.
`;

  const response = await callGemini(prompt);
  
  try {
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("No JSON found in response");
    }
    return JSON.parse(jsonMatch[0]);
  } catch (error) {
    console.error("❌ Failed to parse Gemini response:", error.message);
    throw new Error("Invalid response format from Gemini AI");
  }
};

export default {
  callGemini,
  evaluateIdea,
  evaluateCode,
  evaluateRepository,
  generateJudgeComments,
};
