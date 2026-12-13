"use client";
import { useState, useRef, useEffect, useCallback } from "react";
import { FaRobot, FaTimes, FaPaperPlane, FaTrash } from "react-icons/fa";
import { apiFetch } from "@/lib/api/client";
import { useTranslation } from "@/lib/i18n";
import { useDraggableSpot } from "@/components/ui/useDraggableSpot";
import { Spinner } from "@/components/ui/spinner";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface Props {
  doctorName?: string; // kept for display only
  doctorId?: number;   // identifies whose conversation to load; the API keys it by the token
}

/** Size of the floating button, in pixels (its classes say size-10). */
const LAUNCHER_SIZE = 48;

const SUGGESTION_KEYS = [
  "agentChat.suggestToday",
  "agentChat.suggestLowStock",
  "agentChat.suggestPatients",
  "agentChat.suggestUpcoming",
] as const;

function MarkdownText({ text }: { text: string }) {
  // Minimal markdown: bold, bullet lists, line breaks
  const lines = text.split("\n");
  return (
    <div className="space-y-1">
      {lines.map((line, i) => {
        if (line.startsWith("- ") || line.startsWith("• ")) {
          return (
            <div key={i} className="flex gap-1.5">
              <span aria-hidden className="text-ink-400">•</span>
              <span>{renderInline(line.slice(2))}</span>
            </div>
          );
        }
        if (line.trim() === "") return <div key={i} className="h-1" />;
        return <p key={i}>{renderInline(line)}</p>;
      })}
    </div>
  );
}

function renderInline(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((p, i) =>
    p.startsWith("**") && p.endsWith("**")
      ? <strong key={i} className="font-semibold">{p.slice(2, -2)}</strong>
      : <span key={i}>{p}</span>
  );
}

/**
 * The clinic AI assistant widget. The conversation lives on the server, keyed
 * to the signed-in user: the widget loads it when opened, sends only the new
 * message, and asks the server to forget it on "clear". Nothing is kept in the
 * browser, so another person signing in on the same page starts from theirs.
 */
