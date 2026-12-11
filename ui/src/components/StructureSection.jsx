import { useState } from 'react';
import BlurText from './reactbits/BlurText';
import AnimatedContent from './reactbits/AnimatedContent';
import SpotlightCard from './reactbits/SpotlightCard';

export default function StructureSection({
  summary,
  sentenceLength,
  codepointLength,
  graphemeLength,
}) {
  const [wordMetric, setWordMetric] = useState('grapheme');
  const wordBars = wordMetric === 'grapheme' ? graphemeLength : codepointLength;
  const maxWordFreq = Math.max(...wordBars.map((b) => b.frequency));
  const maxSentFreq = Math.max(...sentenceLength.map((b) => b.frequency));

  return (
    <section
      id="section-05"
      className="relative mx-auto max-w-[1120px] px-6 py-20 md:px-12 lg:pl-24 lg:pr-8"
    >
      <div className="mb-3 text-[11px] font-semibold tracking-[0.22em] text-[#4c4b63] uppercase">
        05 / STRUCTURE
      </div>

      <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <h2 className="font-serif-display text-[32px] font-medium leading-[1.12] text-[#18182f] sm:text-[40px]">
          <BlurText text="Sentence Rhythm &" delay={55} />{' '}
          <span className="italic text-[#6d28d9]">Morphological Length</span>
        </h2>
        <p className="max-w-[390px] text-[14px] leading-relaxed text-[#5c5b72]">
          Devanagari vowel signs (matras) and conjuncts separate Unicode code point length ({summary.mean_word_codepoints.toFixed(2)}) from extended grapheme clusters ({summary.mean_word_graphemes.toFixed(2)}).
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Sentence Length Histogram */}
        <AnimatedContent distance={24} className="lg:col-span-7">
          <SpotlightCard className="glass-panel h-full rounded-[24px] p-6 sm:p-7">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold tracking-[0.16em] text-[#6d28d9] uppercase">
                  Sentence Length Distribution
                </div>
                <h3 className="mt-1 font-serif-display text-[21px] font-medium text-[#18182f]">
                  Words per Sentence (1–60)
                </h3>
              </div>
              <div className="rounded-xl border border-[#6d28d9]/15 bg-[#6d28d9]/[0.06] px-3.5 py-1.5 text-right">
                <div className="text-[10.5px] font-medium text-[#6d28d9]">Mean Length</div>
                <div className="font-serif-display text-[18px] font-semibold text-[#18182f]">
                  {summary.mean_sentence_words.toFixed(2)} words
                </div>
              </div>
            </div>

            <div className="flex h-[200px] items-end gap-[3px] border-b border-[#18182f]/10 pb-2">
              {sentenceLength.map((bar) => (
                <div
                  key={bar.length}
                  title={`${bar.length} words: ${bar.frequency.toLocaleString()} sentences`}
                  className="group relative flex-1 rounded-t-sm bg-gradient-to-t from-[#6d28d9] to-[#a78bfa] opacity-80 transition-all duration-150 hover:opacity-100"
                  style={{ height: `${Math.max(3, (bar.frequency / maxSentFreq) * 100)}%` }}
                />
              ))}
            </div>
            <div className="mt-2 flex justify-between text-[11px] text-[#8b8a9f]">
              <span>1 word</span>
              <span>15 words</span>
              <span>30 words</span>
              <span>45 words</span>
              <span>60 words</span>
            </div>
          </SpotlightCard>
        </AnimatedContent>

        {/* Word Length: Grapheme vs Codepoints */}
        <AnimatedContent distance={24} delay={0.12} className="lg:col-span-5">
          <SpotlightCard className="glass-panel h-full rounded-[24px] p-6 sm:p-7">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-semibold tracking-[0.16em] text-[#6d28d9] uppercase">
                  Word Length
                </div>
                <h3 className="mt-1 font-serif-display text-[21px] font-medium text-[#18182f]">
                  {wordMetric === 'grapheme' ? 'Grapheme Clusters' : 'Code Points'}
                </h3>
              </div>

              <div className="inline-flex rounded-full border border-[#18182f]/10 bg-white/70 p-0.5 text-[11.5px]">
                <button
                  onClick={() => setWordMetric('grapheme')}
                  className={`rounded-full px-3 py-1 font-medium transition-colors ${
                    wordMetric === 'grapheme'
                      ? 'bg-[#6d28d9] text-white'
                      : 'text-[#5c5b72] hover:text-[#18182f]'
                  }`}
                >
                  Graphemes ({summary.mean_word_graphemes.toFixed(2)})
                </button>
                <button
                  onClick={() => setWordMetric('codepoint')}
                  className={`rounded-full px-3 py-1 font-medium transition-colors ${
                    wordMetric === 'codepoint'
                      ? 'bg-[#6d28d9] text-white'
                      : 'text-[#5c5b72] hover:text-[#18182f]'
                  }`}
                >
                  Code Points ({summary.mean_word_codepoints.toFixed(2)})
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              {wordBars.slice(0, 10).map((b) => (
                <div key={`${wordMetric}-${b.length}`} className="flex items-center gap-3 text-[12px]">
                  <span className="w-7 text-right font-medium text-[#5c5b72]">{b.length}</span>
                  <div className="h-3 flex-1 overflow-hidden rounded-full bg-[#18182f]/[0.06]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#6d28d9] to-[#c4b5fd] transition-all duration-300"
                      style={{ width: `${Math.max(2, (b.frequency / maxWordFreq) * 100)}%` }}
                    />
                  </div>
                  <span className="w-20 text-right font-mono text-[11px] text-[#4e4d63]">
                    {b.frequency.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </SpotlightCard>
        </AnimatedContent>
      </div>
    </section>
  );
}
