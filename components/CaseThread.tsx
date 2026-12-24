"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, LockKeyhole, Send } from "lucide-react";

export type ThreadMessage = {
  id: number;
  sender_role: string;
  sender_name: string;
  body: string;
  created_at: string;
};

function fmt(iso: string) {
  try {
    return new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
  } catch {
    return iso;
  }
}

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "").join("") || "NX";
}

/**
 * Patient ↔ care-team thread, shared by the patient portal and the staff console.
 * Plain human messaging: no automated replies and no clinical advice. The endpoint,
 * authentication (private token vs staff session) and author name are decided server-side.
 */
export default function CaseThread({
  messages,
  sendUrl,
  extraBody,
  canSend,
  coordinator,
  onSent,
  note,
}: {
  messages: ThreadMessage[];
  sendUrl: string;
  extraBody?: Record<string, unknown>;
  canSend: boolean;
  coordinator?: string;
  onSent?: () => void | Promise<void>;
  note?: string;
}) {
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [local, setLocal] = useState<ThreadMessage[]>([]);
  const endRef = useRef<HTMLLIElement | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);

  // Drop optimistically-added messages once the server copy arrives via props.
  useEffect(() => {
    setLocal((prev) => (prev.length ? prev.filter((p) => !messages.some((m) => m.id === p.id)) : prev));
  }, [messages]);

  const merged = [...messages, ...local.filter((l) => !messages.some((m) => m.id === l.id))];

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [merged.length]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const text = body.trim();
    if (!text || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(sendUrl, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...(extraBody ?? {}), body: text }),
      });
      const j = await res.json();
      if (!res.ok || !j.ok) {
        setError(j?.error?.message ?? "Message could not be sent. Try again.");
      } else {
        setLocal((prev) => [...prev, { id: Number(j.data.id), sender_role: String(j.data.sender_role), sender_name: String(j.data.sender_name), body: String(j.data.body), created_at: String(j.data.createdAt) }]);
        setBody("");
        endRef.current?.scrollIntoView({ block: "nearest" });
        await onSent?.();
      }
    } catch {
      setError("Network error. Your message was not sent.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[16px] font-semibold text-[#2b211a]">Messages{coordinator ? <span className="ml-2 text-[12px] font-normal text-[#6f5d4c]">with {coordinator}</span> : null}</h2>
        <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] text-[#7f6c58]"><LockKeyhole size={11} /> private thread · {merged.length} message{merged.length === 1 ? "" : "s"}</span>
      </div>

      <ul ref={listRef} className="scrollbar-thin mt-4 max-h-[380px] space-y-3 overflow-y-auto pr-1" aria-live="polite">
        {merged.length === 0 && (
          <li className="rounded-2xl border border-dashed border-[#3a2c22]/10 px-4 py-6 text-center text-[12.5px] text-[#6f5d4c]">
            No messages yet. Ask about your visa file, travel, appointments or documents — a named coordinator replies, usually within one working day.
          </li>
        )}
        {merged.map((m) => {
          const mine = m.sender_role === "patient";
          return (
            <li key={m.id} className={`flex items-end gap-2.5 ${mine ? "flex-row-reverse" : ""}`}>
              <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full font-mono text-[10px] font-semibold ${mine ? "bg-[#3a2c22]/10 text-[#33281f]" : "bg-[#b9502b]/20 text-[#a5461f]"}`}>
                {initials(m.sender_name)}
              </span>
              <div className={`max-w-[82%] rounded-2xl border px-4 py-3 ${mine ? "rounded-br-md border-[#3a2c22]/10 bg-[#3a2c22]/[0.06]" : "rounded-bl-md border-[#b9502b]/20 bg-[#b9502b]/[0.07]"}`}>
                <div className={`flex flex-wrap items-baseline gap-x-2 text-[11px] ${mine ? "justify-end" : ""}`}>
                  <span className="font-semibold text-[#5a493b]">{m.sender_name}</span>
                  <span className="font-mono text-[10px] text-[#8d7a65]">{fmt(m.created_at)}</span>
                </div>
                <p className="mt-1 whitespace-pre-wrap text-[13px] leading-relaxed text-[#2b211a]">{m.body}</p>
              </div>
            </li>
          );
        })}
        <li ref={endRef} aria-hidden className="h-px" />
      </ul>

      {canSend ? (
        <form onSubmit={send} className="mt-4 border-t border-[#3a2c22]/8 pt-4">
          <label htmlFor={`thread-${sendUrl}`} className="sr-only">Write a message</label>
          <textarea
            id={`thread-${sendUrl}`}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={2}
            maxLength={2000}
            placeholder={note ?? "Write a message to your care coordinator…"}
            className="field resize-none"
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send(e);
            }}
          />
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] leading-relaxed text-[#8d7a65]">
              {body.length > 0 ? `${body.length}/2000 · ⌘↵ to send` : "Routed to your named coordinator. Not for emergencies — call local emergency services."}
            </span>
            <button type="submit" disabled={busy || body.trim().length === 0} className="btn-ghost !py-2 !text-[12px] disabled:opacity-50">
              {busy ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />} Send message
            </button>
          </div>
          {error && <p className="mt-2 text-[12px] text-[#aa4136]" role="alert">{error}</p>}
        </form>
      ) : (
        <p className="mt-3 border-t border-[#3a2c22]/8 pt-3 text-[11.5px] text-[#8d7a65]">Your role can read this thread but cannot send messages.</p>
      )}
    </div>
  );
}
