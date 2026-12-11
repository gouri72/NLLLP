import { ArrowUpRight, FileText, Layers, ShieldAlert } from 'lucide-react';
import BlurText from './reactbits/BlurText';
import AnimatedContent from './reactbits/AnimatedContent';
import FadeContent from './reactbits/FadeContent';
import SpotlightCard from './reactbits/SpotlightCard';
import Magnet from './reactbits/Magnet';

const FIGURES = [
  { file: 'coverage.png', title: 'Vocabulary Coverage' },
  { file: 'zipf.png', title: 'Rank-Frequency (Zipf)' },
  { file: 'vocabulary_growth.png', title: 'Vocabulary Growth' },
  { file: 'sentence_length.png', title: 'Sentence Length' },
  { file: 'word_codepoint_length.png', title: 'Code Point Length' },
  { file: 'word_grapheme_length.png', title: 'Grapheme Length' },
];

export default function InsightsSection({ summary, onOpenReport }) {
  return (
    <section
      id="section-06"
      className="relative mx-auto max-w-[1120px] px-6 pb-28 pt-20 md:px-12 lg:pl-24 lg:pr-8"
    >
      <div className="mb-3 text-[11px] font-semibold tracking-[0.22em] text-[#4c4b63] uppercase">
        06 / INSIGHTS & RESEARCH
      </div>

      <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <h2 className="font-serif-display text-[32px] font-medium leading-[1.12] text-[#18182f] sm:text-[40px]">
          <BlurText text="Empirical Findings &" delay={55} />{' '}
          <span className="italic text-[#6d28d9]">Phase 2 Readiness</span>
        </h2>
        <Magnet padding={30} magnetStrength={4}>
          <button
            onClick={onOpenReport}
            className="inline-flex items-center gap-2 rounded-full bg-[#14152b] px-5 py-2.5 text-[13px] font-medium text-white shadow-md transition-colors hover:bg-[#6d28d9]"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Open Full Phase 1 Report</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </Magnet>
      </div>

      {/* Three Research Cards */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <AnimatedContent distance={22}>
          <SpotlightCard className="glass-panel h-full rounded-[24px] p-6">
            <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-[#6d28d9]/10 text-[#6d28d9]">
              <Layers className="h-4.5 w-4.5" />
            </div>
            <h3 className="font-serif-display text-[20px] font-medium text-[#18182f]">
              Coverage Efficiency
            </h3>
            <p className="mt-2.5 text-[13.5px] leading-relaxed text-[#5c5b72]">
              Devanagari extraction reduces 95% lexical coverage from {summary.raw.coverage['95'].toLocaleString()} raw whitespace types down to {summary.clean.coverage['95'].toLocaleString()} clean forms — eliminating punctuation & Latin noise without stemming.
            </p>
          </SpotlightCard>
        </AnimatedContent>

        <AnimatedContent distance={22} delay={0.1}>
          <SpotlightCard className="glass-panel h-full rounded-[24px] p-6">
            <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-[#6d28d9]/10 text-[#6d28d9]">
              <ShieldAlert className="h-4.5 w-4.5" />
            </div>
            <h3 className="font-serif-display text-[20px] font-medium text-[#18182f]">
              Known Limitations
            </h3>
            <p className="mt-2.5 text-[13.5px] leading-relaxed text-[#5c5b72]">
              Encyclopedic Wikipedia prose differs from spoken Hindi. TTR depends on sample size, Devanagari script matching is not a language ID, and extended grapheme clusters approximate but do not equal linguistic aksharas.
            </p>
          </SpotlightCard>
        </AnimatedContent>

        <AnimatedContent distance={22} delay={0.2}>
          <SpotlightCard className="glass-panel h-full rounded-[24px] p-6">
            <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-[#6d28d9]/10 text-[#6d28d9]">
              <FileText className="h-4.5 w-4.5" />
            </div>
            <h3 className="font-serif-display text-[20px] font-medium text-[#18182f]">
              Reuse in Phase 2
            </h3>
            <p className="mt-2.5 text-[13.5px] leading-relaxed text-[#5c5b72]">
              Split datasets strictly at the document level using <code className="text-[#6d28d9]">provenance.jsonl</code> before fitting models, and use contextual <code className="text-[#6d28d9]">sentences.txt</code> for NER.
            </p>
          </SpotlightCard>
        </AnimatedContent>
      </div>

      {/* Generated Python Artifact Figures Gallery */}
      <FadeContent blur duration={0.8} delay={0.15} className="mt-10">
        <div className="glass-panel rounded-[24px] p-6 sm:p-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-semibold tracking-[0.16em] text-[#6d28d9] uppercase">
                Generated Matplotlib Artifacts
              </div>
              <h3 className="mt-1 font-serif-display text-[20px] font-medium text-[#18182f]">
                Empirical Figures from <code className="text-[16px] text-[#6d28d9]">phase1.py</code>
              </h3>
            </div>
            <span className="text-[12px] text-[#78778c]">CC BY-SA 3.0 / GFDL · wikimedia/wikipedia</span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FIGURES.map((fig) => (
              <div
                key={fig.file}
                className="overflow-hidden rounded-2xl border border-[#18182f]/[0.08] bg-white/85 p-3 transition-shadow hover:shadow-md"
              >
                <img
                  src={`/figures/${fig.file}`}
                  alt={fig.title}
                  loading="lazy"
                  className="h-40 w-full rounded-lg object-contain bg-white"
                />
                <div className="mt-2 flex items-center justify-between px-1 text-[12px]">
                  <span className="font-medium text-[#18182f]">{fig.title}</span>
                  <span className="font-mono text-[10.5px] text-[#8b8a9f]">{fig.file}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </FadeContent>
    </section>
  );
}
