import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import {
  MARKET_BENCHMARKS,
  MARKET_BENCHMARK_CHECKED,
  MARKET_BENCHMARK_COUNTRIES,
  formatBenchmarkMoney,
  isFromPrice,
  type MarketBenchmarkCell,
} from "@/lib/market-benchmarks";
import {
  PRICE_DISCLAIMER,
  REQUEST_QUOTE_LABEL,
  pricePublicationStats,
} from "@/lib/price-comparison";

function BenchmarkFigure({
  cell,
  tone = "desktop",
}: {
  cell: MarketBenchmarkCell;
  tone?: "desktop" | "mobile";
}) {
  const from = isFromPrice(cell);
  const figureSize = tone === "desktop" ? "text-[26px] xl:text-[29px]" : "text-[24px]";

  return (
    <div>
      {cell.amount.kind === "single" ? (
        <div className="flex flex-wrap items-baseline gap-x-1.5">
          {from && (
            <span className="font-display text-[15px] italic leading-none text-[#5c7181]">from</span>
          )}
          <span className={`font-display ${figureSize} leading-none tracking-[-0.015em] text-[#152531]`}>
            {formatBenchmarkMoney(cell.amount.amount, cell.currency)}
          </span>
        </div>
      ) : (
        <div className={`font-display ${figureSize} leading-[1.02] tracking-[-0.015em] text-[#152531]`}>
          <span className="block whitespace-nowrap">{formatBenchmarkMoney(cell.amount.min, cell.currency)}</span>
          <span className="mt-0.5 block whitespace-nowrap text-[#566b7b]">
            – {formatBenchmarkMoney(cell.amount.max, cell.currency)}
          </span>
        </div>
      )}
      <div className="mt-2.5 font-mono text-[9px] font-medium uppercase tracking-[0.13em] text-[#a5461f]">
        {cell.basisLabel}
      </div>
      <div className="mt-1 text-[11px] leading-snug text-[#5c7181]">{cell.scopeNote}</div>
    </div>
  );
}

