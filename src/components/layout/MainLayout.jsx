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
    '/app/stats': t('nav.statistics'),
    '/app/settings': t('nav.settings'),
    '/app/profile': 'Mon Profil',
    '/app/messaging': 'Messagerie',
  };

  const title = pageTitles[location.pathname] || 'Dashboard';

  // Ne pas afficher l'alerte email sur la page messagerie (fullscreen)
  const isMessagingPage = location.pathname === '/app/messaging';

  return (
    <SubscriptionBlocker>
      <div className="min-h-screen bg-background">
        {/* Desktop Sidebar */}
        <Sidebar />

        {/* Main content */}
        <div className="lg:pl-64">
          <Header title={title} />
          <main className="p-3 sm:p-4 lg:p-8 pb-24 lg:pb-8">
            {/* Banderole période d'essai - masquée sur messagerie */}
            {!isMessagingPage && <TrialBanner />}

            {/* Alerte de vérification email - masquée sur messagerie */}
            {!isMessagingPage && <EmailVerificationAlert />}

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
