import { motion } from 'framer-motion';

const STEPS = [
  { num: '01', label: 'The Language', id: 'section-01', nav: 'overview' },
  { num: '02', label: 'The Corpus', id: 'section-02', nav: 'corpus' },
  { num: '03', label: 'Vocabulary', id: 'section-03', nav: 'vocabulary' },
  { num: '04', label: 'Coverage', id: 'section-04', nav: 'coverage' },
  { num: '05', label: 'Structure', id: 'section-05', nav: 'coverage' },
  { num: '06', label: 'Insights', id: 'section-06', nav: 'research' },
];

export default function VerticalStepper({ activeStep, onSelectStep }) {
  return (
    <aside
      aria-label="Section progress"
      className="fixed left-5 top-1/2 z-30 hidden -translate-y-1/2 lg:block xl:left-9"
    >
      <div className="relative flex flex-col gap-7">
        {/* Continuous vertical hairline track */}
        <div className="absolute bottom-3 left-[4.5px] top-3 w-[1.5px] bg-[#e2dfee]" />

        {STEPS.map((step, idx) => {
          const isActive = activeStep === step.num;
          const isPast = parseInt(step.num, 10) < parseInt(activeStep, 10);

          return (
            <button
              key={step.num}
              onClick={() => onSelectStep(step.nav, step.id, step.num)}
              className="group relative flex items-start gap-3.5 text-left focus:outline-none"
            >
              {/* Active vertical segment indicator */}
              {isActive && idx < STEPS.length - 1 && (
                <motion.span
                  layoutId="stepper-active-line"
                  className="absolute left-[4.5px] top-2.5 h-8 w-[1.5px] bg-gradient-to-b from-[#6d28d9] to-transparent"
                  transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                />
              )}

              {/* Step circle node */}
              <div className="relative mt-[5px] flex h-[10px] w-[10px] items-center justify-center">
                {isActive && (
                  <motion.span
                    layoutId="stepper-halo"
                    className="absolute -inset-1.5 rounded-full bg-[#7c3aed]/20"
                    transition={{ type: 'spring', stiffness: 350, damping: 28 }}
                  />
                )}
                <span
                  className={`relative block rounded-full transition-all duration-300 ${
                    isActive
                      ? 'h-[9px] w-[9px] bg-[#6d28d9] shadow-[0_0_10px_rgba(109,40,217,0.55)]'
                      : isPast
                      ? 'h-[6px] w-[6px] bg-[#9f8ce6]'
                      : 'h-[6px] w-[6px] border border-[#c8c4da] bg-[#faf9fc] group-hover:border-[#7c3aed]'
                  }`}
                />
              </div>

              {/* Step text */}
              <div className="leading-[1.25]">
                <div
                  className={`text-[10.5px] font-semibold tracking-[0.06em] transition-colors ${
                    isActive
                      ? 'text-[#6d28d9]'
                      : 'text-[#8b8a9f] group-hover:text-[#4f4e66]'
                  }`}
                >
                  {step.num}
                </div>
                <div
                  className={`text-[11.5px] transition-colors ${
                    isActive
                      ? 'font-semibold text-[#6d28d9]'
                      : 'font-normal text-[#78778c] group-hover:text-[#18182f]'
                  }`}
                >
                  {step.label}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
