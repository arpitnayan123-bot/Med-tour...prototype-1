/**
 * Patient-portal presentation layer.
 *
 * The database keeps a full case bundle for staff workflows. This module maps it
 * to the plain-language, patient-facing view used by the private portal page and
 * the token-authenticated patient API. It never exposes internal provider names,
 * coordinator identities, internal cost data, raw payment rails or internal
 * timeline notes.
 */

type RawView = {
  case: Record<string, any>;
  documents: any[];
  events: any[];
  messages: any[];
  refunds: any[];
  consents: any[];
  visa?: any;
};

const usd = (n: number) => `$${Math.round(Number(n) || 0).toLocaleString("en-US")}`;

function documentName(title: string) {
  return String(title || "").replace(/^Document (?:verified|rejected):\s*/i, "");
}

type TimelineEvent = {
  id: number;
  type: string;
  title: string;
  detail: string;
  actor: string;
  created_at: string;
};

function safeTimeline(raw: RawView): TimelineEvent[] {
  const c = raw.case;
  const total = [c.tariffUsd, c.platformFeeUsd, c.travelUsd, c.visaUsd].reduce((sum, n) => sum + Number(n || 0), 0);
  const out: TimelineEvent[] = [];

  for (const e of raw.events) {
    const type = String(e.type || "");
    let title = "";
    let detail = "";
    let actor = "Care team";

    switch (type) {
      case "case_created":
        title = "Care request received";
        detail = `${String(c.corridor || "Care corridor")} · ${String(c.procedureName || "care request")}`;
        actor = "You";
        break;
      case "quote_shared":
        title = "Indicative quote prepared";
        detail = `${usd(total)} indicative total — final itemised quote after clinical review.`;
        actor = "Nexura";
        break;
      case "documents_requested":
        title = "Medical reports requested";
        detail = "Your reports are being reviewed for a hospital second opinion.";
        actor = "Care coordinator";
        break;
      case "visa_filed":
        title = "Visa & travel plan started";
        detail = `${String(raw.visa?.type || "Visa")} · ${String(c.departureCity || "Departure city")} to ${String(c.hospitalCity || "treatment city")}`;
        actor = "Care coordinator";
        break;
      case "admitted":
        title = "Admitted at hospital";
        detail = "Admission details are confirmed by your treating hospital.";
        actor = "Hospital partner";
        break;
      case "discharged":
        title = "Discharged with fit-to-fly summary";
        detail = "Discharge summary issued; follow-up scheduled.";
        actor = "Hospital partner";
        break;
      case "follow_up":
        title = "Tele-follow-up completed";
        detail = "You are recovering at home; a 30-day check-in is booked.";
        actor = "Care team";
        break;
      case "document_verified":
        title = `Document verified: ${documentName(String(e.title || ""))}`;
        detail = "Checked by our care team.";
        actor = "Care team";
        break;
      case "document_rejected":
        title = `Document needs attention: ${documentName(String(e.title || ""))}`;
        detail = String(e.detail || "").replace(/^Reason:\s*/i, "Reason: ");
        actor = "Care team";
        break;
      case "stage_advanced":
        title = String(e.title || "Care stage updated");
        detail = String(e.detail || "");
        actor = "Care team";
        break;
      case "message_received":
        title = "Message from you";
        detail = "New message in your private thread.";
        actor = "You";
        break;
      case "message_sent":
        title = "Message from your care team";
        detail = "Reply sent in your private thread.";
        actor = "Care coordinator";
        break;
      case "privacy_requested":
        title = String(e.title || "Privacy request received");
        detail = "Our privacy team will review your request and contact you if identity confirmation is needed.";
        actor = "You";
        break;
      case "privacy_erased":
        title = "Patient identifiers erased";
        detail = "Your identifiers were removed. Records the law requires us to keep are retained under your case reference only.";
        actor = "Privacy team";
        break;
      case "refund_requested":
        title = "Refund request received";
        detail = String(e.detail || "");
        actor = "Care team";
        break;
      case "refund_updated":
        title = String(e.title || "Refund update");
        detail = String(e.detail || "");
        actor = "Care team";
        break;
      case "refund_failed":
        title = "Refund update";
        detail = "We could not complete this refund automatically. Our care team will contact you.";
        actor = "Care team";
        break;
      // Internal workflow events never belong in the patient timeline.
      case "note_added":
      case "payment_hold":
      default:
        continue;
    }

    out.push({
      id: Number(e.id),
      type,
      title,
      detail: detail.trim(),
      actor,
      created_at: String(e.created_at || ""),
    });
  }

  return out;
}

export function publicPatientView(raw: RawView) {
  const c = raw.case;
  return {
    case: {
      ref: String(c.ref),
      patientName: String(c.patientName || ""),
      corridor: String(c.corridor || ""),
      procedureId: String(c.procedureId || ""),
      procedureName: String(c.procedureName || ""),
      hospitalCity: String(c.hospitalCity || ""),
      travelTier: String(c.travelTier || "essential"),
      companions: Number(c.companions || 0),
      departureCity: c.departureCity ? String(c.departureCity) : null,
      stage: String(c.stage || ""),
      createdAt: String(c.createdAt || ""),
      tariffUsd: Number(c.tariffUsd || 0),
      platformFeeUsd: Number(c.platformFeeUsd || 0),
      travelUsd: Number(c.travelUsd || 0),
      visaUsd: Number(c.visaUsd || 0),
      totalUsd: Number(c.totalUsd || 0),
      visaRequired: Boolean(raw.visa?.required),
    },
    documents: raw.documents.map((d) => ({
      id: Number(d.id),
      name: String(d.name),
      category: String(d.category),
      status: String(d.status),
      required: Number(d.required),
      uploaded_at: d.uploaded_at ? String(d.uploaded_at) : null,
      verified_at: d.verified_at ? String(d.verified_at) : null,
      verified_by: d.verified_by ? "Care team" : null,
      rejection_reason: d.rejection_reason ? String(d.rejection_reason) : null,
    })),
    events: safeTimeline(raw),
    messages: raw.messages.map((m) => ({
      id: Number(m.id),
      sender_role: String(m.sender_role),
      sender_name: m.sender_role === "patient" ? String(m.sender_name) : "Care coordinator",
      body: String(m.body),
      created_at: String(m.created_at),
    })),
    refunds: raw.refunds.map((r) => ({
      id: Number(r.id),
      amount_usd: Number(r.amount_usd),
      reason: String(r.reason || ""),
      status: String(r.status || ""),
      requested_at: String(r.requested_at || ""),
      updated_at: String(r.updated_at || ""),
    })),
    consents: raw.consents.map((con) => ({
      id: Number(con.id),
      purposes: String(con.purposes || ""),
      granted_at: String(con.granted_at || ""),
    })),
    visa: raw.visa,
  };
}
