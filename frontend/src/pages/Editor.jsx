import { useEffect, useState } from "react";
import Editor from "@monaco-editor/react";
import { io } from "socket.io-client";
import { useParams } from "react-router-dom";

const socket = io("http://localhost:5000");

export default function CollaborativeEditor() {
  const { roomId } = useParams();

  // Multi-file storage
  const [files, setFiles] = useState({
    "main.js": "// Start coding...",
  });
  const [activeFile, setActiveFile] = useState("main.js");

  const [chat, setChat] = useState([]);
  const [message, setMessage] = useState("");

  const [username, setUsername] = useState("");
  const [typingUser, setTypingUser] = useState(null);

  // Code evaluation state
  const [evaluationResult, setEvaluationResult] = useState(null);
  const [isEvaluating, setIsEvaluating] = useState(false);

  // Ask for username
  useEffect(() => {
    let name = localStorage.getItem("username");
    if (!name) {
      name =
        prompt("Enter a display name for this session:") || "Guest";
      localStorage.setItem("username", name);
    }
    setUsername(name);
  }, []);

  // Join room + listeners
  useEffect(() => {
    if (!roomId) return;

    socket.emit("join-room", roomId);

    socket.on("code-update", ({ fileName, code }) => {
      setFiles((prev) => ({
        ...prev,
        [fileName]: code,
      }));
    });

    socket.on("receive-message", (payload) => {
      setChat((prev) => [...prev, payload]);
    });

    socket.on("user-typing", (user) => {
      setTypingUser(user);
    });

    socket.on("user-stop-typing", () => {
      setTypingUser(null);
    });

    return () => {
      socket.off("code-update");
      socket.off("receive-message");
      socket.off("user-typing");
      socket.off("user-stop-typing");
    };
  }, [roomId]);

  // Handle code change
  const handleCodeChange = (value) => {
    setFiles((prev) => ({
      ...prev,
      [activeFile]: value,
    }));

    socket.emit("code-change", {
      roomId,
      fileName: activeFile,
      code: value,
    });

    socket.emit("start-typing", { roomId, user: username });

    // stop typing debounce
    clearTimeout(window.typingTimeout);
    window.typingTimeout = setTimeout(() => {
      socket.emit("stop-typing", { roomId, user: username });
    }, 1000);
  };

  // Send chat message (NO DUPLICATION)
  const sendMessage = () => {
    if (!message.trim()) return;

    const payload = {
      roomId,
      user: username,
      message: message.trim(),
    };

    socket.emit("send-message", payload);

    setMessage(""); // do NOT push to chat locally
  };

  // Evaluate code quality
  const evaluateCode = async () => {
    console.log("🚀 Evaluate button clicked!");
    console.log("Room ID:", roomId);
    console.log("Active file:", activeFile);
    console.log("Code:", files[activeFile]);
    
    setIsEvaluating(true);
    setEvaluationResult(null);

    try {
      console.log("📡 Sending request to backend...");
      const res = await fetch("http://localhost:5000/api/evaluate/code", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          roomId: roomId,
          code: files[activeFile],
          fileName: activeFile,
          language: "javascript",
        }),
      });

      console.log("📥 Response status:", res.status);
      const data = await res.json();
      console.log("📥 Response data:", data);

      if (data.success) {
        setEvaluationResult(data.data);
        console.log("✅ Evaluation successful!");
      } else {
        alert("Evaluation failed: " + data.message);
      }
    } catch (err) {
      console.error("❌ Error:", err);
      alert("Error evaluating code: " + err.message);
    } finally {
      setIsEvaluating(false);
    }
  };

  // Download evaluation report as PDF/Text
  const downloadReport = () => {
    if (!evaluationResult) return;

    const { scores, improvements, securityIssues, bestPracticesViolations } = evaluationResult;
    
    let reportText = `
═══════════════════════════════════════════════════════
          CODE QUALITY EVALUATION REPORT
═══════════════════════════════════════════════════════

Room: ${roomId}
File: ${activeFile}
Date: ${new Date().toLocaleString()}

───────────────────────────────────────────────────────
                    OVERALL SCORE
───────────────────────────────────────────────────────
                    ${scores.average.toFixed(1)}/10

───────────────────────────────────────────────────────
                  DETAILED SCORES
───────────────────────────────────────────────────────
Readability:      ${scores.readability}/10
Structure:        ${scores.structure}/10
Maintainability:  ${scores.maintainability}/10
Correctness:      ${scores.correctness}/10
Security:         ${scores.security}/10
Best Practices:   ${scores.bestPractices}/10

`;

    if (improvements && improvements.length > 0) {
      reportText += `
───────────────────────────────────────────────────────
              SUGGESTED IMPROVEMENTS
───────────────────────────────────────────────────────
`;
      improvements.forEach((imp, i) => {
        reportText += `${i + 1}. ${imp}\n`;
      });
    }

    if (securityIssues && securityIssues.length > 0) {
      reportText += `
───────────────────────────────────────────────────────
                SECURITY ISSUES
───────────────────────────────────────────────────────
`;
      securityIssues.forEach((issue, i) => {
        reportText += `${i + 1}. ${issue}\n`;
      });
    }

    if (bestPracticesViolations && bestPracticesViolations.length > 0) {
      reportText += `
───────────────────────────────────────────────────────
          BEST PRACTICES VIOLATIONS
───────────────────────────────────────────────────────
`;
      bestPracticesViolations.forEach((violation, i) => {
        reportText += `${i + 1}. ${violation}\n`;
      });
    }

    reportText += `
═══════════════════════════════════════════════════════
        Generated by Hackathon Simulator
═══════════════════════════════════════════════════════
`;

    // Create download
    const blob = new Blob([reportText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `code-evaluation-${roomId}-${activeFile}-${Date.now()}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };



  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <div className="max-w-7xl mx-auto">

        {/* HEADER */}
        <h1 className="text-2xl font-bold mb-4">
          Room: {roomId} — User: {username}
        </h1>

        {/* EVALUATION BUTTON */}
        <div className="mb-4">
          <button
            onClick={evaluateCode}
            disabled={isEvaluating}
            className="bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700 disabled:opacity-50 font-semibold text-lg shadow-lg"
          >
            {isEvaluating ? "🤖 Evaluating..." : "🎯 Evaluate Code Quality"}
          </button>
        </div>

        {/* TYPING INDICATOR */}
        {typingUser && (
          <p className="text-sm text-gray-500 italic mb-2">
            {typingUser} is typing...
          </p>
        )}

        {/* EVALUATION RESULTS */}
        {evaluationResult && (
          <div className="bg-white p-4 rounded shadow mb-4">
            <h2 className="text-xl font-bold mb-3">📊 Code Quality Report</h2>
            
            {/* Average Score */}
            <div className="bg-gradient-to-r from-purple-500 to-blue-500 text-white p-4 rounded mb-4">
              <div className="flex justify-between items-center">
                <span className="text-lg font-semibold">Overall Quality</span>
                <span className="text-3xl font-bold">
                  {evaluationResult.scores.average.toFixed(1)}/10
                </span>
              </div>
            </div>

            {/* Individual Scores */}
            <div className="grid grid-cols-2 gap-3 mb-4">
              {[
                { name: "Readability", value: evaluationResult.scores.readability },
                { name: "Structure", value: evaluationResult.scores.structure },
                { name: "Maintainability", value: evaluationResult.scores.maintainability },
                { name: "Correctness", value: evaluationResult.scores.correctness },
                { name: "Security", value: evaluationResult.scores.security },
                { name: "Best Practices", value: evaluationResult.scores.bestPractices },
              ].map((metric) => {
                const color =
                  metric.value >= 7
                    ? "bg-green-100 text-green-800"
                    : metric.value >= 4
                    ? "bg-yellow-100 text-yellow-800"
                    : "bg-red-100 text-red-800";
                return (
                  <div key={metric.name} className={`p-3 rounded ${color}`}>
                    <div className="flex justify-between">
                      <span className="font-medium">{metric.name}</span>
                      <span className="font-bold">{metric.value}/10</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Improvements */}
            {evaluationResult.improvements && evaluationResult.improvements.length > 0 && (
              <div className="mb-3">
                <h3 className="font-bold mb-2">💡 Improvements:</h3>
                <ul className="list-disc pl-5 space-y-1">
                  {evaluationResult.improvements.map((imp, i) => (
                    <li key={i} className="text-sm">{imp}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Security Issues */}
            {evaluationResult.securityIssues && evaluationResult.securityIssues.length > 0 && (
              <div className="mb-3">
                <h3 className="font-bold text-red-600 mb-2">🔒 Security Issues:</h3>
                <ul className="list-disc pl-5 space-y-1">
                  {evaluationResult.securityIssues.map((issue, i) => (
                    <li key={i} className="text-sm text-red-700">{issue}</li>
                  ))}
                </ul>
              </div>
            )}

            <button
              onClick={() => setEvaluationResult(null)}
              className="text-sm bg-gray-200 hover:bg-gray-300 px-4 py-2 rounded mr-2"
            >
              ✕ Close Report
            </button>
            <button
              onClick={downloadReport}
              className="text-sm bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded"
            >
              📥 Download Report
            </button>
          </div>
        )}

        {/* MAIN LAYOUT */}
        <div className="flex gap-4">

          {/* FILE EXPLORER */}
          <div className="w-48 bg-gray-200 p-3 rounded h-[70vh] overflow-auto">
            <h3 className="font-bold mb-2">Files</h3>

            {Object.keys(files).map((file) => (
              <div
                key={file}
                onClick={() => setActiveFile(file)}
                className={`p-2 cursor-pointer rounded ${
                  activeFile === file
                    ? "bg-blue-500 text-white"
                    : "bg-gray-100"
                }`}
              >
                {file}
              </div>
            ))}

            <button
              onClick={() => {
                const name = prompt("Enter new filename:");
                if (name && !files[name]) {
                  setFiles((prev) => ({
                    ...prev,
                    [name]: "// New file",
                  }));
                }
              }}
              className="bg-green-600 text-white w-full mt-3 p-1 rounded"
            >
              + Add File
            </button>
          </div>

          {/* CODE EDITOR */}
          <div className="flex-1 h-[70vh] border rounded overflow-hidden shadow">
            <Editor
              height="100%"
              theme="vs-dark"
              defaultLanguage="javascript"
              value={files[activeFile]}
              onChange={handleCodeChange}
            />
          </div>

          {/* CHAT PANEL */}
          <div className="w-80 bg-white p-3 rounded shadow flex flex-col">
            <div
              className="flex-1 overflow-y-auto mb-2 space-y-2"
              style={{ minHeight: 0 }}
            >
              {chat.map((c, i) => (
                <div key={i} className="text-sm">
                  <b>{c.user}</b>: {c.message}
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Type message..."
                className="flex-1 border rounded px-2 py-1"
              />
              <button
                onClick={sendMessage}
                className="bg-blue-600 text-white px-3 rounded"
              >
                Send
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
