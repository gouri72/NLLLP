import BlurText from './reactbits/BlurText';
import AnimatedContent from './reactbits/AnimatedContent';
import SpotlightCard from './reactbits/SpotlightCard';
import CountUp from './reactbits/CountUp';

const PIPELINE_STEPS = [
  { step: '01', title: 'UTF-8 & NFC', desc: 'Line-ending normalization and canonical NFC composition (क + ़ → क़).' },
  { step: '02', title: 'Noise Stripping', desc: 'Removes HTML-like tags, URLs, numeric citations [1], and control chars.' },
  { step: '03', title: 'Sentence Split', desc: 'Paragraph-aware splitting with Hindi abbreviations (डॉ., श्री.) & decimal protection.' },
  { step: '04', title: 'Devanagari Filter', desc: 'Extracts pure Devanagari letter/mark word forms without stemming.' },
];

export default function CorpusSection({ summary }) {
  const noiseEntries = [
    { key: 'punctuation_characters', label: 'Punctuation', value: summary.noise_character_counts.punctuation_characters },
    { key: 'non_devanagari_letters', label: 'Non-Devanagari Letters', value: summary.noise_character_counts.non_devanagari_letters },
    { key: 'numeric_characters', label: 'Numeric Digits', value: summary.noise_character_counts.numeric_characters },
    { key: 'symbol_characters', label: 'Symbols', value: summary.noise_character_counts.symbol_characters },
  ];
  const maxNoise = Math.max(...noiseEntries.map((n) => n.value));

  return (
    <section
      id="section-02"
      className="relative mx-auto max-w-[1120px] px-6 py-20 md:px-12 lg:pl-24 lg:pr-8"
    >
      <div className="mb-3 text-[11px] font-semibold tracking-[0.22em] text-[#4c4b63] uppercase">
        02 / THE CORPUS
      </div>

      <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <h2 className="font-serif-display text-[32px] font-medium leading-[1.12] text-[#18182f] sm:text-[40px]">
          <BlurText text="From Raw Dump to" delay={55} />{' '}
          <span className="italic text-[#6d28d9]">Clean Corpus</span>
        </h2>
        <p className="max-w-[380px] text-[14px] leading-relaxed text-[#5c5b72]">
          Snapshot <code className="rounded bg-[#6d28d9]/8 px-1.5 py-0.5 text-[12px] text-[#6d28d9]">{summary.configuration}</code> from{' '}
          {summary.dataset}, deduplicated via exact SHA-256 hashing.
        </p>
      </div>

      {/* Main Comparison Cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <AnimatedContent distance={24} className="lg:col-span-7">
          <SpotlightCard className="glass-panel h-full rounded-[24px] p-7">
            <div className="mb-6 flex items-center justify-between border-b border-[#18182f]/[0.07] pb-4">
              <div>
                <div className="text-[11px] font-semibold tracking-[0.16em] text-[#6d28d9] uppercase">
                  Tokenization Comparison
                </div>
                <h3 className="mt-1 font-serif-display text-[22px] font-medium text-[#18182f]">
                  Raw Whitespace vs. Clean Devanagari
                </h3>
              </div>
              <span className="rounded-full border border-[#6d28d9]/20 bg-[#6d28d9]/[0.06] px-3 py-1 text-[11.5px] font-medium text-[#6d28d9]">
                -{(((summary.raw.types - summary.clean.types) / summary.raw.types) * 100).toFixed(1)}% Vocabulary Noise
              </span>
            </div>

            <div className="grid grid-cols-2 gap-6 sm:grid-cols-3">
              <div>
                <div className="text-[12px] text-[#78778c]">Unique Articles</div>
                <div className="mt-1 font-serif-display text-[28px] font-semibold text-[#18182f]">
                  <CountUp to={summary.articles} separator="," duration={1.4} />
                </div>
                <div className="mt-1 text-[11.5px] text-[#8b8a9f]">
                  {summary.duplicate_articles_removed} exact duplicates removed
                </div>
              </div>

              <div>
                <div className="text-[12px] text-[#78778c]">Sentences Extracted</div>
                <div className="mt-1 font-serif-display text-[28px] font-semibold text-[#18182f]">
                  <CountUp to={summary.sentences} separator="," duration={1.4} />
                </div>
                <div className="mt-1 text-[11.5px] text-[#8b8a9f]">
                  Avg {summary.mean_sentence_words.toFixed(2)} words/sentence
                </div>
              </div>

              <div>
                <div className="text-[12px] text-[#78778c]">Type-Token Ratio</div>
                <div className="mt-1 font-serif-display text-[28px] font-semibold text-[#6d28d9]">
                  {summary.clean.ttr.toFixed(4)}
                </div>
                <div className="mt-1 text-[11.5px] text-[#8b8a9f]">
                  Down from {summary.raw.ttr.toFixed(4)} raw
                </div>
              </div>
            </div>

            {/* Raw vs Clean Horizontal Bars */}
            <div className="mt-7 space-y-4 border-t border-[#18182f]/[0.07] pt-6">
              <div>
                <div className="mb-1.5 flex justify-between text-[12.5px]">
                  <span className="font-medium text-[#18182f]">Raw Whitespace Types</span>
                  <span className="font-mono text-[#5c5b72]">{summary.raw.types.toLocaleString()}</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#18182f]/[0.06]">
                  <div className="h-full w-full rounded-full bg-[#9ca3af]/60" />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex justify-between text-[12.5px]">
                  <span className="font-medium text-[#18182f]">Clean Devanagari Types</span>
                  <span className="font-mono font-medium text-[#6d28d9]">{summary.clean.types.toLocaleString()}</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#6d28d9]/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#7c3aed] to-[#a78bfa]"
                    style={{ width: `${(summary.clean.types / summary.raw.types) * 100}%` }}
                  />
                </div>
              </div>
            </div>
          </SpotlightCard>
        </AnimatedContent>

        {/* Non-Lexical Noise Character Profile */}
        <AnimatedContent distance={24} delay={0.12} className="lg:col-span-5">
          <SpotlightCard className="glass-panel h-full rounded-[24px] p-7">
            <div className="mb-5">
              <div className="text-[11px] font-semibold tracking-[0.16em] text-[#6d28d9] uppercase">
                Character Audit
              </div>
              <h3 className="mt-1 font-serif-display text-[22px] font-medium text-[#18182f]">
                Filtered Noise Characters
              </h3>
            </div>

            <div className="space-y-4">
              {noiseEntries.map((item) => (
                <div key={item.key}>
                  <div className="mb-1.5 flex items-center justify-between text-[12.5px]">
                    <span className="text-[#4e4d63]">{item.label}</span>
                    <span className="font-medium text-[#18182f]">
                      {item.value.toLocaleString()}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#18182f]/[0.06]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#6d28d9] to-[#c4b5fd]"
                      style={{ width: `${(item.value / maxNoise) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <p className="mt-6 text-[12px] leading-relaxed text-[#78778c]">
              Contextual sentences with punctuation & mixed-script entities remain preserved in{' '}
              <code className="text-[#6d28d9]">sentences.txt</code> for downstream NER.
            </p>
          </SpotlightCard>
        </AnimatedContent>
      </div>

      {/* Pipeline Steps Strip */}
      <AnimatedContent distance={20} delay={0.16}>
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PIPELINE_STEPS.map((p) => (
            <SpotlightCard
              key={p.step}
              className="glass-panel rounded-[20px] p-5 transition-transform duration-300 hover:-translate-y-0.5"
            >
              <div className="text-[11px] font-semibold tracking-[0.14em] text-[#6d28d9]">
                STAGE {p.step}
              </div>
              <div className="mt-1 font-serif-display text-[18px] font-medium text-[#18182f]">
                {p.title}
              </div>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#5c5b72]">
                {p.desc}
              </p>
            </SpotlightCard>
          ))}
        </div>
      </AnimatedContent>
    </section>
  );
}
