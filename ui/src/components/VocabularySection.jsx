import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import BlurText from './reactbits/BlurText';
import AnimatedContent from './reactbits/AnimatedContent';
import SpotlightCard from './reactbits/SpotlightCard';
import CountUp from './reactbits/CountUp';

export default function VocabularySection({ summary, topClean, topRaw, zipfPoints }) {
  const [mode, setMode] = useState('clean');
  const [query, setQuery] = useState('');
  const [hoveredPoint, setHoveredPoint] = useState(null);

  const activeList = mode === 'clean' ? topClean : topRaw;
  const totalTokens = mode === 'clean' ? summary.clean.tokens : summary.raw.tokens;

  const filteredList = useMemo(() => {
    const q = query.trim();
    if (!q) return activeList.slice(0, 36);
    return activeList.filter((item) => item.type.includes(q)).slice(0, 36);
  }, [activeList, query]);

  const hapaxPct = +((summary.clean.hapax / summary.clean.types) * 100).toFixed(2);

  // Zipf Log-Log SVG coordinate mapper
  const svgW = 540;
  const svgH = 260;
  const padL = 52;
  const padR = 20;
  const padT = 20;
  const padB = 38;

  const maxLogX = Math.log10(zipfPoints[zipfPoints.length - 1]?.rank || 100000);
  const maxLogY = Math.log10(zipfPoints[0]?.frequency || 250000);

  const mapX = (rank) =>
    padL + (Math.log10(Math.max(1, rank)) / maxLogX) * (svgW - padL - padR);
  const mapY = (freq) =>
    svgH - padB - (Math.log10(Math.max(1, freq)) / maxLogY) * (svgH - padT - padB);

  const zipfPath = zipfPoints
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${mapX(pt.rank).toFixed(1)} ${mapY(pt.frequency).toFixed(1)}`)
    .join(' ');

  return (
    <section
      id="section-03"
      className="relative mx-auto max-w-[1120px] px-6 py-20 md:px-12 lg:pl-24 lg:pr-8"
    >
      <div className="mb-3 text-[11px] font-semibold tracking-[0.22em] text-[#4c4b63] uppercase">
        03 / VOCABULARY
      </div>

      <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <h2 className="font-serif-display text-[32px] font-medium leading-[1.12] text-[#18182f] sm:text-[40px]">
          <BlurText text="Lexical Distribution &" delay={55} />{' '}
          <span className="italic text-[#6d28d9]">Rank-Frequency</span>
        </h2>
        <p className="max-w-[380px] text-[14px] leading-relaxed text-[#5c5b72]">
          A steep Zipfian tail: just 3 postpositions (<span className="font-devanagari font-medium text-[#18182f]">के, में, है</span>) account for over 11% of all clean Hindi tokens.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Interactive Zipf Log-Log Plot + Hapax card */}
        <AnimatedContent distance={24} className="flex flex-col gap-6 lg:col-span-6">
          <SpotlightCard className="glass-panel rounded-[24px] p-6 sm:p-7">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <div className="text-[11px] font-semibold tracking-[0.16em] text-[#6d28d9] uppercase">
                  Zipf Curve (Log-Log)
                </div>
                <h3 className="mt-1 font-serif-display text-[21px] font-medium text-[#18182f]">
                  Rank vs. Token Frequency
                </h3>
              </div>
              {hoveredPoint && (
                <div className="rounded-xl border border-[#6d28d9]/20 bg-white/90 px-3 py-1.5 text-right shadow-sm">
                  <div className="font-devanagari text-[14px] font-semibold text-[#6d28d9]">
                    #{hoveredPoint.rank.toLocaleString()} · {hoveredPoint.type}
                  </div>
                  <div className="text-[11px] text-[#5c5b72]">
                    {hoveredPoint.frequency.toLocaleString()} occurrences
                  </div>
                </div>
              )}
            </div>

            <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full overflow-visible">
              {/* Grid lines */}
              {[0, 1, 2, 3, 4, 5].map((exp) => {
                const y = mapY(10 ** exp);
                if (y < padT - 4 || y > svgH - padB + 4) return null;
                return (
                  <g key={`gy-${exp}`}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={svgW - padR}
                      y2={y}
                      stroke="rgba(24,24,47,0.07)"
                      strokeDasharray="3 4"
                    />
                    <text
                      x={padL - 8}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-[#8b8a9f] text-[10px]"
                    >
                      10^{exp}
                    </text>
                  </g>
                );
              })}

              {[0, 1, 2, 3, 4, 5].map((exp) => {
                const rank = 10 ** exp;
                if (Math.log10(rank) > maxLogX + 0.05) return null;
                const x = mapX(rank);
                return (
                  <g key={`gx-${exp}`}>
                    <line
                      x1={x}
                      y1={padT}
                      x2={x}
                      y2={svgH - padB}
                      stroke="rgba(24,24,47,0.06)"
                      strokeDasharray="3 4"
                    />
                    <text
                      x={x}
                      y={svgH - padB + 16}
                      textAnchor="middle"
                      className="fill-[#8b8a9f] text-[10px]"
                    >
                      10^{exp}
                    </text>
                  </g>
                );
              })}

              {/* Main Zipf curve */}
              <path
                d={zipfPath}
                fill="none"
                stroke="#6d28d9"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Interactive sample points */}
              {zipfPoints.map((pt) => {
                const cx = mapX(pt.rank);
                const cy = mapY(pt.frequency);
                const isHovered = hoveredPoint?.rank === pt.rank;
                return (
                  <g key={pt.rank}>
                    <circle
                      cx={cx}
                      cy={cy}
                      r={isHovered ? 5.5 : 2.8}
                      className="cursor-pointer transition-all"
                      fill={isHovered ? '#6d28d9' : '#8b5cf6'}
                      fillOpacity={isHovered ? 1 : 0.6}
                      onMouseEnter={() => setHoveredPoint(pt)}
                      onMouseLeave={() => setHoveredPoint(null)}
                    />
                  </g>
                );
              })}

              <text
                x={(padL + svgW - padR) / 2}
                y={svgH - 4}
                textAnchor="middle"
                className="fill-[#64647a] text-[10.5px] font-medium"
              >
                Vocabulary Rank (log₁₀)
              </text>
            </svg>
          </SpotlightCard>

          <SpotlightCard className="glass-panel rounded-[24px] p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-[11px] font-semibold tracking-[0.16em] text-[#6d28d9] uppercase">
                  Long Tail · Hapax Legomena
                </div>
                <div className="mt-1 font-serif-display text-[32px] font-semibold text-[#18182f]">
                  <CountUp to={summary.clean.hapax} separator="," duration={1.5} />
                </div>
                <p className="mt-1 text-[13px] text-[#5c5b72]">
                  Clean word forms appearing exactly once across the corpus.
                </p>
              </div>
              <div className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-2xl border border-[#6d28d9]/20 bg-[#6d28d9]/[0.07]">
                <span className="font-serif-display text-[22px] font-semibold text-[#6d28d9]">
                  {hapaxPct}%
                </span>
                <span className="text-[10px] font-medium text-[#5c5b72]">of types</span>
              </div>
            </div>
          </SpotlightCard>
        </AnimatedContent>

        {/* Right: Interactive Top Types Explorer */}
        <AnimatedContent distance={24} delay={0.12} className="lg:col-span-6">
          <SpotlightCard className="glass-panel flex h-full flex-col rounded-[24px] p-6 sm:p-7">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold tracking-[0.16em] text-[#6d28d9] uppercase">
                  Lexicon Explorer
                </div>
                <h3 className="mt-1 font-serif-display text-[21px] font-medium text-[#18182f]">
                  Highest Frequency Types
                </h3>
              </div>

              <div className="inline-flex rounded-full border border-[#18182f]/10 bg-white/70 p-0.5 text-[12px]">
                <button
                  onClick={() => setMode('clean')}
                  className={`rounded-full px-3.5 py-1 font-medium transition-colors ${
                    mode === 'clean'
                      ? 'bg-[#6d28d9] text-white'
                      : 'text-[#5c5b72] hover:text-[#18182f]'
                  }`}
                >
                  Clean Hindi
                </button>
                <button
                  onClick={() => setMode('raw')}
                  className={`rounded-full px-3.5 py-1 font-medium transition-colors ${
                    mode === 'raw'
                      ? 'bg-[#6d28d9] text-white'
                      : 'text-[#5c5b72] hover:text-[#18182f]'
                  }`}
                >
                  Raw Whitespace
                </button>
              </div>
            </div>

            {/* Search Input */}
            <div className="relative mb-4">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8b8a9f]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter top types (e.g. भारत, के, एक)..."
                className="w-full rounded-xl border border-[#18182f]/10 bg-white/75 py-2 pl-10 pr-4 text-[13px] text-[#18182f] placeholder:text-[#8b8a9f] focus:border-[#6d28d9]/50 focus:outline-none"
              />
            </div>

            {/* Ranked Token Chips / Table */}
            <div className="grid max-h-[340px] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
              {filteredList.map((item) => {
                const share = ((item.frequency / totalTokens) * 100).toFixed(2);
                const maxFreq = activeList[0]?.frequency || 1;
                return (
                  <div
                    key={`${mode}-${item.rank}`}
                    className="group relative flex items-center justify-between overflow-hidden rounded-xl border border-[#18182f]/[0.06] bg-white/65 px-3.5 py-2.5 transition-colors hover:border-[#6d28d9]/30"
                  >
                    <div
                      className="pointer-events-none absolute inset-y-0 left-0 bg-[#6d28d9]/[0.06] transition-all"
                      style={{ width: `${Math.max(4, (item.frequency / maxFreq) * 100)}%` }}
                    />
                    <div className="relative flex items-center gap-2.5">
                      <span className="w-6 text-[11px] font-medium text-[#8b8a9f]">
                        #{item.rank}
                      </span>
                      <span className="font-devanagari text-[15px] font-semibold text-[#18182f]">
                        {item.type}
                      </span>
                    </div>
                    <div className="relative text-right">
                      <div className="text-[12.5px] font-semibold text-[#18182f]">
                        {item.frequency.toLocaleString()}
                      </div>
                      <div className="text-[10.5px] text-[#78778c]">{share}%</div>
                    </div>
                  </div>
                );
              })}
              {filteredList.length === 0 && (
                <div className="col-span-2 py-8 text-center text-[13px] text-[#78778c]">
                  No matching types in top {activeList.length} ranked forms.
                </div>
              )}
            </div>
          </SpotlightCard>
        </AnimatedContent>
      </div>
    </section>
  );
}
