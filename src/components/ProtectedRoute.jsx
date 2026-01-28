import { useEffect, useState } from 'react';
import { Navigate, useLocation, useSearchParams } from 'react-router-dom';
import useAuthStore from '../stores/authStore';
import useSubscriptionStore from '../stores/subscriptionStore';
import RealtimeProvider from './providers/RealtimeProvider';
import * as authApi from '../api/auth';
import LoadingSpinner from './common/LoadingSpinner';

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, login, setSubscription } = useAuthStore();
  const { isLoaded } = useSubscriptionStore();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [isCheckingPendingAuth, setIsCheckingPendingAuth] = useState(true);

  // Vérifier s'il y a un pending_auth après retour de Stripe
  useEffect(() => {
    const checkPendingAuth = async () => {
      const paymentStatus = searchParams.get('payment');
      const pendingAuthStr = localStorage.getItem('pending_auth');

      if (paymentStatus === 'success' && pendingAuthStr) {
        try {
          const pendingAuth = JSON.parse(pendingAuthStr);
          // SECURITY: Token is now in httpOnly cookie (set by backend during Stripe callback)
          // Just restore user data from pending_auth
          login(pendingAuth.user, pendingAuth.restaurant, pendingAuth.subscription);
          // Nettoyer le pending_auth
          localStorage.removeItem('pending_auth');
        } catch (error) {
          console.error('Failed to restore pending auth:', error);
          localStorage.removeItem('pending_auth');
        }
      } else if (!isAuthenticated) {
        // Nettoyer si pas de paiement réussi
        localStorage.removeItem('pending_auth');
      }
      setIsCheckingPendingAuth(false);
    };

    checkPendingAuth();
  }, [searchParams, login, isAuthenticated]);

  // Charger les infos d'abonnement au démarrage - toujours rafraîchir depuis le serveur
  useEffect(() => {
    const loadSubscription = async () => {
      if (isAuthenticated) {
        try {
          const data = await authApi.getMe();
          if (data.subscription) {
            setSubscription(data.subscription);
          }
        } catch (error) {
          console.error('Failed to load subscription:', error);
        }
      }
    };
    loadSubscription();
  }, [isAuthenticated, setSubscription]);

  // Afficher un loader pendant la vérification
  if (isCheckingPendingAuth) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <LoadingSpinner size="xl" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <RealtimeProvider>{children}</RealtimeProvider>;
};

export default ProtectedRoute;
