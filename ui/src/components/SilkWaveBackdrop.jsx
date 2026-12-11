import { motion } from 'framer-motion';

/**
 * Delicate translucent lavender silk wave ribbons + floating Devanagari 'अ' watermark
 * matching the reference background aesthetic.
 */
export default function SilkWaveBackdrop() {
  const waveCount = 26;
  const paths = Array.from({ length: waveCount }, (_, i) => {
    const offset = i * 4.5;
    const yStart = 290 + offset * 1.15;
    const c1y = 140 + offset * 1.45;
    const c2y = 430 - offset * 0.9;
    const yEnd = 160 + offset * 1.35;
    const opacity = (0.08 + (1 - Math.abs(i - waveCount / 2) / (waveCount / 2)) * 0.17).toFixed(3);
    return {
      id: i,
      d: `M 520 ${yStart} C 780 ${c1y}, 1050 ${c2y}, 1480 ${yEnd}`,
      opacity,
    };
  });

  const lowerWaves = Array.from({ length: 16 }, (_, i) => {
    const offset = i * 5.2;
    return {
      id: `low-${i}`,
      d: `M -60 ${620 + offset} C 320 ${540 + offset * 0.7}, 760 ${720 - offset * 0.6}, 1460 ${480 + offset * 1.1}`,
      opacity: (0.04 + (i / 16) * 0.08).toFixed(3),
    };
  });

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {/* Soft radial lavender ambient glow */}
      <div
        className="absolute -top-24 right-[-6%] h-[640px] w-[640px] rounded-full opacity-60 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(167,139,250,0.22) 0%, rgba(196,181,253,0.12) 45%, rgba(250,249,252,0) 75%)',
        }}
      />
      <div
        className="absolute bottom-[-12%] left-[18%] h-[520px] w-[620px] rounded-full opacity-45 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(196,181,253,0.2) 0%, rgba(237,233,254,0.08) 50%, rgba(250,249,252,0) 75%)',
        }}
      />

      {/* Flowing translucent purple ribbon waves */}
      <motion.svg
        viewBox="0 0 1440 820"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.2, ease: 'easeOut' }}
      >
        <defs>
          <linearGradient id="silkStroke" x1="0%" y1="50%" x2="100%" y2="20%">
            <stop offset="0%" stopColor="#c4b5fd" stopOpacity="0.15" />
            <stop offset="45%" stopColor="#8b5cf6" stopOpacity="0.55" />
            <stop offset="85%" stopColor="#7c3aed" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#ddd6fe" stopOpacity="0.1" />
          </linearGradient>
          <linearGradient id="silkFill" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#a78bfa" stopOpacity="0.09" />
            <stop offset="100%" stopColor="#7c3aed" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        <motion.g
          animate={{ y: [0, -8, 0] }}
          transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
        >
          <path
            d="M 540 350 C 820 170, 1080 420, 1460 190 L 1460 360 C 1090 520, 810 310, 540 440 Z"
            fill="url(#silkFill)"
          />
          {paths.map((p) => (
            <path
              key={p.id}
              d={p.d}
              fill="none"
              stroke="url(#silkStroke)"
              strokeWidth="1.1"
              opacity={p.opacity}
            />
          ))}
        </motion.g>

        <g>
          {lowerWaves.map((p) => (
            <path
              key={p.id}
              d={p.d}
              fill="none"
              stroke="#a78bfa"
              strokeWidth="0.9"
              opacity={p.opacity}
            />
          ))}
        </g>
      </motion.svg>
    </div>
  );
}
