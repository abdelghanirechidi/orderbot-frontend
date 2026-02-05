import { useState, useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Mail, Lock, User, Store, Phone, ArrowRight, MessageCircle, ChefHat, TrendingUp, Check, Star, Zap, Sparkles, Crown, RefreshCw, Home } from 'lucide-react';
import useAuthStore from '../stores/authStore';
import * as authApi from '../api/auth';
import LanguageSelector from '../components/common/LanguageSelector';
import { changeLanguage } from '../i18n';
import './LoginPage.css';

const getPlans = (t) => [
  {
    code: 'BASIC',
    name: t('plans.basic'),
    price: 39,
    icon: Star,
    description: t('login.manualOrders'),
  },
  {
    code: 'PRO',
    name: t('plans.pro'),
    price: 89,
    icon: Zap,
    popular: true,
    description: t('login.whatsappIncluded'),
  },
  {
    code: 'ULTRA',
    name: t('plans.ultra'),
    price: 179,
    icon: Crown,
    description: t('login.dedicatedSupport'),
  },
];

const LoginPage = () => {
  const { t } = useTranslation();
  const { isAuthenticated, login } = useAuthStore();
  const location = useLocation();

  const PLANS = getPlans(t);

  // Récupérer le plan présélectionné depuis la navigation
  const preselectedPlan = location.state?.selectedPlan || null;
  const shouldRegister = location.state?.isRegister || false;

  const [isLogin, setIsLogin] = useState(!shouldRegister);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedPlan, setSelectedPlan] = useState(preselectedPlan || ''); // Vide = essai gratuit BASIC
  const [rememberMe, setRememberMe] = useState(false);

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    restaurantName: '',
    phone: '',
  });

  // Mettre à jour si le plan change via navigation
  useEffect(() => {
    if (preselectedPlan) {
      setSelectedPlan(preselectedPlan);
      setIsLogin(false);
    }
  }, [preselectedPlan]);

  if (isAuthenticated) {
    return <Navigate to="/app/dashboard" replace />;
  }

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      let data;
      if (isLogin) {
        data = await authApi.login(formData.email, formData.password, rememberMe);
      } else {
        // Inclure le plan sélectionné dans l'inscription (vide = essai gratuit BASIC)
        data = await authApi.register({ ...formData, planCode: selectedPlan || undefined });
      }

      // Check if user is a super admin
      if (data.isSuperAdmin) {
        // SECURITY: Token is now in httpOnly cookie (set by backend)
        // Just save admin data to localStorage for admin panel access
        localStorage.setItem('admin_data', JSON.stringify({
          id: data.user.id,
          email: data.user.email,
          name: data.user.firstName,
          role: 'superadmin',
        }));
        // Redirect to admin dashboard
        window.location.href = '/admin';
        return;
      }

      // Si une URL Stripe est retournée (inscription avec plan payant), rediriger
      if (data.checkoutUrl) {
        // SECURITY: Token is now in httpOnly cookie, no need to save it
        // Just save user data for after payment
        localStorage.setItem('pending_auth', JSON.stringify({
          user: data.user,
          restaurant: data.restaurant,
          subscription: data.subscription,
        }));
        // Rediriger vers Stripe Checkout
        window.location.href = data.checkoutUrl;
        return;
      }

      // Connexion normale ou inscription BASIC
      // SECURITY: Token is now in httpOnly cookie (not in response)
      login(data.user, data.restaurant, data.subscription);

      // Appliquer la langue de l'utilisateur si définie
      if (data.user?.language) {
        changeLanguage(data.user.language);
      }
    } catch (err) {
      setError(err.response?.data?.error || t('auth.errorOccurred'));
    } finally {
      setLoading(false);
    }
  };

  const features = [
    { icon: MessageCircle, title: t('login.whatsappOrders'), desc: t('login.whatsappOrdersDesc') },
    { icon: ChefHat, title: t('login.simplifiedManagement'), desc: t('login.simplifiedManagementDesc') },
    { icon: TrendingUp, title: t('login.statistics'), desc: t('login.statisticsDesc') },
  ];

  return (
    <div className="login-page">
      {/* Left panel - Branding */}
      <div className="login-branding-panel">
        {/* Background pattern */}
        <div className="login-branding-bg">
          <div className="login-branding-blob"></div>
          <div className="login-branding-blob"></div>
        </div>

        {/* Content */}
        <div className="login-branding-content">
          <div className="login-logo">
            <div className="login-logo-icon">
              <ChefHat />
            </div>
            <span className="login-logo-text">OrderBot</span>
          </div>
          <p className="login-tagline">
            {t('login.tagline')}
          </p>
        </div>

        {/* Features */}
        <div className="login-features">
          {features.map((feature, i) => {
            const Icon = feature.icon;
            return (
              <div key={i} className="login-feature">
                <div className="login-feature-icon">
                  <Icon />
                </div>
                <div className="login-feature-content">
                  <h3>{feature.title}</h3>
                  <p>{feature.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="login-branding-footer">
          <p>{t('login.trustMessage')}</p>
        </div>
      </div>

      {/* Right panel - Form */}
      <div className="login-form-panel">
        {/* Home button - top left */}
        <button
          onClick={() => window.location.href = '/'}
          className="login-home-button"
          type="button"
          aria-label={t('auth.backToHome')}
        >
          <Home className="w-5 h-5" />
        </button>

        {/* Language selector - top right */}
        <div className="login-language-selector">
          <LanguageSelector saveToDb={false} />
        </div>

        <div className="login-form-container">
          {/* Mobile logo */}
          <div className="login-mobile-logo">
            <div className="login-mobile-logo-icon">
              <ChefHat />
            </div>
            <span className="login-mobile-logo-text">OrderBot</span>
          </div>

          {/* Header */}
          <div className="login-form-header">
            <h1 className="login-form-title">
              {isLogin ? t('auth.welcomeBack') : t('auth.createAccount')}
            </h1>
            <p className="login-form-subtitle">
              {isLogin
                ? t('auth.connectToDashboard')
                : t('auth.registerInMinutes')}
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="login-form">
            {!isLogin && (
              <>
                {/* Plan Selection - Optionnel */}
                <div className="login-plan-section">
                  <label className="login-plan-label">
                    {t('login.choosePlan')}
                    <span className="login-plan-label-hint">({t('login.freeTrial')})</span>
                  </label>
                  <div className="login-plans-grid">
                    {PLANS.map((plan) => {
                      const Icon = plan.icon;
                      const isSelected = selectedPlan === plan.code;
                      return (
                        <button
                          key={plan.code}
                          type="button"
                          onClick={() => setSelectedPlan(isSelected ? '' : plan.code)}
                          className={`login-plan-card ${isSelected ? 'active' : ''}`}
                        >
                          {plan.popular && (
                            <span className="login-plan-popular">{t('login.popular')}</span>
                          )}
                          <div className="login-plan-header">
                            <Icon />
                            <span className="login-plan-name">{plan.name}</span>
                          </div>
                          <p className="login-plan-price">
                            {plan.price}€
                            <span className="login-plan-price-unit">/{t('plans.month')}</span>
                          </p>
                          <p className="login-plan-description">{plan.description}</p>
                          {isSelected && (
                            <div className="login-plan-check">
                              <Check />
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                  {!selectedPlan && (
                    <p className="login-trial-notice">
                      <Sparkles />
                      {t('login.freeTrialNotice')}
                    </p>
                  )}
                </div>

                <div className="login-input-row">
                  <div className="login-input-group">
                    <label className="login-input-label">{t('auth.firstName')}</label>
                    <div className="login-input-wrapper">
                      <User className="login-input-icon" />
                      <input
                        type="text"
                        name="firstName"
                        value={formData.firstName}
                        onChange={handleChange}
                        placeholder="Jean"
                        className="login-input"
                      />
                    </div>
                  </div>
                  <div className="login-input-group">
                    <label className="login-input-label">{t('auth.lastName')}</label>
                    <div className="login-input-wrapper">
                      <User className="login-input-icon" />
                      <input
                        type="text"
                        name="lastName"
                        value={formData.lastName}
                        onChange={handleChange}
                        placeholder="Dupont"
                        className="login-input"
                      />
                    </div>
                  </div>
                </div>

                <div className="login-input-group">
                  <label className="login-input-label">{t('auth.restaurantName')} *</label>
                  <div className="login-input-wrapper">
                    <Store className="login-input-icon" />
                    <input
                      type="text"
                      name="restaurantName"
                      value={formData.restaurantName}
                      onChange={handleChange}
                      placeholder="Pizzeria Roma"
                      required={!isLogin}
                      className="login-input"
                    />
                  </div>
                </div>

                <div className="login-input-group">
                  <label className="login-input-label">{t('common.phone')}</label>
                  <div className="login-input-wrapper">
                    <Phone className="login-input-icon" />
                    <input
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      placeholder="06 12 34 56 78"
                      className="login-input"
                    />
                  </div>
                </div>
              </>
            )}

            <div className="login-input-group">
              <label className="login-input-label">{t('common.email')} *</label>
              <div className="login-input-wrapper">
                <Mail className="login-input-icon" />
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="email@exemple.com"
                  required
                  className="login-input"
                />
              </div>
            </div>

            <div className="login-input-group">
              <div className="login-password-header">
                <label className="login-input-label">{t('auth.password')} *</label>
                {isLogin && (
                  <a href="#" className="login-forgot-password">
                    {t('auth.forgotPassword')}
                  </a>
                )}
              </div>
              <div className="login-input-wrapper">
                <Lock className="login-input-icon" />
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  required
                  minLength={8}
                  className="login-input"
                />
              </div>
            </div>

            {/* Remember Me - only for login */}
            {isLogin && (
              <div className="login-remember">
                <input
                  type="checkbox"
                  id="rememberMe"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <label htmlFor="rememberMe">{t('auth.rememberMe')}</label>
              </div>
            )}

            {error && (
              <div className="login-error">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="login-submit-btn"
              disabled={loading}
            >
              {loading && (
                <div className="login-spinner">
                  <RefreshCw size={16} />
                </div>
              )}
              {isLogin ? t('auth.signIn') : t('auth.signUp')}
              <ArrowRight />
            </button>
          </form>

          {/* Divider */}
          <div className="login-divider">
            <div className="login-divider-text">
              <span>{t('common.or')}</span>
            </div>
          </div>

          {/* Switch mode */}
          <p className="login-toggle">
            {isLogin ? t('auth.noAccount') + " " : t('auth.alreadyHaveAccount') + " "}
            <button
              type="button"
              onClick={() => setIsLogin(!isLogin)}
              className="login-toggle-btn"
            >
              {isLogin ? t('auth.createAccount') : t('auth.signIn')}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
