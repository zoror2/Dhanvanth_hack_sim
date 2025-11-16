import { useState, useEffect } from "react";
import io from "socket.io-client";

const socket = io("http://localhost:5000");

export default function ChatBox() {
  const [message, setMessage] = useState("");
  const [chat, setChat] = useState([]);

  useEffect(() => {
    socket.on("chat-update", (msg) => {
      setChat((prev) => [...prev, msg]);
    });
    return () => socket.off("chat-update");
  }, []);

  const sendMessage = () => {
    if (message.trim()) {
      socket.emit("chat-message", message);
      setMessage("");
    }
  };

  return (
    <div className="fixed bottom-5 right-5 w-80 bg-white p-4 rounded-lg shadow-lg">
      <h2 className="font-bold mb-2">Team Chat 💬</h2>
      <div className="h-48 overflow-y-auto border p-2 mb-2">
        {chat.map((msg, i) => (
          <div key={i} className="text-sm mb-1">{msg}</div>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          className="flex-1 border rounded px-2 py-1"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Type message..."
        />
        <button
          onClick={sendMessage}
          className="bg-blue-600 text-white px-3 py-1 rounded"
        >
          Send
        </button>
      </div>
    </div>
  );
}
