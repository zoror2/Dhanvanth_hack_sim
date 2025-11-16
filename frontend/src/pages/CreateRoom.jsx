// src/pages/CreateRoom.jsx
import { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function CreateRoom() {
  // short unique id: change generator if you want larger/unpredictable ids
  const [roomId] = useState(() =>
    Math.random().toString(36).substring(2, 9)
  );
  const navigate = useNavigate();

  const copyLink = async () => {
    const link = `${window.location.origin}/editor/${roomId}`;
    await navigator.clipboard.writeText(link);
    alert("Invite link copied to clipboard!");
  };

  const start = () => navigate(`/editor/${roomId}`);

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-6">
      <div className="bg-white p-6 rounded shadow w-full max-w-md text-center">
        <h2 className="text-2xl font-bold mb-4">Room created</h2>
        <p className="mb-4">
          Share this room ID with teammates to join:
          <div className="my-3 text-xl font-mono text-blue-600">{roomId}</div>
        </p>

        <div className="flex gap-3 justify-center">
          <button onClick={copyLink} className="px-4 py-2 bg-yellow-500 rounded text-white">
            📋 Copy Invite Link
          </button>
          <button onClick={start} className="px-4 py-2 bg-blue-600 rounded text-white">
            🚀 Start Collaboration
          </button>
        </div>

        <p className="text-sm text-gray-500 mt-4">
          Tip: You can share the invite link or just the room ID.
        </p>
      </div>
    </div>
  );
}
