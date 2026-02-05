import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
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
  const { t } = useTranslation();
  const [isPlaying, setIsPlaying] = useState(false);
  const navigate = useNavigate();
  const { isAuthenticated } = useAuthStore();

  const handleSelectPlan = (planCode) => {
    navigate('/login', { state: { selectedPlan: planCode, isRegister: true } });
  };

  const features = [
    {
      icon: MessageCircle,
      titleKey: 'home.features.whatsapp.title',
      descKey: 'home.features.whatsapp.desc',
      color: 'text-green-500',
      bgColor: 'bg-green-500/10',
    },
    {
      icon: Bell,
      titleKey: 'home.features.notifications.title',
      descKey: 'home.features.notifications.desc',
      color: 'text-blue-500',
      bgColor: 'bg-blue-500/10',
    },
    {
      icon: ChefHat,
      titleKey: 'home.features.management.title',
      descKey: 'home.features.management.desc',
      color: 'text-orange-500',
      bgColor: 'bg-orange-500/10',
    },
    {
      icon: BarChart3,
      titleKey: 'home.features.stats.title',
      descKey: 'home.features.stats.desc',
      color: 'text-purple-500',
      bgColor: 'bg-purple-500/10',
    },
  ];

  const steps = [
    {
      number: '1',
      titleKey: 'home.steps.step1.title',
      descKey: 'home.steps.step1.desc',
    },
    {
      number: '2',
      titleKey: 'home.steps.step2.title',
      descKey: 'home.steps.step2.desc',
    },
    {
      number: '3',
      titleKey: 'home.steps.step3.title',
      descKey: 'home.steps.step3.desc',
    },
    {
      number: '4',
      titleKey: 'home.steps.step4.title',
      descKey: 'home.steps.step4.desc',
    },
  ];

  const benefits = [
    { icon: Zap, textKey: 'home.benefits.setup' },
    { icon: Clock, textKey: 'home.benefits.timeSaving' },
    { icon: Users, textKey: 'home.benefits.customerExp' },
    { icon: Smartphone, textKey: 'home.benefits.accessible' },
  ];

  const plans = [
    {
      nameKey: 'home.plans.basic.name',
      code: 'BASIC',
      price: '39',
      descKey: 'home.plans.basic.desc',
      icon: Star,
      color: 'border-slate-500',
      featuresKeys: [
        'home.plans.basic.features.0',
        'home.plans.basic.features.1',
        'home.plans.basic.features.2',
        'home.plans.basic.features.3',
        'home.plans.basic.features.4',
      ],
      notIncludedKeys: [
        'home.plans.basic.notIncluded.0',
        'home.plans.basic.notIncluded.1',
        'home.plans.basic.notIncluded.2',
      ],
    },
    {
      nameKey: 'home.plans.pro.name',
      code: 'PRO',
      price: '89',
      descKey: 'home.plans.pro.desc',
      icon: Zap,
      color: 'border-orange-500',
      popular: true,
      featuresKeys: [
        'home.plans.pro.features.0',
        'home.plans.pro.features.1',
        'home.plans.pro.features.2',
        'home.plans.pro.features.3',
        'home.plans.pro.features.4',
        'home.plans.pro.features.5',
      ],
      notIncludedKeys: [
        'home.plans.pro.notIncluded.0',
        'home.plans.pro.notIncluded.1',
      ],
    },
    {
      nameKey: 'home.plans.ultra.name',
      code: 'ULTRA',
      price: '179',
      descKey: 'home.plans.ultra.desc',
      icon: Sparkles,
      color: 'border-purple-500',
      featuresKeys: [
        'home.plans.ultra.features.0',
        'home.plans.ultra.features.1',
        'home.plans.ultra.features.2',
        'home.plans.ultra.features.3',
        'home.plans.ultra.features.4',
        'home.plans.ultra.features.5',
        'home.plans.ultra.features.6',
      ],
      notIncludedKeys: [],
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
              <p className="text-[9px] sm:text-[10px] text-slate-400 -mt-0.5 hidden xs:block">{t('home.header.subtitle')}</p>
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
                  <span className="hidden sm:inline">{t('home.header.backToDashboard')}</span>
                  <span className="sm:hidden">{t('common.dashboard')}</span>
                </Button>
              </Link>
            ) : (
              <Link to="/login">
                <Button className="bg-orange-500 hover:bg-orange-600 text-white text-sm sm:text-base px-3 sm:px-4 py-2">
                  <span className="hidden sm:inline">{t('home.header.login')}</span>
                  <span className="sm:hidden">{t('home.header.loginShort')}</span>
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
            {t('home.hero.badge')}
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-6xl font-bold text-white mb-4 sm:mb-6 leading-tight">
            {t('home.hero.title1')}
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-amber-400">
              {t('home.hero.title2')}
            </span>
          </h1>
          <p className="text-base sm:text-lg md:text-xl text-slate-400 max-w-2xl mx-auto mb-8 sm:mb-10 px-2">
            {t('home.hero.subtitle')}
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
              {t('home.video.noSupport')}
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
            {t('home.video.caption')}
          </p>
        </div>
      </section>

      {/* How it works */}
      <section className="py-10 sm:py-16 px-3 sm:px-4">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-white text-center mb-8 sm:mb-12">
            {t('home.howItWorks.title')}
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-6">
            {steps.map((step, idx) => (
              <div key={idx} className="relative">
                <div className="bg-white/5 backdrop-blur-sm rounded-xl sm:rounded-2xl p-4 sm:p-6 border border-white/10 h-full">
                  <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center text-white font-bold text-sm sm:text-lg mb-3 sm:mb-4">
                    {step.number}
                  </div>
                  <h3 className="text-sm sm:text-lg font-semibold text-white mb-1 sm:mb-2">{t(step.titleKey)}</h3>
                  <p className="text-slate-400 text-xs sm:text-sm">{t(step.descKey)}</p>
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
            {t('home.features.title')}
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
                  <h3 className="text-base sm:text-lg font-semibold text-white mb-1">{t(feature.titleKey)}</h3>
                  <p className="text-slate-400 text-xs sm:text-sm">{t(feature.descKey)}</p>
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
            {t('home.pricing.title')}
          </h2>
          <p className="text-slate-400 text-center mb-8 sm:mb-12 max-w-xl mx-auto text-sm sm:text-base px-2">
            {t('home.pricing.subtitle')}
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
                      {t('home.pricing.popular')}
                    </span>
                  </div>
                )}
                <div className="flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4 mt-1 sm:mt-0">
                  <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl ${plan.popular ? 'bg-orange-500' : 'bg-white/10'} flex items-center justify-center`}>
                    <plan.icon className={`w-4 h-4 sm:w-5 sm:h-5 ${plan.popular ? 'text-white' : 'text-slate-400'}`} />
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-bold text-white">{t(plan.nameKey)}</h3>
                    <p className="text-[10px] sm:text-xs text-slate-400">{t(plan.descKey)}</p>
                  </div>
                </div>
                <div className="mb-4 sm:mb-6">
                  <span className="text-3xl sm:text-4xl font-bold text-white">{plan.price}€</span>
                  <span className="text-slate-400 text-sm">{t('home.pricing.perMonth')}</span>
                </div>
                <ul className="space-y-2 sm:space-y-3 mb-4 sm:mb-6">
                  {plan.featuresKeys.map((featureKey, fidx) => (
                    <li key={fidx} className="flex items-start gap-2 text-xs sm:text-sm">
                      <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-500 mt-0.5 shrink-0" />
                      <span className="text-slate-300">{t(featureKey)}</span>
                    </li>
                  ))}
                  {plan.notIncludedKeys.map((featureKey, fidx) => (
                    <li key={fidx} className="flex items-start gap-2 text-xs sm:text-sm opacity-50">
                      <span className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex items-center justify-center text-slate-500 mt-0.5 shrink-0">—</span>
                      <span className="text-slate-500 line-through">{t(featureKey)}</span>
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
                  {t('home.pricing.choosePlan')}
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
              {t('home.whyChoose.title')}
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
              {benefits.map((benefit, idx) => (
                <div key={idx} className="text-center">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl bg-orange-500/20 flex items-center justify-center mx-auto mb-2 sm:mb-3">
                    <benefit.icon className="w-5 h-5 sm:w-6 sm:h-6 text-orange-400" />
                  </div>
                  <p className="text-white text-xs sm:text-sm font-medium">{t(benefit.textKey)}</p>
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
            {isAuthenticated ? t('home.cta.titleAuth') : t('home.cta.title')}
          </h2>
          <p className="text-slate-400 mb-6 sm:mb-8 text-sm sm:text-base px-2">
            {isAuthenticated
              ? t('home.cta.subtitleAuth')
              : t('home.cta.subtitle')}
          </p>
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center">
            <Link to={isAuthenticated ? '/app/dashboard' : '/login'}>
              <Button size="lg" className="bg-orange-500 hover:bg-orange-600 text-white w-full sm:w-auto text-sm sm:text-base">
                {isAuthenticated ? (
                  <>
                    <LayoutDashboard className="w-4 h-4 mr-2" />
                    {t('home.cta.btnAuth')}
                  </>
                ) : (
                  <>
                    {t('home.cta.btn')}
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
            {t('home.footer.copyright')}
          </p>
        </div>
      </footer>
    </div>
  );
};

export default HomePage;
