import { useRef, useEffect } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * React Bits FadeContent component (GSAP blur + opacity scroll reveal).
 */
export default function FadeContent({
  children,
  blur = true,
  duration = 0.85,
  ease = 'power2.out',
  delay = 0,
  threshold = 0.1,
  initialOpacity = 0,
  className = '',
}) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const startPct = (1 - threshold) * 100;
    gsap.set(el, {
      opacity: initialOpacity,
      filter: blur ? 'blur(8px)' : 'none',
    });

    const tween = gsap.to(el, {
      opacity: 1,
      filter: 'blur(0px)',
      duration,
      delay,
      ease,
      scrollTrigger: {
        trigger: el,
        start: `top ${startPct}%`,
        toggleActions: 'play none none none',
        once: true,
      },
    });

    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  }, [blur, duration, ease, delay, threshold, initialOpacity]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
