import { Outlet, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Sidebar from './Sidebar';
import Header from './Header';
import MobileNav from './MobileNav';
import SubscriptionBlocker from '../subscription/SubscriptionBlocker';
import TrialBanner from '../subscription/TrialBanner';
import EmailVerificationAlert from '../common/EmailVerificationAlert';

const MainLayout = () => {
  const { t } = useTranslation();
  const location = useLocation();

  const pageTitles = {
    '/app/dashboard': t('nav.orders'),
    '/app/menu': t('nav.menu'),
    '/app/stats': t('nav.stats'),
    '/app/settings': t('nav.settings'),
    '/app/profile': 'Mon Profil',
  };

  const title = pageTitles[location.pathname] || 'Dashboard';

  return (
    <SubscriptionBlocker>
      <div className="min-h-screen bg-background">
        {/* Desktop Sidebar */}
        <Sidebar />

        {/* Main content */}
        <div className="lg:pl-64">
          <Header title={title} />
          <main className="p-4 lg:p-8">
            {/* Banderole période d'essai */}
            <TrialBanner />

            {/* Alerte de vérification email */}
            <EmailVerificationAlert />

            <Outlet />
          </main>
        </div>

        {/* Mobile bottom navigation */}
        <MobileNav />
      </div>
    </SubscriptionBlocker>
  );
};

export default MainLayout;
