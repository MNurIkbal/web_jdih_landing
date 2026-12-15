"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { Send, Bot, Trash2, ArrowDown, Sparkles } from "lucide-react";
import rehypeRaw from "rehype-raw";
import { Button } from "@/components/ui/button";

import type { ChatMessage } from "@/types/chat";
import { sendChatMessage } from "@/services/chat-service";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

function nowTimestamp() {
  return new Date().toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function newId() {
  return crypto.randomUUID();
}

const EmptyState = ({ onSelect }: { onSelect: (text: string) => void }) => {
  const suggestions = [
    "Apa saja dasar hukum tugas Badan Intelijen Negara?",
    "Jelaskan UU Intelijen Negara secara ringkas",
    "Buatkan ringkasan regulasi keamanan nasional",
    "Apa peran BIN dalam sistem pertahanan negara?",
  ];

  return (
    <div className="flex flex-col items-center justify-center h-full text-center px-4 ">
      <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary to-primary/70 text-white flex items-center justify-center mb-4 shadow-lg">
        <Sparkles size={26} />
      </div>
      <h2 className="text-lg font-semibold mb-1">Asisten JDIH Intelijen</h2>
      <p className="text-sm text-muted-foreground mb-4 max-w-md leading-relaxed">
        Temukan informasi peraturan dan dokumen hukum yang berkaitan dengan{" "}
        <span className="font-medium text-foreground">
          Badan Intelijen Negara (BIN)
        </span>
        . Ajukan pertanyaan seputar regulasi dan dokumentasi hukum yang tersedia di JDIH.
      </p>

      <p className="text-xs text-muted-foreground mb-6">
        Silakan pilih pertanyaan atau ketik langsung di bawah ini.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-md">
        {suggestions.map((item, i) => (
          <button
            key={i}
            onClick={() => onSelect(item)}
            className="text-left text-sm p-3 rounded-xl border bg-muted hover:bg-primary hover:text-white transition"
          >
            {item}
          </button>
        ))}
      </div>
    </div>
  );
};

const AIMessageRenderer = ({ message }: { message: string }) => {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      rehypePlugins={[rehypeRaw]}
      components={{
        h1: ({ children }) => (
          <h1 className="text-lg font-semibold mt-3 mb-2">{children}</h1>
        ),
        h2: ({ children }) => (
          <h2 className="text-base font-semibold mt-3 mb-2">{children}</h2>
        ),
        h3: ({ children }) => (
          <h3 className="text-sm font-semibold mt-2 mb-1">{children}</h3>
        ),
        p: ({ children }) => (
          <p className="mb-3 leading-relaxed text-[14px] text-foreground">
            {children}
          </p>
        ),
        ul: ({ children }) => (
          <ul className="list-disc pl-5 mb-3 space-y-1 text-sm">{children}</ul>
        ),
        ol: ({ children }) => (
          <ol className="list-decimal pl-5 mb-3 space-y-1 text-sm">
            {children}
          </ol>
        ),
        li: ({ children }) => <li className="leading-relaxed">{children}</li>,
        table: ({ children }) => (
          <div className="overflow-x-auto rounded-lg border mt-3 mb-3">
            <table className="w-full text-sm border-collapse">{children}</table>
          </div>
        ),
        th: ({ children }) => (
          <th className="border px-3 py-2 bg-muted text-left font-medium">
            {children}
          </th>
        ),
        td: ({ children }) => (
          <td className="border px-3 py-2 align-top whitespace-pre-line">
            {children}
          </td>
        ),
        strong: ({ children }) => (
          <strong className="font-semibold text-foreground">{children}</strong>
        ),
      }}
    >
      {message}
    </ReactMarkdown>
  );
};

const TypingDots = () => (
  <div className="flex items-center gap-1 px-3 py-2">
    <span className="h-2 w-2 bg-primary rounded-full animate-bounce" />
    <span className="h-2 w-2 bg-primary rounded-full animate-bounce delay-150" />
    <span className="h-2 w-2 bg-primary rounded-full animate-bounce delay-300" />
  </div>
);

