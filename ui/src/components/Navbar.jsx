import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import Magnet from './reactbits/Magnet';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', target: 'section-01' },
  { id: 'corpus', label: 'Corpus', target: 'section-02' },
  { id: 'vocabulary', label: 'Vocabulary', target: 'section-03' },
  { id: 'coverage', label: 'Coverage', target: 'section-04' },
  { id: 'research', label: 'Research', target: 'section-06' },
];

export default function Navbar({ activeNav, onNavigate, onOpenReport }) {
  return (
    <header className="sticky top-0 z-40 border-b border-[#18182f]/[0.05] bg-[#faf9fc]/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1280px] items-center justify-between px-6 py-4 md:px-12">
        {/* Brand Identity */}
        <button
          onClick={() => onNavigate('overview', 'section-01')}
          className="group flex items-center gap-3 text-left focus:outline-none"
        >
          <div className="relative flex h-9 w-9 items-center justify-center">
            <svg
              viewBox="0 0 36 36"
              fill="none"
              className="h-8 w-8 transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-3"
            >
              <defs>
                <linearGradient id="quillGrad" x1="4" y1="32" x2="32" y2="4" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#4c1d95" />
                  <stop offset="60%" stopColor="#6d28d9" />
                  <stop offset="100%" stopColor="#8b5cf6" />
                </linearGradient>
              </defs>
              <path
                d="M29.5 5.5C22.5 6 15.8 10.2 12 16.5C10.1 19.6 9.3 23 9.7 25.8L5.5 30L7 31.5L11.2 27.3C14.1 27.6 17.5 26.6 20.6 24.4C26.2 20.4 29.5 13.3 29.5 5.5Z"
                fill="url(#quillGrad)"
              />
              <path
                d="M11 26.5C14.8 22.7 20.4 16.4 27.2 8.8"
                stroke="#faf9fc"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <path
                d="M16 14.5L19.5 14M13.5 18.5L17.5 18"
                stroke="#faf9fc"
                strokeWidth="1.2"
                strokeLinecap="round"
                opacity="0.7"
              />
            </svg>
          </div>
          <div className="leading-tight">
            <div className="font-devanagari text-[17px] font-bold tracking-tight text-[#18182f]">
              शब्ददर्पण
            </div>
            <div className="text-[11px] font-medium tracking-[0.04em] text-[#64647a]">
              ShabdDarpan
            </div>
          </div>
        </button>

        {/* Center Navigation */}
        <nav className="hidden items-center gap-8 md:flex">
          {NAV_ITEMS.map((item) => {
            const isActive = activeNav === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id, item.target)}
                className={`relative py-1.5 text-[13.5px] font-medium transition-colors duration-200 focus:outline-none ${
                  isActive
                    ? 'text-[#18182f]'
                    : 'text-[#64647a] hover:text-[#18182f]'
                }`}
              >
                {item.label}
                {isActive && (
                  <motion.span
                    layoutId="navbar-active-underline"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    className="absolute inset-x-0 -bottom-[2px] h-[1.5px] rounded-full bg-[#6d28d9]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <a href="/?studio" className="rounded-full bg-[#6d28d9] px-4 py-2 text-sm font-semibold text-white">NLP Studio</a>
        {/* Right CTA Button */}
        <Magnet padding={35} magnetStrength={4}>
          <button
            onClick={onOpenReport}
            className="group inline-flex items-center gap-1.5 rounded-full bg-[#14152b] px-5 py-2.5 text-[13px] font-medium text-white shadow-[0_8px_20px_-6px_rgba(20,21,43,0.4)] transition-all duration-200 hover:bg-[#23254a] hover:shadow-[0_12px_24px_-6px_rgba(109,40,217,0.35)] focus:outline-none"
          >
            <span>View Report</span>
            <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </button>
        </Magnet>
      </div>
    </header>
  );
}
