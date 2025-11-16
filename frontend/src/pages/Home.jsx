import { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function Home() {
  const [roomId, setRoomId] = useState("");
  const navigate = useNavigate();

  const handleJoin = () => {
    if (!roomId.trim()) {
      alert("Please enter a Room ID to join");
      return;
    }
    navigate(`/editor/${roomId}`);
  };

  const handleCreate = () => {
    navigate("/create");
  };

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col items-center justify-center">
      <h1 className="text-3xl font-bold mb-8">Collaborative Code Editor</h1>

      <div className="flex gap-4">
        <button
          onClick={handleCreate}
          className="bg-blue-600 text-white px-6 py-3 rounded-lg shadow hover:bg-blue-700"
        >
          🧩 Create Room
        </button>

        <input
          type="text"
          placeholder="Enter Room ID"
          value={roomId}
          onChange={(e) => setRoomId(e.target.value)}
          className="border p-3 rounded-lg"
        />
        <button
          onClick={handleJoin}
          className="bg-green-600 text-white px-6 py-3 rounded-lg shadow hover:bg-green-700"
        >
          🚀 Join Room
        </button>
      </div>
    </div>
  );
}
