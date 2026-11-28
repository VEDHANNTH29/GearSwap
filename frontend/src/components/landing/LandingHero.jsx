import { useNavigate } from 'react-router-dom';
import HeroBanner from '../HeroBanner';

export default function LandingHero() {
  const navigate = useNavigate();

  return (
    <section className="bg-transparent pt-6 pb-8 sm:pt-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 animate-gs-fade-up">
        <HeroBanner onBrowseClick={() => navigate('/marketplace')} />
      </div>
    </section>
  );
}
