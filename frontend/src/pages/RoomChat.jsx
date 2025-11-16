import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { io } from "socket.io-client";

const socket = io("http://localhost:5000");

export default function RoomChat() {
  const { roomId } = useParams();
  const [message, setMessage] = useState("");
  const [chat, setChat] = useState([]);

  useEffect(() => {
    socket.emit("join-room", roomId);

    socket.on("receive-message", (data) => {
      setChat((prev) => [...prev, data]);
    });

    return () => socket.off("receive-message");
  }, [roomId]);

  const sendMessage = () => {
    if (!message.trim()) return;

    const msgData = {
      roomId,
      message,
      user: "User", // you can replace with logged in user email
    };

    socket.emit("send-message", msgData);
    setMessage("");
  };

  return (
    <div className="flex flex-col h-full p-4 bg-white border-l">
      <h2 className="text-xl font-bold mb-4">💬 Room Chat</h2>

      <div className="flex-1 overflow-y-auto border p-3 rounded bg-gray-50">
        {chat.map((msg, index) => (
          <div key={index} className="mb-3">
            <p className="font-semibold">{msg.user}</p>
            <p>{msg.message}</p>
            <span className="text-xs text-gray-400">{msg.time}</span>
          </div>
        ))}
      </div>

      <div className="mt-3 flex gap-2">
        <input
          className="flex-1 p-2 border rounded"
          placeholder="Type a message..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
        <button
          onClick={sendMessage}
          className="bg-blue-600 text-white px-4 rounded"
        >
          Send
        </button>
      </div>
    </div>
  );
}
