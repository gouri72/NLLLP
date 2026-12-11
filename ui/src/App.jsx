import { useEffect, useState } from 'react';
import Studio from './components/Studio';
import corpusData from './data/corpusData.json';
import SilkWaveBackdrop from './components/SilkWaveBackdrop';
import Navbar from './components/Navbar';
import VerticalStepper from './components/VerticalStepper';
import HeroSection from './components/HeroSection';
import CorpusSection from './components/CorpusSection';
import VocabularySection from './components/VocabularySection';
import CoverageSection from './components/CoverageSection';
import StructureSection from './components/StructureSection';
import InsightsSection from './components/InsightsSection';
import ReportModal from './components/ReportModal';

const SECTION_MAP = [
  { id: 'section-01', step: '01', nav: 'overview' },
  { id: 'section-02', step: '02', nav: 'corpus' },
  { id: 'section-03', step: '03', nav: 'vocabulary' },
  { id: 'section-04', step: '04', nav: 'coverage' },
  { id: 'section-05', step: '05', nav: 'coverage' },
  { id: 'section-06', step: '06', nav: 'research' },
];

export default function App() {
  const [activeNav, setActiveNav] = useState('overview');
  const [activeStep, setActiveStep] = useState('01');
  const [reportOpen, setReportOpen] = useState(false);

  useEffect(() => {
    if (window.location.hash) document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
    const observers = [];
    SECTION_MAP.forEach(({ id, step, nav }) => {
      const el = document.getElementById(id);
      if (!el) return;
      const obs = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setActiveStep(step);
            setActiveNav(nav);
          }
        },
        { rootMargin: '-38% 0px -48% 0px', threshold: 0.01 }
      );
      obs.observe(el);
      observers.push(obs);
    });
    return () => observers.forEach((o) => o.disconnect());
  }, []);

  const scrollToSection = (nav, targetId, stepOverride) => {
    setActiveNav(nav);
    if (stepOverride) setActiveStep(stepOverride);
    const el = document.getElementById(targetId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const studio = new URLSearchParams(window.location.search).has("studio");

  return (
    <div className="relative min-h-screen">
      <SilkWaveBackdrop />

      <Navbar
        activeNav={studio ? 'studio' : activeNav}
        onNavigate={(nav, target) => studio ? window.location.assign("/#" + target) : scrollToSection(nav, target)}
        onOpenReport={() => setReportOpen(true)}
      />

      {studio ? <Studio /> : <>
      <VerticalStepper
        activeStep={activeStep}
        onSelectStep={(nav, id, step) => scrollToSection(nav, id, step)}
      />

      <main className="relative z-10">
        <HeroSection
          summary={corpusData.summary}
          onExploreNext={() => scrollToSection('corpus', 'section-02', '02')}
        />

        <CorpusSection summary={corpusData.summary} />

        <VocabularySection
          summary={corpusData.summary}
          topClean={corpusData.topClean}
          topRaw={corpusData.topRaw}
          zipfPoints={corpusData.zipfPoints}
        />

        <CoverageSection
          cleanCoverage={corpusData.cleanCoverage}
          rawCoverage={corpusData.rawCoverage}
          cleanCurve={corpusData.cleanCurve}
          rawCurve={corpusData.rawCurve}
          vocabGrowth={corpusData.vocabGrowth}
        />

        <StructureSection
          summary={corpusData.summary}
          sentenceLength={corpusData.sentenceLength}
          codepointLength={corpusData.codepointLength}
          graphemeLength={corpusData.graphemeLength}
        />

        <InsightsSection summary={corpusData.summary} onOpenReport={() => setReportOpen(true)} />
      </main>
      </>}

      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        summary={corpusData.summary}
        cleanCoverage={corpusData.cleanCoverage}
        rawCoverage={corpusData.rawCoverage}
      />
    </div>
  );
}
