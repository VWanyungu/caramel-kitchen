import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowUp, Trash2 } from "lucide-react";
import { Button } from "../ui";
import { ApiError, apiDelete, apiGet, apiPost } from "../../lib/api";
import { usePremiumModal } from "../../context/PremiumModalContext";
import { parseReply, type Reply } from "./parseReply";

interface Message extends Reply {
  role: "user" | "assistant";
}

const SUGGESTIONS = [
  "What can I cook tonight?",
  "Suggest a substitute for buttermilk",
  "Give me a high-protein breakfast",
];

function errorText(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 429) return "Too many messages. Wait a minute and try again.";
    if (error.status === 503) return "The AI chef is unavailable right now. Try again shortly.";
    return error.message;
  }
  return "Could not reach the kitchen. Check your connection and try again.";
}

export function ChefChat({ userId }: { userId: string }) {
  const { openPremiumModal } = usePremiumModal();
  const storageKey = `ai_session:${userId}`;
  const [sessionId, setSessionId] = useState(() => localStorage.getItem(storageKey));
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(sessionId !== null);
  const [historyError, setHistoryError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [error, setError] = useState("");
  const logRef = useRef<HTMLDivElement>(null);
  const busy = loading || sending || clearing;

  // Restores the saved session on mount and on retry; new sessions start empty, so sessionId is not a dependency.
  useEffect(() => {
    const id = localStorage.getItem(storageKey);
    if (!id) return;
    let cancelled = false;
    apiGet<{ data: { messages: { role: Message["role"]; content: string }[] } }>(
      `/ai/history/${encodeURIComponent(id)}`,
    )
      .then(({ data }) => {
        if (cancelled) return;
        setMessages(
          data.messages
            .map((m) => ({
              role: m.role,
              ...(m.role === "assistant" ? parseReply(m.content) : { text: m.content, recipeIds: [] }),
            }))
            .filter((m) => m.text),
        );
        setHistoryError("");
      })
      .catch((e: unknown) => {
        if (!cancelled) setHistoryError(errorText(e));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [storageKey, attempt]);

  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [messages, sending]);

  function fail(e: unknown) {
    if (e instanceof ApiError && e.status === 402) openPremiumModal({ featureName: "AI chef" });
    setError(errorText(e));
  }

  async function send(text: string) {
    const message = text.trim();
    if (!message || busy) return;
    const mine: Message = { role: "user", text: message, recipeIds: [] };
    setMessages((all) => [...all, mine]);
    setDraft("");
    setError("");
    setSending(true);
    try {
      const { data } = await apiPost<{
        data: { session_id: string; reply: string; recipe_ids: string[]; tip: string | null };
      }>("/ai/chat", { message, session_id: sessionId ?? undefined });
      localStorage.setItem(storageKey, data.session_id);
      setSessionId(data.session_id);
      if (typeof data.reply !== "string" || !data.reply.trim()) {
        throw new ApiError(200, { message: "The AI chef sent an empty reply. Try again." });
      }
      setMessages((all) => [
        ...all,
        { role: "assistant", text: data.reply, recipeIds: data.recipe_ids ?? [], tip: data.tip ?? undefined },
      ]);
    } catch (e) {
      setMessages((all) => all.filter((m) => m !== mine));
      setDraft(message);
      fail(e);
    } finally {
      setSending(false);
    }
  }

  async function clear() {
    setClearing(true);
    setError("");
    try {
      if (sessionId) await apiDelete(`/ai/session/${encodeURIComponent(sessionId)}`);
      localStorage.removeItem(storageKey);
      setSessionId(null);
      setMessages([]);
      setHistoryError("");
    } catch (e) {
      fail(e);
    } finally {
      setClearing(false);
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    void send(draft);
  }

  return (
    <section className="card mt-8 flex flex-col gap-4" aria-label="Chat with the AI chef">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-xl font-bold text-ink">Conversation</h2>
        <Button
          variant="ghost"
          size="sm"
          icon={<Trash2 size={14} aria-hidden />}
          onClick={() => void clear()}
          disabled={busy || (!sessionId && messages.length === 0)}
        >
          {clearing ? "Clearing..." : "Clear session"}
        </Button>
      </div>

      {historyError && (
        <div role="alert" className="flex flex-wrap items-center gap-2 text-sm text-red-600 dark:text-red-400">
          <span>Could not load your earlier messages. {historyError}</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setHistoryError("");
              setLoading(true);
              setAttempt((n) => n + 1);
            }}
          >
            Retry
          </Button>
        </div>
      )}

      <div
        ref={logRef}
        role="log"
        aria-busy={loading || sending}
        tabIndex={0}
        aria-label="Messages"
        className="flex h-[50dvh] min-h-72 flex-col gap-3 overflow-y-auto rounded-2xl focus-visible:outline-2 focus-visible:outline-caramel"
      >
        {loading && <p className="m-auto text-sm text-muted">Loading your conversation...</p>}

        {!loading && messages.length === 0 && (
          <div className="m-auto flex flex-col items-center gap-3 text-center">
            <p className="text-sm text-muted">Ask about recipes, substitutions or technique.</p>
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => void send(s)}
                disabled={busy}
                className="cursor-pointer rounded-full bg-surface px-4 py-2 text-xs font-semibold text-ink transition-colors hover:bg-caramel/10 focus-visible:outline-2 focus-visible:outline-caramel disabled:opacity-50"
              >
                {s}
              </button>
            ))}
          </div>
        )}

        {messages.map((m, i) => (
          <div
            key={i}
            className={`max-w-[85%] shrink-0 rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap text-ink [overflow-wrap:anywhere] ${
              m.role === "user" ? "self-end bg-caramel/15" : "self-start bg-surface"
            }`}
          >
            <span className="sr-only">{m.role === "user" ? "You: " : "AI chef: "}</span>
            {m.text}
            {m.tip && <p className="mt-2 text-muted">Tip: {m.tip}</p>}
            {m.recipeIds.length > 0 && (
              <p className="mt-2 flex flex-wrap gap-3">
                {m.recipeIds.map((id, n) => (
                  <Link key={id} to={`/recipes/${encodeURIComponent(id)}`} className="font-semibold text-caramel underline">
                    View recipe {n + 1}
                  </Link>
                ))}
              </p>
            )}
          </div>
        ))}

        {sending && (
          <p className="shrink-0 self-start rounded-2xl bg-surface px-4 py-3 text-sm text-muted motion-safe:animate-pulse">
            The chef is thinking...
          </p>
        )}
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      <form onSubmit={submit} className="flex items-end gap-2">
        <label htmlFor="chef-message" className="sr-only">
          Message the AI chef
        </label>
        <textarea
          id="chef-message"
          rows={2}
          maxLength={2000}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              void send(draft);
            }
          }}
          placeholder="Ask the chef..."
          className="field min-w-0 flex-1 resize-none"
        />
        <Button type="submit" variant="primary" disabled={busy || !draft.trim()} aria-label="Send message">
          <ArrowUp size={16} aria-hidden />
        </Button>
      </form>
    </section>
  );
}
