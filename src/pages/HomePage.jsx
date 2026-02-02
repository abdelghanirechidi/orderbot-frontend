import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Play,
  MessageCircle,
  Bell,
  BarChart3,
  ChefHat,
  Smartphone,
  ArrowRight,
  Check,
  Zap,
  Clock,
  Users,
  Wrench,
  Star,
  Sparkles,
  LayoutDashboard,
} from 'lucide-react';
import { Button } from '../components/ui/button';
import LanguageSelector from '../components/common/LanguageSelector';
import useAuthStore from '../stores/authStore';
import './HomePage.css';

const HomePage = () => {
  const [isPlaying, setIsPlaying] = useState(false);
  const navigate = useNavigate();
  const { isAuthenticated } = useAuthStore();

  const handleSelectPlan = (planCode) => {
    navigate('/login', { state: { selectedPlan: planCode, isRegister: true } });
  };

  const features = [
    {
      icon: MessageCircle,
      title: 'Commandes WhatsApp',
      description: 'Vos clients commandent directement via WhatsApp. Pas besoin d\'application.',
      color: 'text-green-500',
      bgColor: 'bg-green-500/10',
    },
    {
      icon: Bell,
      title: 'Notifications en temps réel',
      description: 'Recevez chaque commande instantanément sur votre tableau de bord.',
      color: 'text-blue-500',
      bgColor: 'bg-blue-500/10',
    },
    {
      icon: ChefHat,
      title: 'Gestion simplifiée',
      description: 'Gérez vos commandes, menu et paramètres depuis une interface intuitive.',
      color: 'text-orange-500',
      bgColor: 'bg-orange-500/10',
    },
    {
      icon: BarChart3,
      title: 'Statistiques détaillées',
      description: 'Suivez vos ventes, produits populaires et performances en un coup d\'œil.',
      color: 'text-purple-500',
      bgColor: 'bg-purple-500/10',
    },
  ];

  const steps = [
    {
      number: '1',
      title: 'Le client envoie "Menu"',
      description: 'Via WhatsApp, le client demande le menu du restaurant.',
    },
    {
      number: '2',
      title: 'Il choisit ses articles',
      description: 'Le chatbot affiche le menu et prend la commande automatiquement.',
    },
    {
      number: '3',
      title: 'Vous recevez la commande',
      description: 'La commande apparaît instantanément sur votre tableau de bord.',
    },
    {
      number: '4',
      title: 'Vous gérez le statut',
      description: 'Accepter, préparer, livrer - tout en quelques clics.',
    },
  ];

  const benefits = [
    { icon: Zap, text: 'Mise en place en 5 minutes' },
    { icon: Clock, text: 'Gain de temps considérable' },
    { icon: Users, text: 'Expérience client améliorée' },
    { icon: Smartphone, text: 'Accessible sur tous les appareils' },
  ];

  const plans = [
    {
      name: 'Basique',
      code: 'BASIC',
      price: '39',
      description: 'Idéal pour démarrer',
      icon: Star,
      color: 'border-slate-500',
      features: [
        'Numérisation des commandes manuelles',
        'Création et gestion du menu',
        'Tableau de bord simple',
        'Historique des commandes',
        'Support par email',
      ],
      notIncluded: [
        'Commandes via WhatsApp',
        'Statistiques avancées',
        'Maintenance prioritaire',
      ],
    },
    {
      name: 'Pro',
      code: 'PRO',
      price: '89',
      description: 'Le plus populaire',
      icon: Zap,
      color: 'border-orange-500',
      popular: true,
      features: [
        'Toutes les fonctionnalités Basique',
        'Commandes via WhatsApp',
        'Chatbot personnalisé',
        'Statistiques détaillées',
        'Notifications en temps réel',
        'Support prioritaire',
      ],
      notIncluded: [
        'Maintenance dédiée',
        'Accès en avant-première',
      ],
    },
    {
      name: 'Ultra',
      code: 'ULTRA',
      price: '179',
      description: 'Pour les professionnels',
      icon: Sparkles,
      color: 'border-purple-500',
      features: [
        'Toutes les fonctionnalités Pro',
        'Service de maintenance dédié',
        'Nouvelles fonctionnalités en avant-première',
        'Configuration sur mesure',
        'Formation personnalisée',
        'Support téléphonique 7j/7',
        'Intégrations sur demande',
      ],
      notIncluded: [],
    },
  ];

  return (
    <div className="home-page min-h-screen bg-gradient-to-br from-black via-zinc-950 to-zinc-900">
      {/* Header */}
      <header className="border-b border-white/10 bg-black/20 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 py-3 sm:py-4 flex items-center justify-between">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="relative">
              <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-br from-orange-500 via-orange-400 to-amber-500 rounded-lg sm:rounded-xl flex items-center justify-center shadow-lg shadow-orange-500/25">
                <ChefHat className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
              </div>
              <div className="absolute inset-0 bg-orange-500/20 rounded-xl blur-xl -z-10" />
            </div>
            <div>
              <span className="text-lg sm:text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-amber-400">OrderBot</span>
              <p className="text-[9px] sm:text-[10px] text-slate-400 -mt-0.5 hidden xs:block">Dashboard Pro</p>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden sm:block">
              <LanguageSelector saveToDb={false} />
            </div>
            {isAuthenticated ? (
              <Link to="/app/dashboard">
                <Button className="bg-orange-500 hover:bg-orange-600 text-white text-sm sm:text-base px-3 sm:px-4 py-2">
                  <LayoutDashboard className="w-4 h-4 mr-1 sm:mr-2" />
                  <span className="hidden sm:inline">Retour au dashboard</span>
                  <span className="sm:hidden">Dashboard</span>
                </Button>
              </Link>
            ) : (
              <Link to="/login">
                <Button className="bg-orange-500 hover:bg-orange-600 text-white text-sm sm:text-base px-3 sm:px-4 py-2">
                  <span className="hidden sm:inline">Se connecter</span>
                  <span className="sm:hidden">Connexion</span>
                  <ArrowRight className="w-4 h-4 ml-1 sm:ml-2" />
                </Button>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-10 sm:py-16 px-4">
        <div className="max-w-6xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-400 text-xs sm:text-sm mb-4 sm:mb-6">
            <Zap className="w-3 h-3 sm:w-4 sm:h-4" />
            Solution SaaS pour restaurants
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-6xl font-bold text-white mb-4 sm:mb-6 leading-tight">
            Gérez vos commandes
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-amber-400">
              via WhatsApp
            </span>
          </h1>
          <p className="text-base sm:text-lg md:text-xl text-slate-400 max-w-2xl mx-auto mb-8 sm:mb-10 px-2">
            OrderBot permet à vos clients de commander directement via WhatsApp.
            Vous recevez et gérez tout depuis un tableau de bord simple et efficace.
          </p>
        </div>
      </section>

      {/* Video Section */}
      <section className="py-6 sm:py-8 px-3 sm:px-4">
        <div className="max-w-4xl mx-auto">
          <div className="relative rounded-xl sm:rounded-2xl overflow-hidden bg-black shadow-2xl shadow-orange-500/10 border border-white/10">
            <video
              className="w-full aspect-video object-cover"
              controls
              preload="metadata"
              playsInline
              webkit-playsinline="true"
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onEnded={() => setIsPlaying(false)}
              style={{ backgroundColor: '#000' }}
            >
              <source src="/demo.mp4" type="video/mp4" />
              Votre navigateur ne supporte pas la lecture vidéo.
            </video>
            {!isPlaying && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-sm pointer-events-none transition-opacity duration-300">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center shadow-2xl shadow-orange-500/50 animate-pulse">
                  <Play className="w-7 h-7 sm:w-9 sm:h-9 text-white ml-1" fill="white" />
                </div>
              </div>
            )}
          </div>
          <p className="text-center text-slate-500 mt-3 sm:mt-4 text-xs sm:text-sm">
            Regardez la démonstration complète en 2 minutes
          </p>
        </div>
      </section>

      {/* How it works */}
      <section className="py-10 sm:py-16 px-3 sm:px-4">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-white text-center mb-8 sm:mb-12">
            Comment ça marche ?
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-6">
            {steps.map((step, idx) => (
              <div key={idx} className="relative">
                <div className="bg-white/5 backdrop-blur-sm rounded-xl sm:rounded-2xl p-4 sm:p-6 border border-white/10 h-full">
                  <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center text-white font-bold text-sm sm:text-lg mb-3 sm:mb-4">
                    {step.number}
                  </div>
                  <h3 className="text-sm sm:text-lg font-semibold text-white mb-1 sm:mb-2">{step.title}</h3>
                  <p className="text-slate-400 text-xs sm:text-sm">{step.description}</p>
                </div>
                {idx < steps.length - 1 && (
                  <div className="hidden md:block absolute top-1/2 -right-3 transform -translate-y-1/2">
                    <ArrowRight className="w-6 h-6 text-orange-500/50" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-10 sm:py-16 px-3 sm:px-4 bg-black/20">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-white text-center mb-8 sm:mb-12">
            Fonctionnalités principales
          </h2>
          <div className="grid sm:grid-cols-2 gap-4 sm:gap-6">
            {features.map((feature, idx) => (
              <div
                key={idx}
                className="bg-white/5 backdrop-blur-sm rounded-xl sm:rounded-2xl p-4 sm:p-6 border border-white/10 flex gap-3 sm:gap-4"
              >
                <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl ${feature.bgColor} flex items-center justify-center shrink-0`}>
                  <feature.icon className={`w-5 h-5 sm:w-6 sm:h-6 ${feature.color}`} />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-semibold text-white mb-1">{feature.title}</h3>
                  <p className="text-slate-400 text-xs sm:text-sm">{feature.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="py-10 sm:py-16 px-3 sm:px-4" id="pricing">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-white text-center mb-3 sm:mb-4">
            Nos tarifs
          </h2>
          <p className="text-slate-400 text-center mb-8 sm:mb-12 max-w-xl mx-auto text-sm sm:text-base px-2">
            Choisissez le forfait adapté à vos besoins. Sans engagement, annulez à tout moment.
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {plans.map((plan, idx) => (
              <div
                key={idx}
                className={`relative bg-white/5 backdrop-blur-sm rounded-xl sm:rounded-2xl p-4 sm:p-6 border-2 ${plan.color} ${
                  plan.popular ? 'sm:scale-105 shadow-xl shadow-orange-500/20 order-first sm:order-none' : ''
                }`}
              >
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="px-3 py-1 bg-orange-500 text-white text-xs font-bold rounded-full whitespace-nowrap">
                      Populaire
                    </span>
                  </div>
                )}
                <div className="flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4 mt-1 sm:mt-0">
                  <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl ${plan.popular ? 'bg-orange-500' : 'bg-white/10'} flex items-center justify-center`}>
                    <plan.icon className={`w-4 h-4 sm:w-5 sm:h-5 ${plan.popular ? 'text-white' : 'text-slate-400'}`} />
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-bold text-white">{plan.name}</h3>
                    <p className="text-[10px] sm:text-xs text-slate-400">{plan.description}</p>
                  </div>
                </div>
                <div className="mb-4 sm:mb-6">
                  <span className="text-3xl sm:text-4xl font-bold text-white">{plan.price}€</span>
                  <span className="text-slate-400 text-sm">/mois</span>
                </div>
                <ul className="space-y-2 sm:space-y-3 mb-4 sm:mb-6">
                  {plan.features.map((feature, fidx) => (
                    <li key={fidx} className="flex items-start gap-2 text-xs sm:text-sm">
                      <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-500 mt-0.5 shrink-0" />
                      <span className="text-slate-300">{feature}</span>
                    </li>
                  ))}
                  {plan.notIncluded.map((feature, fidx) => (
                    <li key={fidx} className="flex items-start gap-2 text-xs sm:text-sm opacity-50">
                      <span className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex items-center justify-center text-slate-500 mt-0.5 shrink-0">—</span>
                      <span className="text-slate-500 line-through">{feature}</span>
                    </li>
                  ))}
                </ul>
                <Button
                  onClick={() => handleSelectPlan(plan.code)}
                  className={`w-full text-sm sm:text-base ${
                    plan.popular
                      ? 'bg-orange-500 hover:bg-orange-600 text-white'
                      : 'bg-white/10 hover:bg-white/20 text-white'
                  }`}
                >
                  Choisir ce plan
                </Button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="py-10 sm:py-16 px-3 sm:px-4">
        <div className="max-w-6xl mx-auto">
          <div className="bg-gradient-to-br from-orange-500/10 to-amber-500/10 rounded-2xl sm:rounded-3xl p-5 sm:p-8 md:p-12 border border-orange-500/20">
            <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-white text-center mb-6 sm:mb-8">
              Pourquoi choisir OrderBot ?
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
              {benefits.map((benefit, idx) => (
                <div key={idx} className="text-center">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl bg-orange-500/20 flex items-center justify-center mx-auto mb-2 sm:mb-3">
                    <benefit.icon className="w-5 h-5 sm:w-6 sm:h-6 text-orange-400" />
                  </div>
                  <p className="text-white text-xs sm:text-sm font-medium">{benefit.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-10 sm:py-16 px-3 sm:px-4">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-2xl sm:text-3xl font-bold text-white mb-3 sm:mb-4">
            {isAuthenticated ? 'Retournez à votre dashboard' : 'Prêt à commencer ?'}
          </h2>
          <p className="text-slate-400 mb-6 sm:mb-8 text-sm sm:text-base px-2">
            {isAuthenticated
              ? 'Accédez à votre espace restaurant pour gérer vos commandes et votre menu.'
              : 'Connectez-vous à votre espace restaurant ou contactez-nous pour une démonstration personnalisée.'}
          </p>
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center">
            <Link to={isAuthenticated ? '/app/dashboard' : '/login'}>
              <Button size="lg" className="bg-orange-500 hover:bg-orange-600 text-white w-full sm:w-auto text-sm sm:text-base">
                {isAuthenticated ? (
                  <>
                    <LayoutDashboard className="w-4 h-4 mr-2" />
                    Aller au dashboard
                  </>
                ) : (
                  <>
                    Accéder au dashboard
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </>
                )}
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 py-6 sm:py-8 px-3 sm:px-4">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="w-7 h-7 sm:w-8 sm:h-8 bg-gradient-to-br from-orange-500 to-amber-500 rounded-lg flex items-center justify-center">
              <ChefHat className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />
            </div>
            <span className="font-semibold text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-amber-400 text-sm sm:text-base">OrderBot</span>
          </div>
          <p className="text-slate-500 text-xs sm:text-sm text-center">
            © 2026 OrderBot - Solution de commande WhatsApp pour restaurants
          </p>
        </div>
      </footer>
    </div>
  );
};

export default HomePage;
