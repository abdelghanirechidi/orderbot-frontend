import { useState, useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Mail, Lock, User, Store, Phone, ArrowRight, MessageCircle, ChefHat, TrendingUp, Check, Star, Zap, Sparkles, Crown, RefreshCw, Home } from 'lucide-react';
import useAuthStore from '../stores/authStore';
import * as authApi from '../api/auth';
import LanguageSelector from '../components/common/LanguageSelector';
import { changeLanguage } from '../i18n';
import './LoginPage.css';

const PLANS = [
  {
    code: 'BASIC',
    name: 'Basique',
    price: 39,
    icon: Star,
    description: 'Commandes manuelles',
  },
  {
    code: 'PRO',
    name: 'Pro',
    price: 89,
    icon: Zap,
    popular: true,
    description: 'WhatsApp inclus',
  },
  {
    code: 'ULTRA',
    name: 'Ultra',
    price: 179,
    icon: Crown,
    description: 'Support dédié',
  },
];

const LoginPage = () => {
  const { isAuthenticated, login } = useAuthStore();
  const location = useLocation();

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
      setError(err.response?.data?.error || 'Une erreur est survenue');
    } finally {
      setLoading(false);
    }
  };

  const features = [
    { icon: MessageCircle, title: 'Commandes WhatsApp', desc: 'Recevez les commandes directement via WhatsApp' },
    { icon: ChefHat, title: 'Gestion simplifiée', desc: 'Gérez votre menu et vos commandes facilement' },
    { icon: TrendingUp, title: 'Statistiques', desc: 'Suivez vos performances en temps réel' },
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
            La solution complète pour gérer les commandes de votre restaurant via WhatsApp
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
          <p>Rejoignez des centaines de restaurants qui font confiance à OrderBot</p>
        </div>
      </div>

      {/* Right panel - Form */}
      <div className="login-form-panel">
        {/* Home button - top left */}
        <button
          onClick={() => window.location.href = '/'}
          className="login-home-button"
          type="button"
          aria-label="Retour à l'accueil"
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
              {isLogin ? 'Ravi de vous revoir' : 'Créer un compte'}
            </h1>
            <p className="login-form-subtitle">
              {isLogin
                ? 'Connectez-vous pour accéder à votre dashboard'
                : 'Inscrivez votre restaurant en quelques minutes'}
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="login-form">
            {!isLogin && (
              <>
                {/* Plan Selection - Optionnel */}
                <div className="login-plan-section">
                  <label className="login-plan-label">
                    Choisissez votre forfait
                    <span className="login-plan-label-hint">(7 jours d'essai gratuit par défaut)</span>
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
                            <span className="login-plan-popular">Populaire</span>
                          )}
                          <div className="login-plan-header">
                            <Icon />
                            <span className="login-plan-name">{plan.name}</span>
                          </div>
                          <p className="login-plan-price">
                            {plan.price}€
                            <span className="login-plan-price-unit">/mois</span>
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
                      Essai gratuit 7 jours du plan Basique - aucune carte bancaire requise
                    </p>
                  )}
                </div>

                <div className="login-input-row">
                  <div className="login-input-group">
                    <label className="login-input-label">Prénom</label>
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
                    <label className="login-input-label">Nom</label>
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
                  <label className="login-input-label">Nom du restaurant *</label>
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
                  <label className="login-input-label">Téléphone</label>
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
              <label className="login-input-label">Email *</label>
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
                <label className="login-input-label">Mot de passe *</label>
                {isLogin && (
                  <a href="#" className="login-forgot-password">
                    Mot de passe oublié ?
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
                <label htmlFor="rememberMe">Se souvenir de moi</label>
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
              {isLogin ? 'Se connecter' : "S'inscrire"}
              <ArrowRight />
            </button>
          </form>

          {/* Divider */}
          <div className="login-divider">
            <div className="login-divider-text">
              <span>ou</span>
            </div>
          </div>

          {/* Switch mode */}
          <p className="login-toggle">
            {isLogin ? "Pas encore de compte ? " : "Déjà un compte ? "}
            <button
              type="button"
              onClick={() => setIsLogin(!isLogin)}
              className="login-toggle-btn"
            >
              {isLogin ? "Créer un compte" : "Se connecter"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