/* =========================
   MAIN COMPONENT
========================= */
export default function AsistenAIContent() {
  const [message, setMessage] = useState("");
  const [conversation, setConversation] = useState<ChatMessage[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [showScroll, setShowScroll] = useState(false);

  const lastMessageRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  function cleanAIResponse(text: string) {
    return text
      .replace(/catatan[:\s\S]*$/i, "")
      .replace(/note[:\s\S]*$/i, "")
      .trim();
  }

  useEffect(() => {
    if (typeof window === "undefined") return;

    let id = localStorage.getItem("conversation-id");

    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem("conversation-id", id);
    }

    setConversationId(id);

    const saved = localStorage.getItem(`chat-${id}`);

    if (saved) {
      try {
        setConversation(JSON.parse(saved));
      } catch {
        setConversation([]);
      }
    }
  }, []);

  /* AUTO SAVE */
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    let id = localStorage.getItem("conversation-id");

    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem("conversation-id", id);
    }

    setConversationId(id);

    const saved = localStorage.getItem(`chat-${id}`);

    if (saved) {
      try {
        setConversation(JSON.parse(saved));
      } catch {
        setConversation([]);
      }
    }

    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (!conversationId || !isLoaded) return;

    localStorage.setItem(
      `chat-${conversationId}`,
      JSON.stringify(conversation),
    );
  }, [conversation, conversationId, isLoaded]);

  useEffect(() => {
    lastMessageRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conversation, isTyping]);

  const handleScroll = () => {
    const el = containerRef.current;
    if (!el) return;

    const isBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 100;

    setShowScroll(!isBottom);
  };

  const scrollToBottom = () => {
    lastMessageRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  // lama
  // const handleSendMessage = useCallback(async () => {
  //   if (!message.trim() || !conversationId || isTyping) return;

  //   const userMsg: ChatMessage = {
  //     id: newId(),
  //     type: "user",
  //     message,
  //     timestamp: nowTimestamp(),
  //   };

  //   setConversation((prev) => [...prev, userMsg]);
  //   setMessage("");
  //   setIsTyping(true);

  //   try {
  //     const res = await sendChatMessage(message, conversationId);

  //     const aiMsg: ChatMessage = {
  //       id: newId(),
  //       type: "assistant",
  //       message: res.message ?? "",
  //       timestamp: nowTimestamp(),
  //     };

  //     setConversation((prev) => [...prev, aiMsg]);
  //   } catch {
  //     setConversation((prev) => [
  //       ...prev,
  //       {
  //         id: newId(),
  //         type: "assistant",
  //         message: "Terjadi error",
  //         timestamp: nowTimestamp(),
  //       },
  //     ]);
  //   } finally {
  //     setIsTyping(false);
  //   }
  // }, [message, conversationId]);

  const handleSendMessage = useCallback(async () => {
    if (!message.trim() || !conversationId || isTyping) {
      return;
    }

    const userText = message.trim();

    const userMsg: ChatMessage = {
      id: newId(),
      type: "user",
      message: userText,
      timestamp: nowTimestamp(),
    };

    setConversation((prev) => [...prev, userMsg]);
    setMessage("");
    setIsTyping(true);

    try {
      const res = await sendChatMessage(userText, conversationId);

      let aiText = res.message ?? "";

      // Hapus Sumber / Referensi / Catatan
      aiText = cleanAIResponse(aiText);

      const aiMsg: ChatMessage = {
        id: newId(),
        type: "assistant",
        message: aiText,
        timestamp: nowTimestamp(),
      };

      setConversation((prev) => [...prev, aiMsg]);
    } catch (error: any) {
      console.error("Gagal mendapatkan respons dari layanan AI:", error);
      setConversation((prev) => [
        ...prev,
        {
          id: newId(),
          type: "assistant",
          message: error?.message || "Maaf, terjadi kendala saat menghubungi asisten AI. Silakan coba kembali sesaat lagi.",
          timestamp: nowTimestamp(),
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  }, [message, conversationId, isTyping]);

  const handleClear = () => {
    if (!conversationId) return;

    localStorage.removeItem(`chat-${conversationId}`);
    setConversation([]);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (isTyping) return;
      handleSendMessage();
    }
  };

  return (
    <div className="h-full min-h-0 flex flex-col overflow-hidden bg-background">
      <div
        className="w-full shrink-0 flex justify-center border-b"
        style={{ background: "none" }}
      >
        <div className="w-full max-w-[900px] h-16 flex items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center text-white">
              <Bot size={16} />
            </div>
            <div>
              <div className="font-semibold text-sm">
                Asisten Hukum Intelijen
              </div>
              <div className="text-xs text-muted-foreground">
                JDIH Badan Intelijen Negara
              </div>
            </div>
          </div>

          {/* KANAN (BUTTON) */}
          <Button
            variant="destructive"
            size="sm"
            onClick={handleClear}
            className="gap-1 cursor-pointer"
          >
            <Trash2 size={14} />
            Bersihkan
          </Button>
        </div>
      </div>
      <div className="flex-1 min-h-0 flex justify-center overflow-hidden">
        {/* CONTAINER CHAT */}
        <div className="w-full max-w-[900px] flex flex-col h-full min-h-0">
          {/* CHAT AREA */}
          <div className="relative flex-1 min-h-0 overflow-hidden">
            <div
              ref={containerRef}
              onScroll={handleScroll}
              className="h-full overflow-y-auto px-2 sm:px-4 pt-4 pb-28"
            >
              {conversation.length === 0 ? (
                <EmptyState onSelect={(text) => setMessage(text)} />
              ) : (
                <div className="space-y-4">
                  {conversation.map((msg, i) => {
                    const isUser = msg.type === "user";

                    return (
                      <div
                        key={msg.id}
                        ref={
                          i === conversation.length - 1 ? lastMessageRef : null
                        }
                        className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"
                          }`}
                      >
                        {!isUser && (
                          <div className="w-8 h-8 flex items-center justify-center rounded-full bg-primary text-white">
                            <Bot size={16} />
                          </div>
                        )}

                        <div
                          className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm shadow-sm ${isUser
                            ? "bg-primary text-white rounded-br-sm"
                            : "bg-muted rounded-bl-sm"
                            }`}
                        >
                          {isUser ? (
                            <p className="whitespace-pre-wrap leading-relaxed">
                              {msg.message}
                            </p>
                          ) : (
                            <AIMessageRenderer message={msg.message} />
                          )}

                          <div className="text-[10px] mt-2 opacity-60 text-right">
                            {msg.timestamp}
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {isTyping && <TypingDots />}
                </div>
              )}
            </div>

            {/* SCROLL BUTTON */}
            {showScroll && (
              <button
                onClick={scrollToBottom}
                className="absolute bottom-24 right-4 z-20 bg-primary text-white p-3 rounded-full shadow-lg hover:scale-105 transition cursor-pointer"
              >
                <ArrowDown size={18} />
              </button>
            )}

            {/* FLOATING INPUT — LANGSUNG KELIHATAN DI BAWAH AREA CHAT */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex justify-center bg-gradient-to-t from-background via-background/90 to-transparent px-2 sm:px-4 pb-4 pt-6">
              <div className="pointer-events-auto flex w-full items-end gap-2 rounded-2xl border border-slate-200/90 bg-white/95 p-2.5 shadow-[0_10px_30px_rgba(15,23,42,0.14)] backdrop-blur-md">
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyDown={handleKeyDown}
                  disabled={isTyping}
                  placeholder="Tanyakan seputar peraturan, hukum..."
                  className="flex-1 resize-none rounded-xl border-0 bg-transparent px-3 py-2.5 text-sm focus:outline-none disabled:opacity-60"
                  rows={1}
                />

                <Button
                  onClick={handleSendMessage}
                  disabled={isTyping || !message.trim()}
                  className="h-11 w-11 shrink-0 rounded-xl p-0 cursor-pointer shadow-sm"
                >
                  <Send
                    size={18}
                    className={isTyping ? "animate-pulse cursor-pointer" : ""}
                  />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
