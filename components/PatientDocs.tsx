"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Clock3, FileText, Loader2, Upload } from "lucide-react";

type Doc = {
  id: number;
  name: string;
  category: string;
  status: string;
  required: number;
  uploaded_at: string | null;
  verified_at: string | null;
  verified_by: string | null;
  rejection_reason: string | null;
};

const STATUS: Record<string, { label: string; cls: string }> = {
  pending: { label: "Pending", cls: "border-[#3a2c22]/15 text-[#6f5d4c]" },
  uploaded: { label: "Uploaded · in review", cls: "border-[#a0661a]/35 text-[#a0661a] bg-[#a0661a]/[0.08]" },
  verified: { label: "Verified", cls: "border-[#b9502b]/35 text-[#a5461f] bg-[#b9502b]/[0.08]" },
  rejected: { label: "Needs re-upload", cls: "border-[#aa4136]/35 text-[#aa4136] bg-[#aa4136]/[0.08]" },
};

export default function PatientDocs({ refCode, token, docs }: { refCode: string; token: string; docs: Doc[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [justUploaded, setJustUploaded] = useState<string | null>(null);

  async function upload(doc: Doc) {
    setBusy(doc.name);
    setError(null);
    setJustUploaded(null);
    try {
      const res = await fetch(`/api/patient/${refCode}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token, documentName: doc.name }),
      });
      const j = await res.json();
      if (!res.ok || !j.ok) {
        setError(j?.error?.message ?? "Upload failed. Please try again.");
      } else {
        setJustUploaded(doc.name);
        router.refresh();
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  const verified = docs.filter((d) => d.status === "verified").length;
  const rejected = docs.filter((d) => d.status === "rejected").length;

  return (
    <div>
      <div className="flex items-center justify-between">
        <h2 className="text-[16px] font-semibold text-[#2b211a]">Documents</h2>
        <span className="font-mono text-[11px] text-[#6f5d4c]">
          {verified}/{docs.length} verified{rejected > 0 ? ` · ${rejected} needs attention` : ""}
        </span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#3a2c22]/8" role="progressbar" aria-valuemin={0} aria-valuemax={docs.length} aria-valuenow={verified} aria-label="Documents verified">
        <div className="h-full rounded-full bg-[#b9502b] transition-all duration-700" style={{ width: `${(verified / Math.max(1, docs.length)) * 100}%` }} />
      </div>
      <p className="mt-2.5 text-[12px] leading-relaxed text-[#7f6c58]">
        This prototype records upload metadata only — no file leaves your device. In production, files are encrypted, scanned
        and stored in a secure India-based location with access limited to your granted care team.
      </p>
      {error && <p className="mt-2 text-[12px] text-[#aa4136]" role="alert">{error}</p>}
      <ul className="mt-4 space-y-2.5">
        {docs.map((d) => {
          const s = STATUS[d.status] ?? STATUS.pending;
          return (
            <li key={d.id} className={`rounded-2xl border px-4 py-3 ${d.status === "rejected" ? "border-[#aa4136]/30 bg-[#aa4136]/[0.04]" : "border-[#3a2c22]/8 bg-[#3a2c22]/[0.02]"}`}>
              <div className="flex flex-wrap items-center gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#3a2c22]/[0.05] text-[#a5461f]">
                  {d.status === "verified" ? <CheckCircle2 size={17} className="text-[#b9502b]" /> : d.status === "uploaded" ? <Clock3 size={17} className="text-[#a0661a]" /> : d.status === "rejected" ? <AlertCircle size={17} className="text-[#aa4136]" /> : <FileText size={17} />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-[13.5px] font-medium text-[#2b211a]">
                    {d.name} {d.required ? <span className="text-[#aa4136]">*</span> : <span className="text-[11px] text-[#8d7a65]">(optional)</span>}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[#7f6c58]">
                    <span>{d.category}</span>
                    <span className={`rounded-full border px-2 py-0.5 text-[10.5px] ${s.cls}`}>{s.label}</span>
                    {d.verified_by && <span>by {d.verified_by}</span>}
                  </div>
                </div>
                {d.status !== "verified" && (
                  <button
                    type="button"
                    onClick={() => upload(d)}
                    disabled={busy !== null}
                    className="btn-ghost !px-3.5 !py-2 !text-[12px] disabled:opacity-50"
                  >
                    {busy === d.name ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
                    {d.status === "uploaded" ? "Re-upload" : d.status === "rejected" ? "Upload a new copy" : "Upload"}
                  </button>
                )}
              </div>
              {d.status === "rejected" && (
                <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-[#aa4136]/25 bg-[#aa4136]/[0.07] px-3 py-2 text-[12px] leading-relaxed text-[#8c3229]">
                  <AlertCircle size={13} className="mt-0.5 shrink-0" />
                  <span><span className="font-semibold">Your coordinator asked for a new copy:</span> {d.rejection_reason || "Please upload a clearer copy."}</span>
                </div>
              )}
              {justUploaded === d.name && d.status === "uploaded" && (
                <p className="mt-2 text-[11.5px] text-[#2f6149]" role="status">Uploaded — your coordinator will review it shortly.</p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
