"use client";

import { useState } from "react";

type Message = { role: "user" | "assistant"; content: string };

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5117/api"
).replace(/\/+$/, "");

export default function TravelAgentChat() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", content: "Hi! Tell me your budget, destination, or dates and I'll find and book a Wanderly trip for you." }
  ]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const updatedHistory: Message[] = [...messages, { role: "user", content: input.trim() }];
    setMessages(updatedHistory);
    setInput("");
    setLoading(true);

    try {
      const token = sessionStorage.getItem("token");
      if (!token) throw new Error("Please log in to use the travel assistant.");

      const res = await fetch(`${API_URL}/TravelAgent/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ history: updatedHistory }),
      });

      if (!res.ok) {
        const errorBody = await res.json().catch(() => null);
        throw new Error(
          errorBody?.message || `Travel agent request failed (${res.status}).`
        );
      }
      const data = await res.json();
      setMessages([...updatedHistory, { role: "assistant", content: data.reply }]);
    } catch (error) {
      const message = error instanceof Error
        ? error.message
        : "Unknown error.";
      setMessages([
        ...updatedHistory,
        { role: "assistant", content: `Could not reach the AI travel agent: ${message}` },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open ? (
        <div className="flex h-[460px] w-80 flex-col rounded-2xl border border-slate-200 bg-white shadow-xl sm:w-96">
          <div className="flex items-center justify-between rounded-t-2xl bg-indigo-600 px-4 py-3 text-white">
            <span className="font-semibold">Wanderly AI Concierge</span>
            <button onClick={() => setOpen(false)} className="text-sm opacity-80 hover:opacity-100">Close</button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[85%] rounded-xl px-3 py-2 whitespace-pre-wrap ${
                  m.role === "user" ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-800"
                }`}>
                  {m.content}
                </div>
              </div>
            ))}
            {loading && <p className="text-xs text-slate-400">Checking Wanderly packages...</p>}
          </div>

          <form onSubmit={sendMessage} className="flex gap-2 border-t p-3">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="e.g., 3-day Goa trip under ₹15,000"
              className="flex-1 rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              Send
            </button>
          </form>
        </div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          className="rounded-full bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg hover:bg-indigo-700"
        >
          Ask Wanderly AI
        </button>
      )}
    </div>
  );
}
