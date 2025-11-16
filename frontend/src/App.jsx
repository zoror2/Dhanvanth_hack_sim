import { BrowserRouter, Routes, Route } from "react-router-dom";

// Auth
import Login from "./pages/Login";
import Signup from "./pages/Signup";

// Dashboard + Home
import Dashboard from "./pages/Dashboard";
import Home from "./pages/Home";

// Rooms
import CreateRoom from "./pages/CreateRoom";
import CollaborativeEditor from "./pages/Editor";
import IdeaEvaluation from "./pages/IdeaEvaluation";

// Chat
import ChatBox from "./pages/ChatBox";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Auth Pages */}
        <Route path="/" element={<Login />} />
        <Route path="/signup" element={<Signup />} />

        {/* Dashboard */}
        <Route path="/dashboard" element={<Dashboard />} />

        {/* Room System */}
        <Route path="/create" element={<CreateRoom />} />
        <Route path="/editor/:roomId" element={<CollaborativeEditor />} />
        <Route path="/idea/:roomId" element={<IdeaEvaluation />} />
        <Route path="/idea" element={<IdeaEvaluation />} />

        {/* Chat */}
        <Route path="/chat" element={<ChatBox />} />

        {/* Optional Home */}
        <Route path="/home" element={<Home />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
