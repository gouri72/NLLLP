import { useState } from 'react';
import BlurText from './reactbits/BlurText';
import AnimatedContent from './reactbits/AnimatedContent';
import SpotlightCard from './reactbits/SpotlightCard';

export default function CoverageSection({
  cleanCoverage,
  rawCoverage,
  cleanCurve,
  rawCurve,
  vocabGrowth,
}) {
  const [selectedPct, setSelectedPct] = useState(95);

  const selectedClean =
    cleanCoverage.find((c) => c.percentage === selectedPct)?.types ?? 30047;
  const selectedRaw =
    rawCoverage.find((c) => c.percentage === selectedPct)?.types ?? 97945;
  const reductionPct = (((selectedRaw - selectedClean) / selectedRaw) * 100).toFixed(1);

  // Coverage curve SVG
  const w = 540;
  const h = 230;
  const padL = 44;
  const padR = 16;
  const padT = 16;
  const padB = 34;

  const maxTypes = rawCurve[rawCurve.length - 1]?.types || 320301;
  const cx = (t) => padL + (t / maxTypes) * (w - padL - padR);
  const cy = (p) => h - padB - (p / 100) * (h - padT - padB);

  const cleanPath = cleanCurve
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${cx(pt.types).toFixed(1)} ${cy(pt.pct).toFixed(1)}`)
    .join(' ');
  const rawPath = rawCurve
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${cx(pt.types).toFixed(1)} ${cy(pt.pct).toFixed(1)}`)
    .join(' ');

  // Vocab Growth SVG
  const gw = 540;
  const gh = 220;
  const maxTok = vocabGrowth[vocabGrowth.length - 1]?.tokens || 4500000;
  const maxTyp = vocabGrowth[vocabGrowth.length - 1]?.types || 175000;
  const gx = (tok) => padL + (tok / maxTok) * (gw - padL - padR);
  const gy = (typ) => gh - padB - (typ / maxTyp) * (gh - padT - padB);
  const growthPath = vocabGrowth
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${gx(pt.tokens).toFixed(1)} ${gy(pt.types).toFixed(1)}`)
    .join(' ');

  return (
    <section
      id="section-04"
      className="relative mx-auto max-w-[1120px] px-6 py-20 md:px-12 lg:pl-24 lg:pr-8"
    >
      <div className="mb-3 text-[11px] font-semibold tracking-[0.22em] text-[#4c4b63] uppercase">
        04 / COVERAGE
      </div>

      <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <h2 className="font-serif-display text-[32px] font-medium leading-[1.12] text-[#18182f] sm:text-[40px]">
          <BlurText text="Vocabulary Cost &" delay={55} />{' '}
          <span className="italic text-[#6d28d9]">Token Coverage</span>
        </h2>
        <p className="max-w-[390px] text-[14px] leading-relaxed text-[#5c5b72]">
          Interactive threshold analysis comparing how many unique word types are needed to cover each percentage of running corpus tokens.
        </p>
      </div>

      {/* Threshold Interactive Selector */}
      <AnimatedContent distance={22}>
        <SpotlightCard className="glass-panel mb-6 rounded-[24px] p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div>
              <div className="text-[11px] font-semibold tracking-[0.16em] text-[#6d28d9] uppercase">
                Select Coverage Threshold
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {cleanCoverage.map((row) => (
                  <button
                    key={row.percentage}
                    onClick={() => setSelectedPct(row.percentage)}
                    className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition-all ${
                      selectedPct === row.percentage
                        ? 'bg-[#6d28d9] text-white shadow-[0_6px_16px_-4px_rgba(109,40,217,0.45)]'
                        : 'border border-[#18182f]/10 bg-white/70 text-[#5c5b72] hover:border-[#6d28d9]/40 hover:text-[#18182f]'
                    }`}
                  >
                    {row.percentage}%
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-6 border-t border-[#18182f]/[0.08] pt-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
              <div>
                <div className="text-[11.5px] text-[#78778c]">Clean Types</div>
                <div className="mt-1 font-serif-display text-[26px] font-semibold text-[#6d28d9]">
                  {selectedClean.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-[11.5px] text-[#78778c]">Raw Types</div>
                <div className="mt-1 font-serif-display text-[26px] font-semibold text-[#18182f]">
                  {selectedRaw.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-[11.5px] text-[#78778c]">Size Saved</div>
                <div className="mt-1 font-serif-display text-[26px] font-semibold text-[#18182f]">
                  {reductionPct}%
                </div>
              </div>
            </div>
          </div>
        </SpotlightCard>
      </AnimatedContent>

      {/* Two Charts: Coverage Curve & Heaps' Law Growth */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <AnimatedContent distance={24} delay={0.08}>
          <SpotlightCard className="glass-panel rounded-[24px] p-6 sm:p-7">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <div className="text-[11px] font-semibold tracking-[0.16em] text-[#6d28d9] uppercase">
                  Coverage Curve
                </div>
                <h3 className="mt-1 font-serif-display text-[20px] font-medium text-[#18182f]">
                  Clean Hindi vs. Raw Whitespace
                </h3>
              </div>
              <div className="flex items-center gap-3 text-[11px]">
                <span className="inline-flex items-center gap-1.5 text-[#6d28d9]">
                  <span className="h-2 w-2 rounded-full bg-[#6d28d9]" /> Clean
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#78778c]">
                  <span className="h-2 w-2 rounded-full bg-[#9ca3af]" /> Raw
                </span>
              </div>
            </div>

            <svg viewBox={`0 0 ${w} ${h}`} className="w-full">
              {[25, 50, 75, 95, 100].map((p) => {
                const y = cy(p);
                return (
                  <g key={p}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={w - padR}
                      y2={y}
                      stroke={p === selectedPct ? 'rgba(109,40,217,0.35)' : 'rgba(24,24,47,0.07)'}
                      strokeDasharray={p === selectedPct ? 'none' : '3 4'}
                    />
                    <text x={padL - 8} y={y + 4} textAnchor="end" className="fill-[#8b8a9f] text-[10px]">
                      {p}%
                    </text>
                  </g>
                );
              })}

              <path d={rawPath} fill="none" stroke="#9ca3af" strokeWidth="1.9" strokeDasharray="4 3" />
              <path d={cleanPath} fill="none" stroke="#6d28d9" strokeWidth="2.5" strokeLinecap="round" />

              <circle cx={cx(selectedClean)} cy={cy(selectedPct)} r="5" fill="#6d28d9" />
              <circle cx={cx(selectedRaw)} cy={cy(selectedPct)} r="4" fill="#6b7280" />

              <text x={(padL + w - padR) / 2} y={h - 4} textAnchor="middle" className="fill-[#64647a] text-[10.5px]">
                Vocabulary Size (Types)
              </text>
            </svg>
          </SpotlightCard>
        </AnimatedContent>

        <AnimatedContent distance={24} delay={0.14}>
          <SpotlightCard className="glass-panel rounded-[24px] p-6 sm:p-7">
            <div className="mb-4">
              <div className="text-[11px] font-semibold tracking-[0.16em] text-[#6d28d9] uppercase">
                Heaps’ Law Growth
              </div>
              <h3 className="mt-1 font-serif-display text-[20px] font-medium text-[#18182f]">
                Unique Types vs. Running Tokens
              </h3>
            </div>

            <svg viewBox={`0 0 ${gw} ${gh}`} className="w-full">
              <defs>
                <linearGradient id="growthArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#7c3aed" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#7c3aed" stopOpacity="0" />
                </linearGradient>
              </defs>

              {[0, 0.25, 0.5, 0.75].map((frac) => {
                const v = Math.round(maxTyp * frac);
                const y = gy(v);
                return (
                  <g key={frac}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={gw - padR}
                      y2={y}
                      stroke="rgba(24,24,47,0.07)"
                      strokeDasharray="3 4"
                    />
                    <text x={padL - 8} y={y + 4} textAnchor="end" className="fill-[#8b8a9f] text-[10px]">
                      {v === 0 ? '0' : `${Math.round(v / 1000)}k`}
                    </text>
                  </g>
                );
              })}

              <path
                d={`${growthPath} L ${gx(maxTok).toFixed(1)} ${gy(0).toFixed(1)} L ${gx(0).toFixed(1)} ${gy(0).toFixed(1)} Z`}
                fill="url(#growthArea)"
              />
              <path d={growthPath} fill="none" stroke="#6d28d9" strokeWidth="2.5" strokeLinecap="round" />

              <text x={(padL + gw - padR) / 2} y={gh - 4} textAnchor="middle" className="fill-[#64647a] text-[10.5px]">
                Corpus Tokens Processed (0 → {(maxTok / 1_000_000).toFixed(2)}M)
              </text>
            </svg>
          </SpotlightCard>
        </AnimatedContent>
      </div>
    </section>
  );
}
