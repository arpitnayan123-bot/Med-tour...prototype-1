"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  Filter,
  Minus,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  CONDITION_STATUS_LABEL,
  CONDITION_STATUS_NOTE,
  PRICE_CONDITIONS,
  PRICE_COUNTRIES,
  PRICE_COUNTRY_CODES,
  PRICE_DISCLAIMER,
  PRICE_SPECIALTIES,
  PRICE_TYPE_LABEL,
  REQUEST_QUOTE_LABEL,
  formatVerifiedAmount,
  isVerifiedPrice,
  pricePublicationStats,
  type ConditionStatus,
  type PriceCell,
  type PriceCondition,
  type PriceCountry,
} from "@/lib/price-comparison";

const STATUS_FILTERS: { value: "all" | ConditionStatus; label: string }[] = [
  { value: "all", label: "All stages" },
  { value: "pilot", label: "Pilot candidate" },
  { value: "next", label: "Next after gate" },
  { value: "later", label: "Later phase" },
  { value: "future", label: "Future module" },
];

const STATUS_CHIP: Record<ConditionStatus, string> = {
  pilot: "status-chip status-pilot",
  next: "status-chip status-next",
  later: "status-chip status-later",
  future: "status-chip status-future",
};

function ScopeList({ condition }: { condition: PriceCondition }) {
  return (
    <div className="scope-lists">
      <div>
        <div className="scope-heading">Candidate inclusions</div>
        <ul>
          {condition.candidateIncludes.map((item) => (
            <li key={item}>
              <Check size={12} aria-hidden /> {item}
            </li>
          ))}
        </ul>
      </div>
      <div>
        <div className="scope-heading">Candidate exclusions</div>
        <ul>
          {condition.candidateExcludes.map((item) => (
            <li key={item}>
              <Minus size={12} aria-hidden /> {item}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function ScopeDetails({ condition }: { condition: PriceCondition }) {
  return (
    <details className="scope-details">
      <summary>
        <span>Candidate scope</span>
        <ChevronDown size={13} aria-hidden className="scope-chevron" />
      </summary>
      <div className="scope-panel">
        <p className="scope-note">
          Not a confirmed package. Scope is verified with the clinician and provider before a price can be published.
        </p>
        <ScopeList condition={condition} />
        <div className="scope-compare">
          <span className="mono-label">Comparability key</span>
          <ul>
            {condition.scopeRequirements.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </div>
      </div>
    </details>
  );
}

function PriceCellView({
  condition,
  cell,
  country,
}: {
  condition: PriceCondition;
  cell: PriceCell;
  country: PriceCountry;
}) {
  const verified = isVerifiedPrice(cell);
  return (
    <div
      className={`price-cell ${verified ? "is-verified" : "is-request"}`}
      data-price-state={verified ? "verified" : "request"}
      data-country={country.code}
    >
      <div className="price-amount">
        {verified ? formatVerifiedAmount(cell.amount, country.currency) : REQUEST_QUOTE_LABEL}
      </div>
      <div className="price-type">
        {verified ? PRICE_TYPE_LABEL[cell.priceType] : "Not yet verified · final quote after clinical review"}
      </div>
      {verified ? (
        <div className="price-meta">
          <span>Source {cell.sourceId ?? "recorded in register"}</span>
          <span>{cell.priceDate ?? "date recorded"}</span>
        </div>
      ) : (
        <p className="price-note">{cell.note}</p>
      )}
      <ScopeDetails condition={condition} />
    </div>
  );
}

function VerificationCell({ condition }: { condition: PriceCondition }) {
  const anyVerified = PRICE_COUNTRY_CODES.some((code) => isVerifiedPrice(condition.cells[code]));
  return (
    <div className="verify-cell">
      <span className={`status-chip ${anyVerified ? "status-live" : "status-future"}`}>
        {anyVerified ? "Source captured" : "Awaiting verified source"}
      </span>
      <div className="verify-line">
        <span>Comparability</span>
        <strong>{anyVerified ? "Review required per country" : "Not comparable yet"}</strong>
      </div>
      <div className="verify-line">
        <span>Last reviewed</span>
        <strong>{anyVerified ? "See cell date" : "Pending verification"}</strong>
      </div>
      {condition.scopeNote && <p className="verify-note">{condition.scopeNote}</p>}
    </div>
  );
}

export default function PriceComparison() {
  const [query, setQuery] = useState("");
  const [specialty, setSpecialty] = useState("all");
  const [status, setStatus] = useState<"all" | ConditionStatus>("all");

  const stats = useMemo(() => pricePublicationStats(), []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PRICE_CONDITIONS.filter((c) => {
      if (specialty !== "all" && c.specialty !== specialty) return false;
      if (status !== "all" && c.status !== status) return false;
      if (!q) return true;
      const haystack = [c.name, c.shortName, c.specialty, ...c.scopeRequirements]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [query, specialty, status]);

  const hasFilters = query.trim() !== "" || specialty !== "all" || status !== "all";

  function clearFilters() {
    setQuery("");
    setSpecialty("all");
    setStatus("all");
  }

  return (
    <section aria-labelledby="comparison-heading" className="scroll-mt-28">
      <div className="notice-bar" role="note">
        <span className="notice-icon" aria-hidden>
          <ShieldCheck size={16} />
        </span>
        <div>
          <div className="text-[13.5px] font-semibold text-[#0b2545]">{PRICE_DISCLAIMER}</div>
          <p className="mt-0.5 text-[12.5px] leading-relaxed text-[#3c5060]">
            {stats.publishedCells} of {stats.totalCells} country prices across {stats.procedures} procedures are
            verified and published. Every other cell reads <b>{REQUEST_QUOTE_LABEL}</b> — never zero, never an estimate.
          </p>
        </div>
      </div>

      <div className="mt-6 flex flex-col justify-between gap-3 md:flex-row md:items-end">
        <div>
          <div className="mono-label text-[#a5461f]">Compare by procedure</div>
          <h2 id="comparison-heading" className="font-display mt-2 text-[34px] leading-[1.02] text-[#152531] sm:text-[42px]">
            UK · Turkey · India, like-for-like.
          </h2>
        </div>
        <p className="max-w-[420px] text-[12.5px] leading-relaxed text-[#4c6070]">
          Table on desktop, cards on mobile — same content, same order. Filters work offline of any price data; currency and
          price-type filters unlock only when verified prices are published.
        </p>
      </div>

      {/* filters */}
      <form
        className="filter-bar mt-7"
        role="search"
        aria-label="Filter procedures"
        onSubmit={(e) => e.preventDefault()}
      >
        <div className="filter-field filter-search">
          <label htmlFor="price-search" className="mono-label text-[#4c6070]">
            Search procedure or scope
          </label>
          <div className="relative mt-1.5">
            <Search size={15} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#5c7181]" />
            <input
              id="price-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. knee, CABG, assessment"
              className="field !pl-9"
              maxLength={80}
              autoComplete="off"
            />
          </div>
        </div>

        <div className="filter-field">
          <label htmlFor="price-specialty" className="mono-label text-[#4c6070]">
            Specialty
          </label>
          <select
            id="price-specialty"
            className="field mt-1.5"
            value={specialty}
            onChange={(e) => setSpecialty(e.target.value)}
          >
            <option value="all">All specialties</option>
            {PRICE_SPECIALTIES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-field">
          <label htmlFor="price-status" className="mono-label text-[#4c6070]">
            Pathway stage
          </label>
          <select
            id="price-status"
            className="field mt-1.5"
            value={status}
            onChange={(e) => setStatus(e.target.value as "all" | ConditionStatus)}
          >
            {STATUS_FILTERS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-field">
          <label htmlFor="price-currency" className="mono-label text-[#4c6070]">
            Currency
          </label>
          <select id="price-currency" className="field mt-1.5" disabled aria-describedby="price-filter-note">
            <option>Original currency</option>
          </select>
        </div>

        <div className="filter-field">
          <label htmlFor="price-type" className="mono-label text-[#4c6070]">
            Price type
          </label>
          <select id="price-type" className="field mt-1.5" disabled aria-describedby="price-filter-note">
            <option>All types</option>
          </select>
        </div>
      </form>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p id="price-filter-note" className="text-[11.5px] leading-relaxed text-[#5c7181]">
          <Filter size={12} aria-hidden className="mr-1 inline" />
          Currency and price-type filters unlock when verified prices are published.
        </p>
        <div className="flex items-center gap-3">
          <p className="text-[12px] font-medium text-[#3c5060]" role="status" aria-live="polite">
            Showing {filtered.length} of {PRICE_CONDITIONS.length} procedures
          </p>
          {hasFilters && (
            <button type="button" onClick={clearFilters} className="btn-glass-sm">
              <X size={13} aria-hidden /> Clear filters
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card mt-8 p-8 text-center">
          <h3 className="font-display text-[28px] leading-tight text-[#152531]">No procedures match these filters.</h3>
          <p className="mx-auto mt-2 max-w-[460px] text-[13px] leading-relaxed text-[#4c6070]">
            Clear the filters to see all {PRICE_CONDITIONS.length} procedures, or start a care request and a coordinator
            will confirm availability and scope.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <button type="button" onClick={clearFilters} className="btn-ghost btn-md">
              Clear filters
            </button>
            <Link href="/book" className="btn-primary btn-md">
              {REQUEST_QUOTE_LABEL} <ArrowUpRight size={15} aria-hidden />
            </Link>
          </div>
        </div>
      ) : (
        <>
          {/* ------------------------------------------------------ desktop table */}
          <div className="mt-7 hidden lg:block">
            <div className="compare-wrap">
              <table className="compare-table">
                <caption className="sr-only">
                  Indicative price comparison for the United Kingdom, Turkey and India by procedure. Missing or unverified
                  prices read {REQUEST_QUOTE_LABEL}. {PRICE_DISCLAIMER}
                </caption>
                <thead>
                  <tr>
                    <th scope="col" className="col-procedure">
                      Procedure &amp; candidate scope
                    </th>
                    {PRICE_COUNTRIES.map((c) => (
                      <th key={c.code} scope="col">
                        <span className="block">{c.name}</span>
                        <span className="mt-0.5 block font-mono text-[10px] font-normal normal-case tracking-[0.08em] text-[#5c7181]">
                          {c.currency} · {c.role}
                        </span>
                      </th>
                    ))}
                    <th scope="col">Verification</th>
                    <th scope="col">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((c) => (
                    <tr key={c.id} data-condition={c.id}>
                      <th scope="row" className="col-procedure">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="mono-label !text-[9.5px] text-[#5c7181]">{c.specialty}</span>
                          <span className={STATUS_CHIP[c.status]}>{CONDITION_STATUS_LABEL[c.status]}</span>
                        </div>
                        <div className="mt-2 font-display text-[25px] leading-[1.05] text-[#152531]">{c.name}</div>
                        <p className="mt-2 text-[12.5px] leading-[1.65] text-[#4c6070]">{c.summary}</p>
                        <p className="mt-2 text-[11px] leading-relaxed text-[#5c7181]">{CONDITION_STATUS_NOTE[c.status]}</p>
                      </th>
                      {PRICE_COUNTRIES.map((country) => (
                        <td key={country.code} data-country-col={country.code}>
                          <PriceCellView condition={c} cell={c.cells[country.code]} country={country} />
                        </td>
                      ))}
                      <td>
                        <VerificationCell condition={c} />
                      </td>
                      <td className="col-action">
                        <Link
                          href={`/book?procedure=${c.id}`}
                          className="btn-primary btn-sm w-full !whitespace-normal !py-2.5 !text-center !leading-snug"
                        >
                          {REQUEST_QUOTE_LABEL} <ArrowUpRight size={14} aria-hidden className="shrink-0" />
                        </Link>
                        <p className="mt-2 text-[11px] leading-relaxed text-[#5c7181]">
                          A coordinator confirms availability, scope and eligibility before quoting.
                        </p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* ------------------------------------------------------ mobile cards */}
          <div className="mt-7 space-y-4 lg:hidden">
            {filtered.map((c) => (
              <article key={c.id} className="card overflow-hidden rounded-[24px] p-5" data-condition-card={c.id}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="mono-label !text-[9.5px] text-[#5c7181]">{c.specialty}</span>
                  <span className={STATUS_CHIP[c.status]}>{CONDITION_STATUS_LABEL[c.status]}</span>
                </div>
                <h3 className="font-display mt-2.5 text-[27px] leading-[1.04] text-[#152531]">{c.name}</h3>
                <p className="mt-2 text-[12.5px] leading-[1.65] text-[#4c6070]">{c.summary}</p>
                <p className="mt-2 text-[11px] leading-relaxed text-[#5c7181]">{CONDITION_STATUS_NOTE[c.status]}</p>

                <div className="mt-4 space-y-2.5">
                  {PRICE_COUNTRIES.map((country) => (
                    <div key={country.code} className="rounded-2xl border border-[#152531]/10 bg-[#f7fbfd]/75 p-3.5">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="text-[13px] font-semibold text-[#152531]">{country.name}</span>
                        <span className="font-mono text-[10px] tracking-[0.08em] text-[#5c7181]">{country.currency}</span>
                      </div>
                      <div className="mt-1.5">
                        <PriceCellView condition={c} cell={c.cells[country.code]} country={country} />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-4 rounded-2xl border border-[#152531]/10 bg-[#152531]/[0.025] px-3.5 py-3">
                  <VerificationCell condition={c} />
                </div>

                <Link
                  href={`/book?procedure=${c.id}`}
                  className="btn-primary btn-md mt-4 w-full"
                >
                  {REQUEST_QUOTE_LABEL} <ArrowUpRight size={15} aria-hidden />
                </Link>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
