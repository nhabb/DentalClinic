"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { inputClass } from "@/components/ui/FormField";
import { errorText } from "@/lib/api/request";
import { chatCustomReminder, previewAudience, type AudiencePreview, type AudienceQuery, type ChatProposal, type ChatTurn } from "@/lib/api/whatsapp";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/lib/i18n";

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
  const { t } = useTranslation();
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
      setError(errorText(err, t("remChat.noAnswer")));
      setTurns(turns);
      setInput(text);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-lg border border-ink-200 bg-ink-50/60 p-3">
      <label htmlFor="reminder-wish" className="mb-2 block text-sm font-medium text-ink-900">
        {t("remChat.describe")}
      </label>
      {turns.length > 0 && (
        <div className="mb-2 max-h-64 space-y-2 overflow-y-auto pe-1">
          {turns.map((turn, i) => (
            <div key={i} className={cn("flex", turn.role === "user" ? "justify-end" : "justify-start")}>
              <p className={cn("max-w-[85%] whitespace-pre-wrap rounded-lg px-3 py-2 text-sm", turn.role === "user" ? "bg-ink-200/70 text-ink-900" : "bg-card text-ink-800 ring-1 ring-ink-200")}>{turn.content}</p>
            </div>
          ))}
          {busy && (
            <div className="flex justify-start">
              <p className="rounded-lg bg-card px-3 py-2 text-sm text-ink-500 ring-1 ring-ink-200">{t("remChat.thinking")}</p>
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
          placeholder={turns.length ? t("remChat.answerPlaceholder") : t("remChat.examplePlaceholder")}
          disabled={busy}
          autoFocus
        />
        <Button size="sm" onClick={() => void send()} disabled={busy || input.trim().length < 3}>
          {t("agentChat.send")}
        </Button>
      </div>
      <p className="mt-2 text-xs text-ink-500">{t("remChat.hint")}</p>
      {error && <p className="mt-2 rounded-lg border border-brick-200 bg-brick-50 px-3 py-2 text-xs text-brick-800">{error}</p>}
    </div>
  );
}

/** Who a query reaches, for someone who will never read SQL: the sentence, the steps, the count and the names. The query itself never reaches the page, only its sealed ref. */
export function AudienceCard({ audience, preview, onClear }: { audience: AudienceQuery; preview: AudiencePreview | null; onClear?: () => void }) {
  const { t } = useTranslation();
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
        if (!gone) setFailed(errorText(err, t("remChat.queryFailed")));
      });
    return () => {
      gone = true;
    };
    // t is left out on purpose: a change of language must not run the query again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audience.ref, preview]);

  // The count is bold inside the sentence, wherever the language puts it.
  const [countBefore, countAfter] = loaded ? t(loaded.count === 1 ? "remChat.matchOne" : "remChat.matchMany").split("{n}") : ["", ""];

  return (
    <div className="space-y-3 rounded-lg border border-ink-200 p-3">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className="text-sm font-medium text-ink-900">{t("remChat.chosen")}</span>
        {onClear && (
          <button type="button" onClick={onClear} className="ms-auto text-xs font-medium text-brand-700 hover:underline">
            {t("remChat.useConditions")}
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
            <span className="text-ink-600">{t("remChat.nobody")}</span>
          ) : (
            <span className="text-ink-800">
              {countBefore}
              <strong className="tabular-nums">{loaded.count}</strong>
              {countAfter}
              {loaded.sample.length > 0 && (
                <>
                  : {loaded.sample.join(", ")}
                  {loaded.count > loaded.sample.length ? "…" : ""}
                </>
              )}
            </span>
          )
        ) : (
          <span className="text-ink-500">{t("remChat.counting")}</span>
        )}
      </div>
    </div>
  );
}
