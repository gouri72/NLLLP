import { useState } from 'react';
import { motion } from 'framer-motion';

/**
 * Angled 3D perspective stack of translucent frosted glass tiles with Devanagari 'अ'
 * and violet-lit inner layers, matching the centerpiece visual of the reference design.
 */
export default function LayeredGlyphStack() {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -y * 8, ry: x * 10 });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0 });

  const layers = [
    { z: 0, dx: 96, dy: -48, type: 'back', opacity: 0.55 },
    { z: 1, dx: 78, dy: -39, type: 'back', opacity: 0.65 },
    { z: 2, dx: 58, dy: -29, type: 'violet-soft', opacity: 0.78 },
    { z: 3, dx: 39, dy: -19, type: 'violet-deep', opacity: 0.92 },
    { z: 4, dx: 20, dy: -9, type: 'frosted-mid', opacity: 0.85 },
    { z: 5, dx: 0, dy: 0, type: 'front', opacity: 1 },
  ];

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={resetTilt}
      className="relative flex h-[280px] w-full items-center justify-center select-none sm:h-[310px]"
      style={{ perspective: '1000px' }}
    >
      {/* Faint curved wave lines behind stack */}
      <svg
        viewBox="0 0 360 220"
        className="pointer-events-none absolute inset-x-0 bottom-2 mx-auto h-36 w-full opacity-45"
        fill="none"
      >
        <path
          d="M 10 155 C 90 125, 165 180, 340 130"
          stroke="#c4b5fd"
          strokeWidth="1"
        />
        <path
          d="M 20 172 C 110 142, 185 190, 350 146"
          stroke="#ddd6fe"
          strokeWidth="1"
        />
        <path
          d="M 5 188 C 120 160, 210 202, 345 162"
          stroke="#e9d5ff"
          strokeWidth="0.9"
        />
      </svg>

      {/* Soft ground shadow */}
      <div
        className="pointer-events-none absolute bottom-5 left-1/2 h-8 w-56 -translate-x-1/2 rounded-full opacity-35 blur-xl"
        style={{
          background:
            'radial-gradient(ellipse, rgba(109,40,217,0.45) 0%, rgba(24,24,47,0.12) 60%, transparent 100%)',
        }}
      />

      {/* Interactive 3D stack */}
      <motion.div
        animate={{ rotateX: tilt.rx, rotateY: tilt.ry }}
        transition={{ type: 'spring', stiffness: 180, damping: 20 }}
        className="relative h-[196px] w-[196px] -translate-x-8 translate-y-4 sm:h-[212px] sm:w-[212px]"
        style={{ transformStyle: 'preserve-3d' }}
      >
        {layers.map((layer, idx) => {
          const isFront = layer.type === 'front';
          const isVioletDeep = layer.type === 'violet-deep';
          const isVioletSoft = layer.type === 'violet-soft';

          let backgroundStyle =
            'linear-gradient(145deg, rgba(255,255,255,0.82) 0%, rgba(241,238,252,0.52) 100%)';
          let borderStyle = '1px solid rgba(255,255,255,0.88)';
          let shadowStyle = '0 14px 30px -12px rgba(91, 33, 182, 0.14)';

          if (isVioletDeep) {
            backgroundStyle =
              'linear-gradient(135deg, rgba(124,58,237,0.72) 0%, rgba(109,40,217,0.42) 55%, rgba(196,181,253,0.48) 100%)';
            borderStyle = '1px solid rgba(196, 181, 253, 0.75)';
            shadowStyle = '0 18px 36px -10px rgba(109, 40, 217, 0.32)';
          } else if (isVioletSoft) {
            backgroundStyle =
              'linear-gradient(135deg, rgba(167,139,250,0.48) 0%, rgba(196,181,253,0.34) 100%)';
            borderStyle = '1px solid rgba(221, 214, 254, 0.75)';
          } else if (isFront) {
            backgroundStyle =
              'linear-gradient(145deg, rgba(255,255,255,0.86) 0%, rgba(247,245,253,0.68) 100%)';
            borderStyle = '1px solid rgba(255, 255, 255, 0.96)';
            shadowStyle =
              '0 20px 44px -14px rgba(24, 24, 47, 0.14), inset 0 1px 0 rgba(255,255,255,0.95)';
          }

          return (
            <motion.div
              key={layer.z}
              initial={{ opacity: 0, x: layer.dx + 24, y: layer.dy - 14 }}
              animate={{
                opacity: layer.opacity,
                x: layer.dx,
                y: layer.dy,
              }}
              transition={{
                duration: 0.8,
                delay: 0.12 + idx * 0.06,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="absolute inset-0 rounded-[18px]"
              style={{
                background: backgroundStyle,
                border: borderStyle,
                boxShadow: shadowStyle,
                backdropFilter: 'blur(10px)',
                WebkitBackdropFilter: 'blur(10px)',
                transform: `skewY(6deg) scale(${1 - (5 - idx) * 0.025})`,
              }}
            >
              {/* Subtle corner anchor dots on front glass card */}
              {isFront && (
                <>
                  <span className="absolute left-3 top-3 h-1 w-1 rounded-full bg-[#7c3aed]/35" />
                  <span className="absolute right-3 top-3 h-1 w-1 rounded-full bg-[#7c3aed]/35" />
                  <span className="absolute bottom-3 left-3 h-1 w-1 rounded-full bg-[#7c3aed]/35" />
                  <span className="absolute bottom-3 right-3 h-1 w-1 rounded-full bg-[#7c3aed]/35" />
                  <div className="flex h-full w-full items-center justify-center">
                    <span className="font-devanagari text-[78px] font-medium leading-none text-[#18182f] drop-shadow-sm">
                      अ
                    </span>
                  </div>
                </>
              )}

              {/* Subtle ghosted glyph inside violet layer */}
              {isVioletDeep && (
                <div className="flex h-full w-full items-center justify-center opacity-20">
                  <span className="font-devanagari text-[68px] font-semibold text-white">
                    क
                  </span>
                </div>
              )}
            </motion.div>
          );
        })}
      </motion.div>
    </div>
  );
}
