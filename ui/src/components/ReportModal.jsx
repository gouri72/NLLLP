import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';

export default function ReportModal({ open, onClose, summary, cleanCoverage, rawCoverage }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#18182f]/35 p-4 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 300, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel relative max-h-[86vh] w-full max-w-[820px] overflow-y-auto rounded-[28px] bg-[#faf9fc]/95 p-7 sm:p-10"
          >
            <button
              onClick={onClose}
              aria-label="Close report"
              className="absolute right-6 top-6 flex h-9 w-9 items-center justify-center rounded-full border border-[#18182f]/10 bg-white/80 text-[#18182f] transition-colors hover:bg-[#6d28d9] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="text-[11px] font-semibold tracking-[0.2em] text-[#6d28d9] uppercase">
              Empirical Report · Phase 1
            </div>
            <h2 className="mt-2 font-serif-display text-[32px] font-medium text-[#18182f]">
              शब्ददर्पण · ShabdDarpan
            </h2>
            <p className="mt-2 text-[13.5px] leading-relaxed text-[#5c5b72]">
              Dataset: <span className="font-medium text-[#18182f]">{summary.dataset}</span> ({summary.configuration}, revision{' '}
              <code className="text-[#6d28d9]">{summary.revision.slice(0, 12)}</code>).{' '}
              {summary.articles.toLocaleString()} unique articles processed, {summary.duplicate_articles_removed.toLocaleString()} exact duplicates excluded.
            </p>

            {/* Key Observations */}
            <div className="mt-6 grid grid-cols-2 gap-4 rounded-2xl border border-[#18182f]/[0.08] bg-white/70 p-5 sm:grid-cols-4">
              <div>
                <div className="text-[11px] text-[#78778c]">Raw Tokens</div>
                <div className="mt-1 font-serif-display text-[20px] font-semibold text-[#18182f]">
                  {summary.raw.tokens.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#78778c]">Clean Tokens</div>
                <div className="mt-1 font-serif-display text-[20px] font-semibold text-[#6d28d9]">
                  {summary.clean.tokens.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#78778c]">Sentences</div>
                <div className="mt-1 font-serif-display text-[20px] font-semibold text-[#18182f]">
                  {summary.sentences.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#78778c]">Clean Hapax</div>
                <div className="mt-1 font-serif-display text-[20px] font-semibold text-[#18182f]">
                  {summary.clean.hapax.toLocaleString()}
                </div>
              </div>
            </div>

            {/* Coverage Table */}
            <div className="mt-7">
              <h3 className="font-serif-display text-[20px] font-medium text-[#18182f]">
                Coverage Comparison
              </h3>
              <div className="mt-3 overflow-hidden rounded-2xl border border-[#18182f]/[0.08] bg-white/75">
                <table className="w-full text-left text-[13px]">
                  <thead className="border-b border-[#18182f]/[0.07] bg-[#f4f1fb] text-[11.5px] font-semibold text-[#4c4b63] uppercase">
                    <tr>
                      <th className="px-4 py-2.5">Coverage</th>
                      <th className="px-4 py-2.5 text-right">Raw Types</th>
                      <th className="px-4 py-2.5 text-right">Clean Types</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#18182f]/[0.06]">
                    {cleanCoverage.map((row, idx) => (
                      <tr key={row.percentage} className="hover:bg-[#6d28d9]/[0.03]">
                        <td className="px-4 py-2 font-medium text-[#18182f]">{row.percentage}%</td>
                        <td className="px-4 py-2 text-right font-mono text-[#5c5b72]">
                          {rawCoverage[idx]?.types.toLocaleString()}
                        </td>
                        <td className="px-4 py-2 text-right font-mono font-medium text-[#6d28d9]">
                          {row.types.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mt-6 rounded-2xl border border-[#6d28d9]/15 bg-[#6d28d9]/[0.04] p-4 text-[12.5px] leading-relaxed text-[#4e4d63]">
              <strong className="text-[#18182f]">Artifacts Note:</strong> Metrics above reflect the completed {summary.articles.toLocaleString()}-article dataset snapshot in{' '}
              <code>NLP/artifacts/summary.json</code> and <code>NLP/artifacts/report.md</code>.
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
