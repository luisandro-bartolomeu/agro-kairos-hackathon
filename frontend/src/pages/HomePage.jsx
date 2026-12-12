import AboutSection from '../components/home/AboutSection.jsx';
import DataSourcesSection from '../components/home/DataSourcesSection.jsx';
import HeroSection from '../components/home/HeroSection.jsx';
import HowItWorksSection from '../components/home/HowItWorksSection.jsx';
import KeyInsightsSection from '../components/home/KeyInsightsSection.jsx';
import RealScenariosSection from '../components/home/RealScenariosSection.jsx';
import WhoIsItForSection from '../components/home/WhoIsItForSection.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

export default function HomePage() {
  useDocumentTitle(null);

  return (
    <>
      <HeroSection />
      <WhoIsItForSection />
      <AboutSection />
      <HowItWorksSection />
      <RealScenariosSection />
      <KeyInsightsSection />
      <DataSourcesSection />
    </>
  );
}
