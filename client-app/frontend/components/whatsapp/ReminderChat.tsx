"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { inputClass } from "@/components/ui/FormField";
import { errorText } from "@/lib/api/request";
import { chatCustomReminder, previewAudience, type AudiencePreview, type AudienceQuery, type ChatProposal, type ChatTurn } from "@/lib/api/whatsapp";
import { cn } from "@/lib/utils";

/*
 * The conversation that builds a reminder, and the card that lets a
 * non-coder verify what the assistant understood.
 *
 * The clinic says what it wants in its own words. The assistant asks back
 * when the wish could mean two things ("the same tooth, or any crown?"),
 * then proposes the parts: when, who, the wording. When "who" is more than
 * the condition menu can say, it comes as a query the assistant wrote,
 * shown here as one sentence and a few plain steps with the count and the
 * first names it reaches today, never as SQL (the page only holds a sealed
 * reference to the query). Nothing is saved by talking; the admin reads,
 * changes what they like, and presses Add.
 */

export function ReminderChat({ onProposal }: { onProposal: (draft: ChatProposal, note: string) => void }) {
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [turns, busy]);

  const send = async () => {
    const text = input.trim();
    if (text.length < 3 || busy) return;
    const next: ChatTurn[] = [...turns, { role: "user", content: text }];
    setTurns(next);
    setInput("");
    setError("");
    setBusy(true);
    try {
      const reply = await chatCustomReminder(next);
      setTurns([...next, { role: "assistant", content: reply.text }]);
      if (reply.kind === "proposal" && reply.draft) onProposal(reply.draft, reply.text);
    } catch (err) {
      setError(errorText(err, "The assistant did not answer; try again or fill the parts by hand."));
      setTurns(turns);
      setInput(text);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-lg border border-ink-200 bg-ink-50/60 p-3">
      <label htmlFor="reminder-wish" className="mb-2 block text-sm font-medium text-ink-900">
        Describe the reminder
      </label>
      {turns.length > 0 && (
        <div className="mb-2 max-h-64 space-y-2 overflow-y-auto pe-1">
          {turns.map((t, i) => (
            <div key={i} className={cn("flex", t.role === "user" ? "justify-end" : "justify-start")}>
              <p className={cn("max-w-[85%] whitespace-pre-wrap rounded-lg px-3 py-2 text-sm", t.role === "user" ? "bg-ink-200/70 text-ink-900" : "bg-card text-ink-800 ring-1 ring-ink-200")}>{t.content}</p>
            </div>
          ))}
          {busy && (
            <div className="flex justify-start">
              <p className="rounded-lg bg-card px-3 py-2 text-sm text-ink-500 ring-1 ring-ink-200">Thinking…</p>
            </div>
          )}
          <div ref={endRef} />
        </div>
      )}
      <div className="flex items-end gap-2">
        <textarea
          id="reminder-wish"
          value={input}
          // The API takes at most 3,000 characters a turn (ChatTurnDto).
          maxLength={3000}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void send();
            }
          }}
          rows={turns.length ? 1 : 2}
          className={cn(inputClass, "resize-y")}
          placeholder={turns.length ? "Answer, or change your mind…" : "e.g. Patients who had a root canal but no crown on that tooth: remind them on 1 December"}
          disabled={busy}
          autoFocus
        />
        <Button size="sm" onClick={() => void send()} disabled={busy || input.trim().length < 3}>
          Send
        </Button>
      </div>
      <p className="mt-2 text-xs text-ink-500">It may ask a question first. Nothing is saved until you press Add reminder.</p>
      {error && <p className="mt-2 rounded-lg border border-brick-200 bg-brick-50 px-3 py-2 text-xs text-brick-800">{error}</p>}
    </div>
  );
}

/** Who a query reaches, for someone who will never read SQL: the sentence, the steps, the count and the names. The query itself never reaches the page, only its sealed ref. */
export function AudienceCard({ audience, preview, onClear }: { audience: AudienceQuery; preview: AudiencePreview | null; onClear?: () => void }) {
  const [loaded, setLoaded] = useState<AudiencePreview | null>(preview);
  const [failed, setFailed] = useState("");
  useEffect(() => {
    setLoaded(preview);
    setFailed("");
    if (preview) return;
    let gone = false;
    previewAudience(audience.ref)
      .then((p) => {
        if (!gone) setLoaded(p);
      })
      .catch((err) => {
        if (!gone) setFailed(errorText(err, "Could not run the query."));
      });
    return () => {
      gone = true;
    };
  }, [audience.ref, preview]);

  return (
    <div className="space-y-3 rounded-lg border border-ink-200 p-3">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className="text-sm font-medium text-ink-900">Chosen by the assistant</span>
        {onClear && (
          <button type="button" onClick={onClear} className="ms-auto text-xs font-medium text-brand-700 hover:underline">
            Use conditions instead
          </button>
        )}
      </div>
      <p className="text-sm text-ink-900">{audience.summary.charAt(0).toUpperCase() + audience.summary.slice(1)}</p>
      {audience.steps.length > 0 && (
        <ol className="list-decimal space-y-1 ps-5 text-sm text-ink-700 marker:text-ink-400">
          {audience.steps.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ol>
      )}
      <div className="border-t border-ink-100 pt-2 text-sm">
        {failed ? (
          <span className="text-brick-700">{failed}</span>
        ) : loaded ? (
          loaded.count === 0 ? (
            <span className="text-ink-600">Matches nobody today; patients are reached as they start to match.</span>
          ) : (
            <span className="text-ink-800">
              <strong className="tabular-nums">{loaded.count}</strong> patient{loaded.count === 1 ? "" : "s"} match today
              {loaded.sample.length > 0 && (
                <>
                  : {loaded.sample.join(", ")}
                  {loaded.count > loaded.sample.length ? "…" : ""}
                </>
              )}
            </span>
          )
        ) : (
          <span className="text-ink-500">Counting who matches today…</span>
        )}
      </div>
    </div>
  );
}