export default function MarketBenchmarks() {
  const stats = pricePublicationStats();

  return (
    <div
      id="market-benchmarks"
      className="mt-16 overflow-hidden rounded-[30px] border border-[#152531]/[0.09] bg-[#f7fbfd]/85 shadow-[0_36px_80px_-60px_rgba(10,38,60,0.55)]"
    >
      {/* masthead */}
      <div className="relative border-b border-[#152531]/[0.08] px-6 pb-7 pt-7 sm:px-9 sm:pb-8 sm:pt-9">
        <div
          aria-hidden
          className="pointer-events-none absolute right-0 top-0 h-44 w-44 bg-[radial-gradient(circle_at_top_right,rgba(185,80,43,0.10),transparent_68%)]"
        />
        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-[720px]">
            <div className="mono-label text-[#0e6b66]">Comparing markets</div>
            <h3 className="font-display mt-3 text-[36px] leading-[0.98] tracking-[-0.02em] text-[#152531] sm:text-[46px]">
              Same procedure. Three markets.{" "}
              <span className="italic text-[#a5461f]">What hospitals publish.</span>
            </h3>
            <p className="mt-4 max-w-[610px] text-[13.5px] leading-[1.72] text-[#4c6070]">
              Publicly published guide prices, checked {MARKET_BENCHMARK_CHECKED}. Each figure keeps the currency and the
              basis its market publishes — a starting point for better questions, not a Nexura quote.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2 self-start rounded-full border border-[#0e6b66]/20 bg-[#0e6b66]/[0.06] px-3.5 py-1.5 font-mono text-[9.5px] font-medium uppercase tracking-[0.13em] text-[#0e6b66] lg:self-auto">
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[#0e6b66]" />
            Checked {MARKET_BENCHMARK_CHECKED}
          </div>
        </div>
      </div>

      {/* desktop matrix */}
      <div className="hidden lg:block">
        <table className="w-full table-fixed border-collapse text-left">
          <caption className="sr-only">
            Publicly published guide prices for four procedures across the United Kingdom, Turkey and India, checked{" "}
            {MARKET_BENCHMARK_CHECKED}. These are third-party published figures, not Nexura quotes and not like-for-like.
          </caption>
          <colgroup>
            <col style={{ width: "28%" }} />
            <col style={{ width: "24%" }} />
            <col style={{ width: "24%" }} />
            <col style={{ width: "24%" }} />
          </colgroup>
          <thead>
            <tr className="border-b border-[#152531]/[0.08] bg-[#e9f2f7]/70">
              <th scope="col" className="px-6 py-3.5 align-bottom sm:pl-9">
                <span className="mono-label !text-[9.5px] text-[#3c5060]">Procedure</span>
              </th>
              {MARKET_BENCHMARK_COUNTRIES.map((c) => (
                <th
                  key={c.code}
                  scope="col"
                  className="border-l border-[#152531]/[0.07] px-5 py-3.5 align-bottom last:pr-9"
                >
                  <span className="block font-display text-[20px] leading-none text-[#152531]">{c.name}</span>
                  <span className="mt-1.5 block font-mono text-[9px] font-medium uppercase tracking-[0.13em] text-[#5c7181]">
                    {c.headerNote}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {MARKET_BENCHMARKS.map((b) => (
              <tr
                key={b.id}
                className="border-b border-[#152531]/[0.07] transition-colors last:border-b-0 hover:bg-white/55"
              >
                <th scope="row" className="px-6 py-6 align-top sm:pl-9">
                  <span className="block font-display text-[25px] leading-[1.02] tracking-[-0.012em] text-[#152531]">
                    {b.shortName}
                  </span>
                  <span className="mt-2 block max-w-[220px] text-[11.5px] leading-[1.6] text-[#5c7181]">
                    {b.detail}
                  </span>
                </th>
                {MARKET_BENCHMARK_COUNTRIES.map((c) => (
                  <td key={c.code} className="border-l border-[#152531]/[0.07] px-5 py-6 align-top last:pr-9">
                    <BenchmarkFigure cell={b.cells[c.code]} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* mobile / tablet cards */}
      <div className="divide-y divide-[#152531]/[0.07] lg:hidden">
        {MARKET_BENCHMARKS.map((b) => (
          <article key={b.id} className="px-6 py-5 sm:px-9">
            <h4 className="font-display text-[25px] leading-[1.02] tracking-[-0.012em] text-[#152531]">
              {b.shortName}
            </h4>
            <p className="mt-1 text-[11.5px] leading-relaxed text-[#5c7181]">{b.detail}</p>
            <dl className="mt-4 space-y-3.5">
              {MARKET_BENCHMARK_COUNTRIES.map((c) => (
                <div
                  key={c.code}
                  className="grid grid-cols-[74px_minmax(0,1fr)] items-start gap-3 border-t border-dashed border-[#152531]/[0.12] pt-3.5 first:border-t-0 first:pt-0"
                >
                  <dt className="pt-1">
                    <span className="block font-mono text-[9.5px] font-medium uppercase tracking-[0.11em] text-[#3c5060]">
                      {c.shortName}
                    </span>
                    <span className="mt-0.5 block font-mono text-[8.5px] uppercase tracking-[0.1em] text-[#748898]">
                      {c.currency}
                    </span>
                  </dt>
                  <dd>
                    <BenchmarkFigure cell={b.cells[c.code]} tone="mobile" />
                  </dd>
                </div>
              ))}
            </dl>
          </article>
        ))}
      </div>

      {/* basis notes + Nexura verification state */}
      <div className="border-t border-[#152531]/[0.08] bg-[#edf4f9]/70 px-6 py-6 sm:px-9 sm:py-7">
        <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10">
          <div>
            <div className="mono-label !text-[9.5px] text-[#3c5060]">How to read these figures</div>
            <dl className="mt-3.5 space-y-2.5">
              {MARKET_BENCHMARK_COUNTRIES.map((c) => (
                <div
                  key={c.code}
                  className="grid grid-cols-[88px_minmax(0,1fr)] gap-3 text-[11.5px] leading-[1.65] text-[#4c6070]"
                >
                  <dt className="font-semibold text-[#152531]">{c.shortName}</dt>
                  <dd>{c.basisNote}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="lg:border-l lg:border-[#152531]/[0.08] lg:pl-9">
            <p className="text-[11.5px] leading-[1.75] text-[#5c7181]">
              Third-party published guide prices, not offers and not like-for-like: inclusions, stay, implant or stent
              class and hospital setting differ. {PRICE_DISCLAIMER}
            </p>
            <p className="mt-3 text-[11.5px] leading-[1.75] text-[#5c7181]">
              Nexura&apos;s own verified price table is still being built:{" "}
              <b className="font-semibold text-[#152531]">
                {stats.publishedCells} of {stats.totalCells}
              </b>{" "}
              country prices published so far — every other cell reads{" "}
              <b className="font-semibold text-[#152531]">{REQUEST_QUOTE_LABEL}</b>.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
              <Link
                href="/pricing"
                className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#a5461f] underline-offset-4 hover:underline"
              >
                See how Nexura verifies prices <ArrowUpRight size={14} aria-hidden />
              </Link>
              <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#687d8d]">
                {MARKET_BENCHMARKS.length} procedures · {MARKET_BENCHMARK_COUNTRIES.length} markets ·{" "}
                {MARKET_BENCHMARKS.length * MARKET_BENCHMARK_COUNTRIES.length} published figures
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