export default function AgentChat({ doctorName = "Doctor", doctorId }: Props) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  // The button floats where it was last dragged to, out of the way of whatever is under it.
  const button = useDraggableSpot("bs_assistant_spot", LAUNCHER_SIZE, () => setOpen((v) => !v));

  useEffect(() => {
    if (open) bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  const loadHistory = useCallback(async () => {
    try {
      const res = await apiFetch("/api/agent/chat");
      if (!res.ok) return;
      const data = (await res.json()) as { messages?: Message[] };
      setMessages(Array.isArray(data.messages) ? data.messages : []);
    } catch {
      /* keep whatever is shown; the next message will tell the user if the API is down */
    }
  }, []);

  // The server's conversation is the truth: load it when the panel opens or the
  // signed-in person changes (and show nothing of the previous person meanwhile).
  useEffect(() => {
    setMessages([]);
    if (open) void loadHistory();
  }, [open, doctorId, loadHistory]);

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || loading) return;
    setInput("");

    setMessages((prev) => [...prev, { role: "user", content: text }]);
    setLoading(true);

    try {
      const res = await apiFetch("/api/agent/chat", {
        method: "POST",
        body: JSON.stringify({ message: text }),
      });
      const data = await res.json();
      setMessages((prev) => [...prev, { role: "assistant", content: data.reply ?? t("agentChat.noResponse") }]);
    } catch {
      setMessages((prev) => [...prev, { role: "assistant", content: t("agentChat.failed") }]);
    } finally {
      setLoading(false);
    }
  };

  const clearConversation = async () => {
    setMessages([]);
    try {
      await apiFetch("/api/agent/chat", { method: "DELETE" });
    } catch {
      /* the next open reloads whatever the server still has */
    }
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  return (
    <>
      {/* Floating button: above a phone's bottom bar, and draggable anywhere (a tap opens the chat) */}
      <button
        type="button"
        {...button.handlers}
        style={button.style}
        className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] right-4 z-40 w-12 h-12 touch-none select-none lg:bottom-6 lg:right-6 bg-accent-blue-600 hover:bg-accent-blue-700 text-white rounded-full shadow-lg flex items-center justify-center transition-colors"
        title={t("agentChat.launcherHint")}
        aria-label={t("agentChat.title")}
        aria-expanded={open}
      >
        {open ? <FaTimes aria-hidden size={18} /> : <FaRobot aria-hidden size={20} />}
      </button>

      {/* Chat panel */}
      {open && (
        <div
          role="dialog"
          aria-label={t("agentChat.title")}
          className="fixed inset-x-3 bottom-[calc(8.5rem+env(safe-area-inset-bottom))] z-40 flex max-h-[calc(100dvh-11rem)] flex-col overflow-hidden rounded-lg border border-ink-200 bg-card shadow-xl sm:inset-x-auto sm:right-6 sm:w-[380px] lg:bottom-20 lg:max-h-[600px]"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-3 border-b border-ink-200 px-4 py-2.5">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink-900">{t("agentChat.title")}</p>
              <p className="text-xs text-ink-500">{t("agentChat.poweredBy")}</p>
            </div>
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={clearConversation}
                className="rounded-md p-2 text-ink-400 transition-colors hover:bg-ink-100 hover:text-ink-700"
                title={t("agentChat.clear")}
                aria-label={t("agentChat.clear")}
              >
                <FaTrash aria-hidden size={12} />
              </button>
              {/* The floating button may sit under the panel once dragged, so the panel closes itself. */}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-md p-2 text-ink-400 transition-colors hover:bg-ink-100 hover:text-ink-700"
                title={t("agentChat.close")}
                aria-label={t("agentChat.close")}
              >
                <FaTimes aria-hidden size={13} />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="min-h-[300px] max-h-[450px] flex-1 space-y-3 overflow-y-auto p-4">
            {messages.length === 0 && (
              <div className="py-4">
                <p className="text-sm text-ink-700">{t("agentChat.empty")}</p>
                <div className="mt-3 space-y-1">
                  {SUGGESTION_KEYS.map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => { setInput(t(key)); }}
                      className="block w-full rounded-md border border-ink-200 px-3 py-2 text-start text-[13px] text-ink-700 transition-colors hover:bg-ink-50 hover:text-ink-900"
                    >
                      {t(key)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={
                    m.role === "user"
                      ? "max-w-[85%] rounded-lg bg-ink-100 px-3 py-2 text-sm leading-relaxed text-ink-900"
                      : "max-w-[92%] text-sm leading-relaxed text-ink-800"
                  }
                >
                  {m.role === "assistant" ? <MarkdownText text={m.content} /> : m.content}
                </div>
              </div>
            ))}

            {loading && (
              <div role="status" aria-label={t("common.loading")} className="py-1 text-ink-400">
                <Spinner aria-hidden />
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div className="border-t border-ink-200 p-3">
            <div className="flex items-end gap-2">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKey}
                placeholder={t("agentChat.placeholder")}
                aria-label={t("agentChat.placeholder")}
                rows={1}
                className="max-h-28 flex-1 resize-none overflow-y-auto rounded-lg border border-ink-200 bg-card px-3 py-2 text-sm text-ink-900 placeholder:text-ink-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/15"
                style={{ lineHeight: "1.5" }}
              />
              <button
                type="button"
                onClick={sendMessage}
                disabled={!input.trim() || loading}
                aria-label={t("agentChat.send")}
                title={t("agentChat.send")}
                className="flex-shrink-0 rounded-lg bg-primary p-2.5 text-primary-foreground transition-colors hover:bg-brand-700 disabled:bg-ink-200 disabled:text-ink-500"
              >
                <FaPaperPlane aria-hidden size={14} className="rtl:-scale-x-100" />
              </button>
            </div>
            <p className="mt-1.5 text-center text-xs text-ink-400">
              {doctorName} · {t("agentChat.private")}
            </p>
          </div>
        </div>
      )}
    </>
  );
}
