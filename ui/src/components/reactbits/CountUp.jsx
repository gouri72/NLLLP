import { useEffect, useRef } from 'react';
import { useInView, useMotionValue, useSpring } from 'framer-motion';

/**
 * React Bits CountUp component (spring-driven animated numeric counter).
 */
export default function CountUp({
  to,
  from = 0,
  direction = 'up',
  delay = 0,
  duration = 1.6,
  className = '',
  startWhen = true,
  separator = '',
  decimals,
  suffix = '',
  prefix = '',
  onStart,
  onEnd,
}) {
  const ref = useRef(null);
  const motionValue = useMotionValue(direction === 'down' ? to : from);

  const damping = 20 + 40 * (1 / duration);
  const stiffness = 100 * (1 / duration);
  const springValue = useSpring(motionValue, { damping, stiffness });
  const isInView = useInView(ref, { once: true, margin: '0px' });

  const getDecimalPlaces = (num) => {
    const str = num.toString();
    if (str.includes('.')) {
      const dec = str.split('.')[1];
      if (parseInt(dec, 10) !== 0) return dec.length;
    }
    return 0;
  };

  const maxDecimals =
    typeof decimals === 'number'
      ? decimals
      : Math.max(getDecimalPlaces(from), getDecimalPlaces(to));

  useEffect(() => {
    if (ref.current) {
      const initVal = direction === 'down' ? to : from;
      ref.current.textContent = `${prefix}${initVal.toFixed(maxDecimals)}${suffix}`;
    }
  }, [from, to, direction, maxDecimals, prefix, suffix]);

  useEffect(() => {
    if (isInView && startWhen) {
      if (typeof onStart === 'function') onStart();
      const timeoutId = setTimeout(() => {
        motionValue.set(direction === 'down' ? from : to);
      }, delay * 1000);

      const durationTimeoutId = setTimeout(() => {
        if (typeof onEnd === 'function') onEnd();
      }, delay * 1000 + duration * 1000);

      return () => {
        clearTimeout(timeoutId);
        clearTimeout(durationTimeoutId);
      };
    }
  }, [isInView, startWhen, motionValue, direction, from, to, delay, onStart, onEnd, duration]);

  useEffect(() => {
    const unsubscribe = springValue.on('change', (latest) => {
      if (ref.current) {
        const hasDecimals = maxDecimals > 0;
        const options = {
          useGrouping: !!separator,
          minimumFractionDigits: hasDecimals ? maxDecimals : 0,
          maximumFractionDigits: hasDecimals ? maxDecimals : 0,
        };
        const formatted = Intl.NumberFormat('en-US', options).format(latest);
        const withSep = separator ? formatted.replace(/,/g, separator) : formatted;
        ref.current.textContent = `${prefix}${withSep}${suffix}`;
      }
    });
    return () => unsubscribe();
  }, [springValue, separator, maxDecimals, prefix, suffix]);

  return <span className={className} ref={ref} />;
}
