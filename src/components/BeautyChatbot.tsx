import React, { useState, useRef, useEffect } from "react";
import { MessageSquare, Sparkles, X, Send, User, Bot, Sparkle } from "lucide-react";

interface Message {
  id: string;
  role: "user" | "bot";
  text: string;
  timestamp: Date;
}

export default function BeautyChatbot({ darkMode }: { darkMode: boolean }) {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "init",
      role: "bot",
      text: "Hello, gorgeous! 🌸 I am your Roopkala Beauty Consultant. Ask me anything about our custom HD/Airbrush makeup packages, anti-aging therapies, glowing facials, hair restoration, or custom bridal stylings! Let's get you pampering. ✨",
      timestamp: new Date()
    }
  ]);
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll on new message
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const sendMessage = async (textToSend: string) => {
    if (!textToSend.trim()) return;

    const userMsg: Message = {
      id: "u_" + Date.now(),
      role: "user",
      text: textToSend,
      timestamp: new Date()
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsTyping(true);

    try {
      // Build history for Gemini
      const formattedHistory = messages.map(m => ({
        role: m.role === "user" ? "user" : "model",
        text: m.text
      }));

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: textToSend,
          history: formattedHistory
        })
      });

      const data = await res.json();
      
      const botMsg: Message = {
        id: "b_" + Date.now(),
        role: "bot",
        text: data.response || "I am processing your beauty goals! I would highly suggest trying our Golden Glow Facial or booking a digital consultation with our top stylist here.",
        timestamp: new Date()
      };

      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      console.error("Chatbot API response failure:", err);
      // Fallback response
      const botFallback: Message = {
        id: "b_err_" + Date.now(),
        role: "bot",
        text: "I experienced a minor network ripple, but don't worry! I highly recommend browsing our **Special Offers** or booking an appointment online. We use 100% skin-friendly premium imports for all services. 💖",
        timestamp: new Date()
      };
      setMessages((prev) => [...prev, botFallback]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleSuggestClick = (suggestion: string) => {
    sendMessage(suggestion);
  };

  const quickSuggestions = [
    "Recommend a Bridal Makeup Package 👑",
    "Got any hair smoothening therapies? 💇‍♀️",
    "Show me Golden Glow Facial details! ✨",
    "What are your working hours/prices? 💸"
  ];

  return (
    <div className="fixed bottom-6 right-6 z-50 font-sans" id="beauty-assistant-chatbot">
      {/* Bot Floating Trigger Bubble */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-2 px-4 py-4 rounded-full shadow-2xl bg-gradient-to-r from-luxe-rose via-luxe-blush to-luxe-rose text-white hover:scale-105 active:scale-95 transition-all duration-300 group ring-4 ring-white/60 dark:ring-stone-900/40 relative overflow-hidden"
          title="Speak to our AI Beauty Guru"
          id="chatbot-trigger-btn"
        >
          {/* Sparkles effect behind */}
          <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 animate-pulse" />
          <Sparkles className="w-6 h-6 animate-spin-slow text-yellow-100" />
          <span className="font-semibold tracking-wide text-sm pr-1">Beauty AI Assistant</span>
          <span className="flex h-2.5 w-2.5 absolute top-1 right-1">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500"></span>
          </span>
        </button>
      )}

      {/* Expanded Chat Dialog Frame */}
      {isOpen && (
        <div 
          className={`w-[360px] sm:w-[400px] h-[550px] rounded-3xl shadow-2xl flex flex-col overflow-hidden border transition-all duration-300 animate-fade-in ${
            darkMode 
              ? "bg-neutral-900/95 border-luxe-bronze/40 text-stone-100" 
              : "bg-white/95 border-luxe-pink text-stone-800"
          } backdrop-blur-xl`}
          id="chatbot-dialog-panel"
        >
          {/* Header */}
          <div className="px-5 py-4 bg-gradient-to-r from-luxe-rose via-rose-300 to-luxe-rose text-white flex items-center justify-between shadow-md">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center border border-white/30 animate-pulse">
                <Sparkle className="w-5 h-5 text-yellow-100 animate-spin-slow" />
              </div>
              <div>
                <h3 className="font-display font-semibold tracking-wide text-base">Roopkala Expert AI</h3>
                <span className="text-[10px] text-pink-100 uppercase tracking-widest flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  GURU ONLINE
                </span>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
              id="chatbot-close-btn"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages Area */}
          <div 
            ref={scrollRef}
            className="flex-1 p-4 overflow-y-auto space-y-4"
            style={{ scrollBehavior: "smooth" }}
          >
            {/* System Info Banner */}
            <div className={`p-2 rounded-xl text-[11px] text-center ${darkMode ? "bg-stone-800/60 text-stone-400" : "bg-luxe-pink/50 text-stone-600"} border border-rose-100/10`}>
              💄 Powered by Roopkala Studio Core. Affordable luxury.
            </div>

            {messages.map((m) => {
              const isUser = m.role === "user";
              return (
                <div
                  key={m.id}
                  className={`flex gap-2.5 max-w-[85%] ${isUser ? "ml-auto flex-row-reverse" : "mr-auto"}`}
                >
                  <div className={`w-8 h-8 rounded-full shrink-0 flex items-center justify-center text-xs ${
                    isUser 
                      ? "bg-luxe-rose text-white" 
                      : (darkMode ? "bg-stone-800 text-luxe-blush" : "bg-luxe-pink text-luxe-bronze")
                  }`}>
                    {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                  </div>
                  <div className={`p-3.5 rounded-2xl text-sm leading-relaxed ${
                    isUser
                      ? "bg-luxe-rose text-white rounded-tr-none"
                      : (darkMode 
                          ? "bg-stone-850/90 border border-stone-800 text-stone-100 rounded-tl-none" 
                          : "bg-stone-50 border border-neutral-100 text-stone-700 rounded-tl-none")
                  } shadow-sm`}>
                    <p className="whitespace-pre-line">{m.text}</p>
                    <span className={`block text-[9px] mt-1 text-right ${isUser ? "text-pink-100" : "text-stone-400"}`}>
                      {m.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              );
            })}

            {/* Typing simulation */}
            {isTyping && (
              <div className="flex gap-2.5 max-w-[80%] mr-auto items-center animate-pulse">
                <div className={`w-8 h-8 rounded-full shrink-0 flex items-center justify-center ${darkMode ? "bg-stone-800 text-luxe-blush" : "bg-luxe-pink text-luxe-bronze"}`}>
                  <Bot className="w-4 h-4" />
                </div>
                <div className={`p-3 px-4 rounded-2xl rounded-tl-none text-xs flex items-center gap-1 ${darkMode ? "bg-stone-800 text-stone-300" : "bg-stone-100 text-stone-600"}`}>
                  <span className="w-2 h-2 rounded-full bg-luxe-rose animate-bounce"></span>
                  <span className="w-2 h-2 rounded-full bg-luxe-rose animate-bounce [animation-delay:0.2s]"></span>
                  <span className="w-2 h-2 rounded-full bg-luxe-rose animate-bounce [animation-delay:0.4s]"></span>
                </div>
              </div>
            )}
          </div>

          {/* Core Suggestions Block */}
          {messages.length < 5 && (
            <div className={`px-4 py-2 border-t ${darkMode ? "border-stone-800" : "border-stone-100"}`}>
              <span className="text-[10px] uppercase font-semibold tracking-wider text-stone-400 block mb-1.5">Quick Consultation Inquiries:</span>
              <div className="flex flex-wrap gap-1.5 max-h-[90px] overflow-y-auto pr-1">
                {quickSuggestions.map((s, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSuggestClick(s)}
                    className={`text-left text-xs px-2.5 py-1.5 rounded-full border transition-all pointer-events-auto duration-200 ${
                      darkMode 
                        ? "bg-stone-800/80 border-stone-700 hover:bg-stone-700 hover:border-luxe-rose text-stone-300" 
                        : "bg-pink-50/60 border-rose-100 hover:bg-luxe-pink/70 hover:border-luxe-rose text-stone-600 font-medium"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Footer Input Area */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className={`p-3 border-t flex gap-2 items-center ${darkMode ? "border-stone-800 bg-neutral-900/90" : "border-pink-55/40 bg-neutral-50/50"}`}
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type your beauty question..."
              className={`flex-1 rounded-full px-4 py-2.5 text-sm transition-all focus:outline-none focus:ring-2 focus:ring-luxe-rose border ${
                darkMode 
                  ? "bg-stone-800/90 border-stone-700 text-stone-100 placeholder-stone-500" 
                  : "bg-white border-rose-100 text-stone-800 placeholder-stone-400"
              }`}
              id="chatbot-input"
            />
            <button
              type="submit"
              disabled={!input.trim()}
              className="w-10 h-10 rounded-full bg-luxe-rose hover:bg-rose-400 text-white flex items-center justify-center shadow-md transition-all active:scale-95 disabled:opacity-40 disabled:scale-100"
              id="chatbot-send-btn"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
