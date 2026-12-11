import { ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import BlurText from './reactbits/BlurText';
import CountUp from './reactbits/CountUp';
import SpotlightCard from './reactbits/SpotlightCard';
import Magnet from './reactbits/Magnet';
import AnimatedContent from './reactbits/AnimatedContent';
import LayeredGlyphStack from './LayeredGlyphStack';

export default function HeroSection({ summary, onExploreNext }) {
  const cleanTokensM = +(summary.clean.tokens / 1_000_000).toFixed(2);
  const cleanTypesK = +(summary.clean.types / 1_000).toFixed(1);
  const cleanRatioPct = +((summary.clean.tokens / summary.raw.tokens) * 100).toFixed(2);

  return (
    <section
      id="section-01"
      className="relative mx-auto max-w-[1120px] px-6 pb-20 pt-10 md:px-12 lg:pl-24 lg:pr-8 lg:pt-14"
    >
      {/* Floating translucent Devanagari watermark 'अ' on top right */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1.1, ease: 'easeOut' }}
        className="animate-float-slow pointer-events-none absolute -top-2 right-4 z-0 select-none font-devanagari text-[125px] font-medium leading-none text-[#8b5cf6]/[0.24] md:right-6 md:text-[156px]"
      >
        अ
      </motion.div>

      {/* Section Kicker */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative z-10 mb-3 text-[11px] font-semibold tracking-[0.22em] text-[#4c4b63] uppercase"
      >
        01 / THE LANGUAGE
      </motion.div>

      {/* Headline & Intro Row */}
      <div className="relative z-10 mb-9 grid grid-cols-1 items-end gap-6 md:grid-cols-12">
        <div className="md:col-span-7">
          <h1 className="font-serif-display text-[40px] font-medium leading-[1.06] tracking-[-0.015em] text-[#18182f] sm:text-[50px] md:text-[54px]">
            <BlurText text="A Closer Look at" delay={65} direction="top" />
            <br />
            <span className="italic text-[#6d28d9]">
              <BlurText text="Hindi" delay={120} direction="bottom" />
            </span>
          </h1>
        </div>

        <div className="md:col-span-5 md:pb-2">
          <AnimatedContent distance={18} delay={0.22} duration={0.7}>
            <p className="max-w-[330px] text-[14.5px] leading-[1.6] text-[#4e4d63]">
              A data-driven exploration of the Hindi language — its vocabulary,
              distribution, coverage and structural patterns.
            </p>
          </AnimatedContent>
        </div>
      </div>

      {/* Centerpiece Glassmorphic Hero Card */}
      <AnimatedContent distance={28} delay={0.18} duration={0.85}>
        <SpotlightCard
          className="glass-panel rounded-[28px] p-6 sm:p-9 md:px-10 md:py-9"
          spotlightColor="rgba(124, 58, 237, 0.1)"
        >
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Left: 3D Layered Glass Stack */}
            <div className="lg:col-span-5">
              <LayeredGlyphStack />
            </div>

            {/* Right: 3 Metrics + Summary Description + Circular CTA */}
            <div className="flex flex-col justify-between gap-9 lg:col-span-7">
              {/* KPI Trio */}
              <div className="grid grid-cols-3 border-b border-[#18182f]/[0.07] pb-8">
                <div
                  className="border-r border-[#18182f]/10 pr-3 sm:pr-6"
                  title={`${summary.clean.tokens.toLocaleString()} clean Devanagari tokens`}
                >
                  <div className="font-serif-display text-[28px] font-semibold leading-none tracking-tight text-[#18182f] sm:text-[38px]">
                    <CountUp to={cleanTokensM} decimals={2} duration={1.5} suffix="M" />
                  </div>
                  <div className="mt-2 text-[12.5px] font-medium text-[#5c5b72]">
                    Tokens
                  </div>
                </div>

                <div
                  className="border-r border-[#18182f]/10 px-3 sm:px-6"
                  title={`${summary.clean.types.toLocaleString()} unique clean Devanagari word forms`}
                >
                  <div className="font-serif-display text-[28px] font-semibold leading-none tracking-tight text-[#18182f] sm:text-[38px]">
                    <CountUp to={cleanTypesK} decimals={1} duration={1.6} suffix="K" />
                  </div>
                  <div className="mt-2 text-[12.5px] font-medium text-[#5c5b72]">
                    Unique Types
                  </div>
                </div>

                <div
                  className="pl-3 sm:pl-6"
                  title={`Clean token yield (${summary.clean.tokens.toLocaleString()} / ${summary.raw.tokens.toLocaleString()}) · 95% coverage in ${summary.clean.coverage['95'].toLocaleString()} types`}
                >
                  <div className="font-serif-display text-[28px] font-semibold leading-none tracking-tight text-[#18182f] sm:text-[38px]">
                    <CountUp to={cleanRatioPct} decimals={2} duration={1.7} suffix="%" />
                  </div>
                  <div className="mt-2 text-[12.5px] font-medium text-[#5c5b72]">
                    Clean Yield
                  </div>
                </div>
              </div>

              {/* Bottom Description & Circular Arrow Button */}
              <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
                <div className="max-w-[360px]">
                  <p className="text-[14.5px] leading-[1.65] text-[#4e4d63]">
                    A large-scale Hindi text corpus analysed through a series of
                    linguistic experiments and statistical observations.
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-[11.5px] text-[#78778c]">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#6d28d9]/[0.08] px-2.5 py-0.5 font-medium text-[#6d28d9]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#6d28d9]" />
                      {summary.articles.toLocaleString()} Wikipedia Articles
                    </span>
                    <span>· {summary.configuration}</span>
                  </div>
                </div>

                <Magnet padding={40} magnetStrength={3.5}>
                  <button
                    onClick={onExploreNext}
                    aria-label="Explore The Corpus"
                    className="group flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#18182f]/20 bg-white/70 text-[#18182f] transition-all duration-300 hover:border-[#6d28d9] hover:bg-[#6d28d9] hover:text-white hover:shadow-[0_10px_24px_-6px_rgba(109,40,217,0.45)] focus:outline-none"
                  >
                    <ArrowRight className="h-4.5 w-4.5 transition-transform duration-300 group-hover:translate-x-0.5" />
                  </button>
                </Magnet>
              </div>
            </div>
          </div>
        </SpotlightCard>
      </AnimatedContent>
    </section>
  );
}
