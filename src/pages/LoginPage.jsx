import { useState, useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Mail, Lock, User, Store, Phone, ArrowRight, MessageCircle, ChefHat, TrendingUp, Check, Star, Zap, Sparkles, Crown } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import useAuthStore from '../stores/authStore';
import * as authApi from '../api/auth';
import LoadingSpinner from '../components/common/LoadingSpinner';
import LanguageSelector from '../components/common/LanguageSelector';
import { changeLanguage } from '../i18n';
import { cn } from '../utils/cn';

const PLANS = [
  {
    code: 'BASIC',
    name: 'Basique',
    price: 39,
    icon: Star,
    color: 'border-slate-400',
    bgColor: 'bg-slate-500/10',
    description: 'Commandes manuelles',
  },
  {
    code: 'PRO',
    name: 'Pro',
    price: 89,
    icon: Zap,
    color: 'border-orange-500',
    bgColor: 'bg-orange-500/10',
    popular: true,
    description: 'WhatsApp inclus',
  },
  {
    code: 'ULTRA',
    name: 'Ultra',
    price: 179,
    icon: Crown,
    color: 'border-purple-500',
    bgColor: 'bg-purple-500/10',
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
        }));
        // Rediriger vers Stripe Checkout
        window.location.href = data.checkoutUrl;
        return;
      }

      // Connexion normale ou inscription BASIC
      // SECURITY: Token is now in httpOnly cookie (not in response)
      // Pass 'cookie' as placeholder since token is sent via cookie
      login('cookie', data.user, data.restaurant, data.subscription);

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
    <div className="min-h-screen flex">
      {/* Left panel - Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-orange-500 via-orange-600 to-red-600 p-12 flex-col justify-between relative overflow-hidden">
        {/* Background pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-20 w-72 h-72 rounded-full bg-white/20 blur-3xl" />
          <div className="absolute bottom-20 right-20 w-96 h-96 rounded-full bg-white/10 blur-3xl" />
        </div>

        {/* Content */}
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 bg-white/20 backdrop-blur rounded-xl flex items-center justify-center">
              <ChefHat className="w-7 h-7 text-white" />
            </div>
            <span className="text-3xl font-bold text-white">OrderBot</span>
          </div>
          <p className="text-white/80 text-lg mt-4 max-w-md">
            La solution complète pour gérer les commandes de votre restaurant via WhatsApp
          </p>
        </div>

        {/* Features */}
        <div className="relative z-10 space-y-6">
          {features.map((feature, i) => (
            <div key={i} className="flex items-start gap-4">
              <div className="w-12 h-12 bg-white/20 backdrop-blur rounded-xl flex items-center justify-center shrink-0">
                <feature.icon className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="text-white font-semibold text-lg">{feature.title}</h3>
                <p className="text-white/70">{feature.desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="relative z-10">
          <p className="text-white/60 text-sm">
            Rejoignez des centaines de restaurants qui font confiance a OrderBot
          </p>
        </div>
      </div>

      {/* Right panel - Form */}
      <div className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-12 bg-background relative overflow-y-auto">
        {/* Language selector - top right */}
        <div className="absolute top-3 right-3 sm:top-4 sm:right-4 z-10">
          <LanguageSelector saveToDb={false} />
        </div>

        <div className="w-full max-w-md py-4 sm:py-0">
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center justify-center gap-2 mb-6 sm:mb-8">
            <div className="w-9 h-9 sm:w-10 sm:h-10 bg-primary rounded-xl flex items-center justify-center">
              <ChefHat className="w-5 h-5 sm:w-6 sm:h-6 text-primary-foreground" />
            </div>
            <span className="text-xl sm:text-2xl font-bold text-foreground">OrderBot</span>
          </div>

          {/* Header */}
          <div className="mb-6 sm:mb-8">
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
              {isLogin ? 'Ravi de vous revoir' : 'Créer un compte'}
            </h1>
            <p className="text-muted-foreground mt-2">
              {isLogin
                ? 'Connectez-vous pour accéder à votre dashboard'
                : 'Inscrivez votre restaurant en quelques minutes'}
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
            {!isLogin && (
              <>
                {/* Plan Selection - Optionnel */}
                <div className="space-y-3">
                  <label className="text-sm font-medium text-foreground">
                    Choisissez votre forfait
                    <span className="text-muted-foreground font-normal ml-1 block sm:inline">(7 jours d'essai gratuit par défaut)</span>
                  </label>
                  <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                    {PLANS.map((plan) => {
                      const Icon = plan.icon;
                      const isSelected = selectedPlan === plan.code;
                      return (
                        <button
                          key={plan.code}
                          type="button"
                          onClick={() => setSelectedPlan(isSelected ? '' : plan.code)}
                          className={cn(
                            'relative p-2 sm:p-3 rounded-xl border-2 transition-all text-left',
                            isSelected
                              ? `${plan.color} ${plan.bgColor} ring-2 ring-offset-2 ring-primary/20`
                              : 'border-muted hover:border-muted-foreground/30 bg-muted/30'
                          )}
                        >
                          {plan.popular && (
                            <span className="absolute -top-2 left-1/2 -translate-x-1/2 px-1.5 sm:px-2 py-0.5 bg-orange-500 text-white text-[8px] sm:text-[9px] font-bold rounded-full whitespace-nowrap">
                              Populaire
                            </span>
                          )}
                          <div className="flex items-center gap-1 sm:gap-2 mb-0.5 sm:mb-1">
                            <Icon className={cn('w-3 h-3 sm:w-4 sm:h-4', isSelected ? 'text-primary' : 'text-muted-foreground')} />
                            <span className={cn('font-semibold text-xs sm:text-sm', isSelected ? 'text-foreground' : 'text-muted-foreground')}>
                              {plan.name}
                            </span>
                          </div>
                          <p className="text-sm sm:text-lg font-bold text-foreground">{plan.price}€<span className="text-[10px] sm:text-xs text-muted-foreground font-normal">/mois</span></p>
                          <p className="text-[9px] sm:text-[10px] text-muted-foreground mt-0.5 hidden sm:block">{plan.description}</p>
                          {isSelected && (
                            <div className="absolute top-1.5 sm:top-2 right-1.5 sm:right-2">
                              <Check className="w-3 h-3 sm:w-4 sm:h-4 text-primary" />
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                  {!selectedPlan && (
                    <p className="text-xs text-emerald-500 flex items-center gap-1">
                      <Sparkles className="w-3 h-3" />
                      Essai gratuit 7 jours du plan Basique - aucune carte bancaire requise
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <div className="space-y-1.5 sm:space-y-2">
                    <label className="text-sm font-medium text-foreground">Prénom</label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        name="firstName"
                        value={formData.firstName}
                        onChange={handleChange}
                        placeholder="Jean"
                        className="pl-10 h-11 bg-muted/50 border-0 focus:bg-background focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">Nom</label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        name="lastName"
                        value={formData.lastName}
                        onChange={handleChange}
                        placeholder="Dupont"
                        className="pl-10 h-11 bg-muted/50 border-0 focus:bg-background focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Nom du restaurant *</label>
                  <div className="relative">
                    <Store className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      name="restaurantName"
                      value={formData.restaurantName}
                      onChange={handleChange}
                      placeholder="Pizzeria Roma"
                      required={!isLogin}
                      className="pl-10 h-11 bg-muted/50 border-0 focus:bg-background focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Téléphone</label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      name="phone"
                      type="tel"
                      value={formData.phone}
                      onChange={handleChange}
                      placeholder="06 12 34 56 78"
                      className="pl-10 h-11 bg-muted/50 border-0 focus:bg-background focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                </div>
              </>
            )}

            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Email *</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="email@exemple.com"
                  required
                  className="pl-10 h-11 bg-muted/50 border-0 focus:bg-background focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-foreground">Mot de passe *</label>
                {isLogin && (
                  <button type="button" className="text-sm text-primary hover:underline">
                    Mot de passe oublié ?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  name="password"
                  type="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  required
                  minLength={8}
                  className="pl-10 h-11 bg-muted/50 border-0 focus:bg-background focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>

            {/* Remember Me - only for login */}
            {isLogin && (
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="rememberMe"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-border bg-muted text-primary focus:ring-primary/20"
                />
                <label htmlFor="rememberMe" className="text-sm text-muted-foreground cursor-pointer">
                  Se souvenir de moi
                </label>
              </div>
            )}

            {error && (
              <div className="p-4 text-sm text-destructive bg-destructive/10 rounded-xl border border-destructive/20">
                {error}
              </div>
            )}

            <Button
              type="submit"
              className="w-full h-11 text-base font-semibold rounded-xl shadow-lg shadow-primary/25 hover:shadow-primary/40 transition-all"
              disabled={loading}
            >
              {loading ? (
                <LoadingSpinner size="sm" className="mr-2" />
              ) : null}
              {isLogin ? 'Se connecter' : "S'inscrire"}
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </form>

          {/* Divider */}
          <div className="relative my-8">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-2 text-muted-foreground">ou</span>
            </div>
          </div>

          {/* Switch mode */}
          <p className="text-center text-sm text-muted-foreground">
            {isLogin ? "Pas encore de compte ? " : "Déjà un compte ? "}
            <button
              type="button"
              onClick={() => setIsLogin(!isLogin)}
              className="text-primary hover:underline font-semibold"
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
