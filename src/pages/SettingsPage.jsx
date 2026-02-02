import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Save,
  Store,
  Truck,
  Bell,
  Volume2,
  VolumeX,
  Clock,
  MapPin,
  Phone,
  Mail,
  CreditCard,
  CheckCircle2,
  UtensilsCrossed,
  Crown,
  Star,
  Zap,
  ExternalLink,
  Check,
  Globe,
  ShieldCheck,
  AlertTriangle,
  BadgeCheck,
  Loader2,
  Trash2,
  MessageCircle,
  Hash,
  User,
  ShoppingBag,
  Image,
  RefreshCw,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Switch } from '../components/ui/switch';
import LoadingSpinner from '../components/common/LoadingSpinner';
import useSettingsStore from '../stores/settingsStore';
import useNotificationStore from '../stores/notificationStore';
import useSubscriptionStore from '../stores/subscriptionStore';
import useAuthStore from '../stores/authStore';
import * as settingsApi from '../api/settings';
import * as stripeApi from '../api/stripe';
import * as userApi from '../api/user';
import * as catalogApi from '../api/catalog';
import * as antiSpamApi from '../api/antiSpam';
import { languages, changeLanguage } from '../i18n';
import { cn } from '../utils/cn';

const SettingSection = ({ icon: Icon, title, description, children, className }) => (
  <Card className={cn('overflow-hidden', className)}>
    <CardHeader className="pb-3 sm:pb-4 px-4 sm:px-6">
      <div className="flex items-start gap-3 sm:gap-4">
        <div className="p-2 sm:p-2.5 rounded-lg sm:rounded-xl bg-primary/10">
          <Icon className="w-4 h-4 sm:w-5 sm:h-5 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <CardTitle className="text-base sm:text-lg">{title}</CardTitle>
          {description && (
            <CardDescription className="mt-0.5 sm:mt-1 text-xs sm:text-sm">{description}</CardDescription>
          )}
        </div>
      </div>
    </CardHeader>
    <CardContent className="pt-0 px-4 sm:px-6">{children}</CardContent>
  </Card>
);

const PLANS = [
  {
    code: 'BASIC',
    name: 'Basique',
    price: 39,
    icon: Star,
    color: 'border-slate-400 bg-slate-500/10',
    description: 'Commandes manuelles',
  },
  {
    code: 'PRO',
    name: 'Pro',
    price: 89,
    icon: Zap,
    color: 'border-orange-500 bg-orange-500/10',
    popular: true,
    description: 'WhatsApp inclus',
  },
  {
    code: 'ULTRA',
    name: 'Ultra',
    price: 179,
    icon: Crown,
    color: 'border-purple-500 bg-purple-500/10',
    description: 'Support dédié',
  },
];

// Catégories de paramètres
const SETTINGS_CATEGORIES = [
  { id: 'restaurant', label: 'Restaurant', icon: Store, description: 'Informations et livraison' },
  { id: 'hours', label: 'Horaires', icon: Clock, description: 'Horaires d\'ouverture' },
  { id: 'orders', label: 'Commandes', icon: ShoppingBag, description: 'WhatsApp et intégrations' },
  { id: 'notifications', label: 'Notifications', icon: Bell, description: 'Alertes et sons' },
  { id: 'security', label: 'Sécurité', icon: ShieldCheck, description: 'Anti-spam et blocages' },
  { id: 'account', label: 'Compte', icon: User, description: 'Sécurité et abonnement' },
];

// Default opening hours
const DEFAULT_OPENING_HOURS = {
  monday: { open: '11:00', close: '22:00', isOpen: true },
  tuesday: { open: '11:00', close: '22:00', isOpen: true },
  wednesday: { open: '11:00', close: '22:00', isOpen: true },
  thursday: { open: '11:00', close: '22:00', isOpen: true },
  friday: { open: '11:00', close: '23:00', isOpen: true },
  saturday: { open: '11:00', close: '23:00', isOpen: true },
  sunday: { open: '11:00', close: '22:00', isOpen: true },
};

const DAY_NAMES = {
  monday: 'Lundi',
  tuesday: 'Mardi',
  wednesday: 'Mercredi',
  thursday: 'Jeudi',
  friday: 'Vendredi',
  saturday: 'Samedi',
  sunday: 'Dimanche',
};

const SettingsPage = () => {
  const { t, i18n } = useTranslation();
  const { settings, isLoading, isSaving, setSettings, setLoading, setSaving } = useSettingsStore();
  const { soundEnabled, setSoundEnabled, testNotification, requestPermission, permissionGranted } = useNotificationStore();
  const { getPlanCode, getPlanName, isPlanAtLeast } = useSubscriptionStore();
  const { user, setUser, logout } = useAuthStore();
  const [searchParams] = useSearchParams();
  const [upgradeLoading, setUpgradeLoading] = useState(null);
  const [portalLoading, setPortalLoading] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState(searchParams.get('payment'));
  const [activeCategory, setActiveCategory] = useState('restaurant');

  // Language state
  const currentLangCode = i18n.language?.split('-')[0] || 'fr';
  const [selectedLanguage, setSelectedLanguage] = useState(currentLangCode);
  const [languageLoading, setLanguageLoading] = useState(false);

  // Email verification state
  const [emailVerificationStep, setEmailVerificationStep] = useState('idle'); // idle, sending, code_sent, verifying
  const [verificationCode, setVerificationCode] = useState('');
  const [verificationError, setVerificationError] = useState('');

  // Delete account state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteConfirmation, setDeleteConfirmation] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  // Blocked phones state (anti-spam)
  const [blockedPhones, setBlockedPhones] = useState([]);
  const [blockedPhonesLoading, setBlockedPhonesLoading] = useState(false);
  const [unblockingPhone, setUnblockingPhone] = useState(null);

  // Email verification visibility (auto-collapse after 3 minutes)
  const [emailSectionExpanded, setEmailSectionExpanded] = useState(() => {
    const dismissedAt = sessionStorage.getItem('email_verification_dismissed');
    if (dismissedAt) {
      const elapsed = Date.now() - parseInt(dismissedAt, 10);
      // Keep collapsed for 30 minutes after dismissal
      return elapsed > 30 * 60 * 1000;
    }
    return true;
  });

  const currentPlanCode = getPlanCode();

  const [formData, setFormData] = useState({
    restaurant: {
      name: '',
      phone: '',
      whatsappNumber: '',
      address: '',
      email: '',
      logoUrl: '',
    },
    whatsapp: {
      phoneNumberId: '',
      businessAccountId: '',
    },
    deliveryEnabled: true,
    deliveryRadius: 5,
    deliveryFee: 2.5,
    minimumOrder: 10,
    estimatedDeliveryTime: 30,
    pickupEnabled: true,
    estimatedPickupTime: 15,
    dineInEnabled: false,
    // WhatsApp Native Catalog
    catalogEnabled: false,
    whatsappCatalogId: '',
    // Opening hours
    openingHours: DEFAULT_OPENING_HOURS,
  });
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    fetchSettings();
    // Clear payment status after showing
    if (paymentStatus) {
      setTimeout(() => setPaymentStatus(null), 5000);
    }
  }, []);

  // Load blocked phones when security tab is opened
  useEffect(() => {
    if (activeCategory === 'security') {
      fetchBlockedPhones();
    }
  }, [activeCategory]);

  // Auto-collapse email verification after 3 minutes if not verified
  useEffect(() => {
    if (user && !user.emailVerified && emailSectionExpanded) {
      const timer = setTimeout(() => {
        setEmailSectionExpanded(false);
        sessionStorage.setItem('email_verification_dismissed', Date.now().toString());
      }, 3 * 60 * 1000); // 3 minutes
      return () => clearTimeout(timer);
    }
  }, [user, emailSectionExpanded]);

  const handleDismissEmailSection = () => {
    setEmailSectionExpanded(false);
    sessionStorage.setItem('email_verification_dismissed', Date.now().toString());
  };

  const handleExpandEmailSection = () => {
    setEmailSectionExpanded(true);
    sessionStorage.removeItem('email_verification_dismissed');
  };

  const handleUpgrade = async (planCode) => {
    if (planCode === currentPlanCode) return;

    setUpgradeLoading(planCode);
    try {
      const result = await stripeApi.changePlan(planCode);
      if (result.url) {
        // Redirect to Stripe Checkout
        window.location.href = result.url;
      } else {
        // Plan changed successfully
        window.location.reload();
      }
    } catch (error) {
      console.error('Failed to change plan:', error);
      alert('Erreur lors du changement de plan');
    } finally {
      setUpgradeLoading(null);
    }
  };

  const handleManageSubscription = async () => {
    setPortalLoading(true);
    try {
      const result = await stripeApi.createPortalSession();
      window.location.href = result.url;
    } catch (error) {
      console.error('Failed to open portal:', error);
      alert('Erreur lors de l\'ouverture du portail de gestion');
    } finally {
      setPortalLoading(false);
    }
  };

  useEffect(() => {
    if (settings) {
      setFormData({
        restaurant: {
          name: settings.restaurant?.name || '',
          phone: settings.restaurant?.phone || '',
          whatsappNumber: settings.restaurant?.whatsappNumber || '',
          address: settings.restaurant?.address || '',
          email: settings.restaurant?.email || '',
          logoUrl: settings.restaurant?.logoUrl || '',
        },
        whatsapp: {
          phoneNumberId: settings.whatsapp?.phoneNumberId || '',
          businessAccountId: settings.whatsapp?.businessAccountId || '',
        },
        deliveryEnabled: settings.settings?.deliveryEnabled ?? true,
        deliveryRadius: parseFloat(settings.settings?.deliveryRadius) || 5,
        deliveryFee: parseFloat(settings.settings?.deliveryFee) || 2.5,
        minimumOrder: parseFloat(settings.settings?.minimumOrder) || 10,
        estimatedDeliveryTime: settings.settings?.estimatedDeliveryTime || 30,
        pickupEnabled: settings.settings?.pickupEnabled ?? true,
        estimatedPickupTime: settings.settings?.estimatedPickupTime || 15,
        dineInEnabled: settings.settings?.dineInEnabled ?? false,
        // WhatsApp Native Catalog
        catalogEnabled: settings.settings?.catalogEnabled ?? false,
        whatsappCatalogId: settings.settings?.whatsappCatalogId || '',
        // Opening hours - convert French keys to English if needed
        openingHours: (() => {
          let raw = settings.settings?.openingHours;
          if (!raw) return DEFAULT_OPENING_HOURS;
          if (typeof raw === 'string') {
            try { raw = JSON.parse(raw); } catch { return DEFAULT_OPENING_HOURS; }
          }
          // Convert French keys to English if DB has old format
          const frToEn = {
            lundi: 'monday', mardi: 'tuesday', mercredi: 'wednesday',
            jeudi: 'thursday', vendredi: 'friday', samedi: 'saturday', dimanche: 'sunday',
          };
          const converted = {};
          let needsConversion = false;
          for (const [key, value] of Object.entries(raw)) {
            if (frToEn[key]) {
              converted[frToEn[key]] = { ...value, isOpen: value.isOpen !== undefined ? value.isOpen : !value.closed };
              needsConversion = true;
            } else {
              converted[key] = { ...value, isOpen: value.isOpen !== undefined ? value.isOpen : !value.closed };
            }
          }
          // Merge with defaults to ensure all days exist
          return { ...DEFAULT_OPENING_HOURS, ...converted };
        })(),
      });
    }
  }, [settings]);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const data = await settingsApi.getSettings();
      setSettings(data);
    } catch (error) {
      console.error('Failed to fetch settings:', error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch blocked phones
  const fetchBlockedPhones = async () => {
    setBlockedPhonesLoading(true);
    try {
      const data = await antiSpamApi.getBlockedPhones();
      setBlockedPhones(data.blockedPhones || []);
    } catch (error) {
      console.error('Failed to fetch blocked phones:', error);
    } finally {
      setBlockedPhonesLoading(false);
    }
  };

  // Unblock a phone
  const handleUnblockPhone = async (phone) => {
    setUnblockingPhone(phone);
    try {
      await antiSpamApi.unblockPhone(phone);
      // Refresh the list
      await fetchBlockedPhones();
      alert(`✅ Numéro ${phone} débloqué avec succès`);
    } catch (error) {
      console.error('Failed to unblock phone:', error);
      alert(`❌ Erreur lors du déblocage de ${phone}`);
    } finally {
      setUnblockingPhone(null);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    const [section, field] = name.includes('.') ? name.split('.') : [null, name];

    if (section === 'restaurant') {
      setFormData({
        ...formData,
        restaurant: {
          ...formData.restaurant,
          [field]: value,
        },
      });
    } else if (section === 'whatsapp') {
      setFormData({
        ...formData,
        whatsapp: {
          ...(formData.whatsapp || {}),
          [field]: value,
        },
      });
    } else {
      setFormData({
        ...formData,
        [name]: type === 'checkbox' ? checked : type === 'number' ? parseFloat(value) : value,
      });
    }
  };

  const handleToggle = (name) => {
    setFormData({
      ...formData,
      [name]: !formData[name],
    });
  };

  // Handle opening hours changes
  const handleHoursChange = (day, field, value) => {
    setFormData((prev) => ({
      ...prev,
      openingHours: {
        ...prev.openingHours,
        [day]: {
          ...prev.openingHours[day],
          [field]: value,
        },
      },
    }));
  };

  const handleDayToggle = (day) => {
    setFormData((prev) => ({
      ...prev,
      openingHours: {
        ...prev.openingHours,
        [day]: {
          ...prev.openingHours[day],
          isOpen: !prev.openingHours[day]?.isOpen,
        },
      },
    }));
  };

  // Language change handler
  const handleLanguageChange = async (langCode) => {
    setSelectedLanguage(langCode);
    setLanguageLoading(true);
    try {
      changeLanguage(langCode);
      // Save to DB
      await userApi.updateLanguage(langCode);
    } catch (error) {
      console.log('Language saved locally only');
    } finally {
      setLanguageLoading(false);
    }
  };

  // Email verification handlers
  const handleSendVerificationEmail = async () => {
    setEmailVerificationStep('sending');
    setVerificationError('');
    try {
      await userApi.sendVerificationEmail();
      setEmailVerificationStep('code_sent');
    } catch (error) {
      setVerificationError('Erreur lors de l\'envoi du code. Réessayez.');
      setEmailVerificationStep('idle');
    }
  };

  const handleVerifyEmail = async () => {
    if (verificationCode.length !== 6) {
      setVerificationError('Le code doit contenir 6 chiffres');
      return;
    }
    setEmailVerificationStep('verifying');
    setVerificationError('');
    try {
      await userApi.verifyEmail(verificationCode);
      // Update user state
      setUser({ ...user, emailVerified: true });
      setEmailVerificationStep('idle');
      setVerificationCode('');
    } catch (error) {
      setVerificationError(error.response?.data?.error || 'Code invalide ou expiré');
      setEmailVerificationStep('code_sent');
    }
  };

  // Delete account handler
  const handleDeleteAccount = async () => {
    if (deleteConfirmation !== 'SUPPRIMER MON COMPTE') {
      setDeleteError('Tapez exactement "SUPPRIMER MON COMPTE" pour confirmer');
      return;
    }
    if (!deletePassword) {
      setDeleteError('Mot de passe requis');
      return;
    }

    setDeleteLoading(true);
    setDeleteError('');
    try {
      await userApi.deleteAccount(deletePassword, deleteConfirmation);
      // Déconnecter l'utilisateur
      logout();
      window.location.href = '/';
    } catch (error) {
      setDeleteError(error.response?.data?.error || 'Erreur lors de la suppression du compte');
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaveSuccess(false);
    try {
      const dataToSend = {
        restaurant: formData.restaurant,
        settings: {
          deliveryEnabled: formData.deliveryEnabled,
          deliveryRadius: formData.deliveryRadius,
          deliveryFee: formData.deliveryFee,
          minimumOrder: formData.minimumOrder,
          estimatedDeliveryTime: formData.estimatedDeliveryTime,
          pickupEnabled: formData.pickupEnabled,
          estimatedPickupTime: formData.estimatedPickupTime,
          dineInEnabled: formData.dineInEnabled,
          // WhatsApp Native Catalog
          catalogEnabled: formData.catalogEnabled,
          whatsappCatalogId: formData.whatsappCatalogId,
          // Opening hours (stringify for database)
          openingHours: JSON.stringify(formData.openingHours),
        },
      };

      // Ajouter les données WhatsApp seulement si PRO ou ULTRA
      if (isPlanAtLeast('PRO')) {
        dataToSend.whatsapp = formData.whatsapp;
      }

      const updated = await settingsApi.updateSettings(dataToSend);
      setSettings(updated);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (error) {
      console.error('Failed to save settings:', error);
      alert('Erreur lors de la sauvegarde');
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  // Fonction pour rendre le contenu selon la catégorie active
  const renderCategoryContent = () => {
    switch (activeCategory) {
      case 'restaurant':
        return (
          <>
            {/* Restaurant info */}
            <SettingSection
              icon={Store}
              title="Informations du restaurant"
              description="Les informations de base de votre établissement"
            >
              <div className="space-y-4">
                {/* Logo upload */}
                <div>
                  <label className="flex items-center gap-2 text-sm font-medium mb-2">
                    <Image className="w-4 h-4 text-muted-foreground" />
                    Logo du restaurant
                  </label>
                  <div className="flex items-center gap-4">
                    <div className="relative w-20 h-20 rounded-xl overflow-hidden bg-muted flex items-center justify-center border-2 border-dashed border-muted-foreground/30">
                      {formData.restaurant.logoUrl ? (
                        <img
                          src={formData.restaurant.logoUrl}
                          alt="Logo"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Store className="w-8 h-8 text-muted-foreground" />
                      )}
                    </div>
                    <div className="flex-1">
                      <input
                        type="file"
                        id="logo-upload"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            if (file.size > 2 * 1024 * 1024) {
                              alert('L\'image ne doit pas dépasser 2MB');
                              return;
                            }
                            const reader = new FileReader();
                            reader.onload = (event) => {
                              // Use functional update to avoid stale closure
                              setFormData(prev => ({
                                ...prev,
                                restaurant: {
                                  ...prev.restaurant,
                                  logoUrl: event.target.result,
                                },
                              }));
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => document.getElementById('logo-upload').click()}
                      >
                        <Image className="w-4 h-4 mr-2" />
                        Changer le logo
                      </Button>
                      {formData.restaurant.logoUrl && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="ml-2 text-red-500 hover:text-red-600"
                          onClick={() => setFormData(prev => ({
                            ...prev,
                            restaurant: {
                              ...prev.restaurant,
                              logoUrl: '',
                            },
                          }))}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                      <p className="text-xs text-muted-foreground mt-1">
                        JPG, PNG ou GIF. Max 2MB.
                      </p>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Nom du restaurant</label>
                  <Input
                    name="restaurant.name"
                    value={formData.restaurant.name}
                    onChange={handleChange}
                    className="h-11"
                    placeholder="Chez Mario"
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="flex items-center gap-2 text-sm font-medium mb-2">
                      <Phone className="w-4 h-4 text-muted-foreground" />
                      Téléphone
                    </label>
                    <Input
                      name="restaurant.phone"
                      value={formData.restaurant.phone}
                      onChange={handleChange}
                      className="h-11"
                      placeholder="+33 1 23 45 67 89"
                    />
                  </div>
                  <div>
                    <label className="flex items-center gap-2 text-sm font-medium mb-2">
                      <Phone className="w-4 h-4 text-green-500" />
                      Numéro WhatsApp
                    </label>
                    <Input
                      name="restaurant.whatsappNumber"
                      value={formData.restaurant.whatsappNumber}
                      onChange={handleChange}
                      className="h-11"
                      placeholder="+33 6 12 34 56 78"
                    />
                  </div>
                </div>
                <div>
                  <label className="flex items-center gap-2 text-sm font-medium mb-2">
                    <MapPin className="w-4 h-4 text-muted-foreground" />
                    Adresse
                  </label>
                  <Input
                    name="restaurant.address"
                    value={formData.restaurant.address}
                    onChange={handleChange}
                    className="h-11"
                    placeholder="15 rue de la Paix, 75001 Paris"
                  />
                </div>
                <div>
                  <label className="flex items-center gap-2 text-sm font-medium mb-2">
                    <Mail className="w-4 h-4 text-muted-foreground" />
                    Email
                  </label>
                  <Input
                    name="restaurant.email"
                    type="email"
                    value={formData.restaurant.email}
                    onChange={handleChange}
                    className="h-11"
                    placeholder="contact@restaurant.fr"
                  />
                </div>
              </div>
            </SettingSection>

            {/* Delivery settings */}
            <SettingSection
              icon={Truck}
              title="Livraison"
              description="Configurez vos options de livraison et retrait"
            >
              <div className="space-y-6">
                {/* Delivery toggle */}
                <div className="flex items-center justify-between p-4 rounded-xl bg-muted/50">
                  <div className="flex items-center gap-3">
                    <Truck className="w-5 h-5 text-primary" />
                    <div>
                      <p className="font-medium">Livraison à domicile</p>
                      <p className="text-sm text-muted-foreground">Activez la livraison pour vos clients</p>
                    </div>
                  </div>
                  <Switch
                    checked={formData.deliveryEnabled}
                    onCheckedChange={() => handleToggle('deliveryEnabled')}
                  />
                </div>

                {formData.deliveryEnabled && (
                  <div className="grid gap-4 sm:grid-cols-2 pl-4 border-l-2 border-primary/20">
                    <div>
                      <label className="flex items-center gap-2 text-sm font-medium mb-2">
                        <MapPin className="w-4 h-4 text-muted-foreground" />
                        Rayon de livraison (km)
                      </label>
                      <Input
                        name="deliveryRadius"
                        type="number"
                        step="0.5"
                        min="0"
                        value={formData.deliveryRadius}
                        onChange={handleChange}
                        className="h-11"
                      />
                    </div>
                    <div>
                      <label className="flex items-center gap-2 text-sm font-medium mb-2">
                        <CreditCard className="w-4 h-4 text-muted-foreground" />
                        Frais de livraison
                      </label>
                      <Input
                        name="deliveryFee"
                        type="number"
                        step="0.5"
                        min="0"
                        value={formData.deliveryFee}
                        onChange={handleChange}
                        className="h-11"
                      />
                    </div>
                    <div>
                      <label className="flex items-center gap-2 text-sm font-medium mb-2">
                        <CreditCard className="w-4 h-4 text-muted-foreground" />
                        Commande minimum
                      </label>
                      <Input
                        name="minimumOrder"
                        type="number"
                        step="1"
                        min="0"
                        value={formData.minimumOrder}
                        onChange={handleChange}
                        className="h-11"
                      />
                    </div>
                    <div>
                      <label className="flex items-center gap-2 text-sm font-medium mb-2">
                        <Clock className="w-4 h-4 text-muted-foreground" />
                        Temps estimé (min)
                      </label>
                      <Input
                        name="estimatedDeliveryTime"
                        type="number"
                        min="0"
                        value={formData.estimatedDeliveryTime}
                        onChange={handleChange}
                        className="h-11"
                      />
                    </div>
                  </div>
                )}

                {/* Pickup toggle */}
                <div className="flex items-center justify-between p-4 rounded-xl bg-muted/50">
                  <div className="flex items-center gap-3">
                    <Store className="w-5 h-5 text-purple-500" />
                    <div>
                      <p className="font-medium">Click & Collect</p>
                      <p className="text-sm text-muted-foreground">Permettez le retrait sur place</p>
                    </div>
                  </div>
                  <Switch
                    checked={formData.pickupEnabled}
                    onCheckedChange={() => handleToggle('pickupEnabled')}
                  />
                </div>

                {formData.pickupEnabled && (
                  <div className="sm:w-1/2 pl-4 border-l-2 border-purple-500/20">
                    <label className="flex items-center gap-2 text-sm font-medium mb-2">
                      <Clock className="w-4 h-4 text-muted-foreground" />
                      Temps de préparation (min)
                    </label>
                    <Input
                      name="estimatedPickupTime"
                      type="number"
                      min="0"
                      value={formData.estimatedPickupTime}
                      onChange={handleChange}
                      className="h-11"
                    />
                  </div>
                )}

                {/* Dine-in toggle */}
                <div className="flex items-center justify-between p-4 rounded-xl bg-muted/50">
                  <div className="flex items-center gap-3">
                    <UtensilsCrossed className="w-5 h-5 text-amber-500" />
                    <div>
                      <p className="font-medium">Sur place</p>
                      <p className="text-sm text-muted-foreground">Permettez aux clients de manger sur place</p>
                    </div>
                  </div>
                  <Switch
                    checked={formData.dineInEnabled}
                    onCheckedChange={() => handleToggle('dineInEnabled')}
                  />
                </div>
              </div>
            </SettingSection>
          </>
        );

      case 'hours':
        return (
          <SettingSection
            icon={Clock}
            title="Horaires d'ouverture"
            description="Définissez vos horaires d'ouverture pour chaque jour de la semaine"
          >
            <div className="space-y-3">
              {Object.entries(DAY_NAMES).map(([dayKey, dayName]) => {
                const dayData = formData.openingHours?.[dayKey] || { open: '11:00', close: '22:00', isOpen: true };
                return (
                  <div
                    key={dayKey}
                    className={cn(
                      'flex flex-col sm:flex-row sm:items-center gap-3 p-4 rounded-xl transition-all',
                      dayData.isOpen ? 'bg-emerald-500/10' : 'bg-muted/50'
                    )}
                  >
                    {/* Day name and toggle */}
                    <div className="flex items-center justify-between sm:w-40">
                      <span className="font-medium">{dayName}</span>
                      <Switch
                        checked={dayData.isOpen}
                        onCheckedChange={() => handleDayToggle(dayKey)}
                      />
                    </div>

                    {/* Time inputs */}
                    {dayData.isOpen ? (
                      <div className="flex items-center gap-2 flex-1">
                        <div className="flex-1">
                          <label className="text-xs text-muted-foreground mb-1 block">Ouverture</label>
                          <Input
                            type="time"
                            value={dayData.open || '11:00'}
                            onChange={(e) => handleHoursChange(dayKey, 'open', e.target.value)}
                            className="h-10"
                          />
                        </div>
                        <span className="text-muted-foreground mt-5">-</span>
                        <div className="flex-1">
                          <label className="text-xs text-muted-foreground mb-1 block">Fermeture</label>
                          <Input
                            type="time"
                            value={dayData.close || '22:00'}
                            onChange={(e) => handleHoursChange(dayKey, 'close', e.target.value)}
                            className="h-10"
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="flex-1 text-center sm:text-left">
                        <span className="text-sm text-muted-foreground italic">Fermé</span>
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Info box */}
              <div className="mt-4 p-4 rounded-xl bg-blue-500/10 border border-blue-500/20">
                <div className="flex items-start gap-3">
                  <Clock className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-blue-600 dark:text-blue-400">
                      Affichés aux clients
                    </p>
                    <p className="text-xs text-blue-600/80 dark:text-blue-400/80 mt-1">
                      Ces horaires sont affichés aux clients via le chatbot WhatsApp quand ils cliquent sur "Horaires".
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </SettingSection>
        );

      case 'orders':
        return (
          <>
            {/* WhatsApp Business API Configuration - PRO/ULTRA only */}
            {isPlanAtLeast('PRO') ? (
              <>
                <SettingSection
                  icon={MessageCircle}
                  title="WhatsApp Business API"
                  description="Configuration de votre numéro WhatsApp pour recevoir les commandes automatiquement"
                >
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20">
                      <div className="flex items-start gap-3">
                        <ShieldCheck className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                        <div>
                          <p className="text-sm font-medium text-amber-600 dark:text-amber-400">
                            Configuration gérée par l'administrateur
                          </p>
                          <p className="text-xs text-amber-600/80 dark:text-amber-400/80 mt-1">
                            Les identifiants WhatsApp Business API sont configurés par notre équipe pour garantir la sécurité de votre intégration. Contactez le support pour toute modification.
                          </p>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="flex items-center gap-2 text-sm font-medium mb-2 text-muted-foreground">
                        <Hash className="w-4 h-4" />
                        Phone Number ID
                      </label>
                      <Input
                        value={formData.whatsapp?.phoneNumberId || ''}
                        className="h-11 font-mono bg-muted/50 cursor-not-allowed"
                        placeholder="Non configuré"
                        disabled
                        readOnly
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        ID du numéro de téléphone WhatsApp
                      </p>
                    </div>

                    <div>
                      <label className="flex items-center gap-2 text-sm font-medium mb-2 text-muted-foreground">
                        <Hash className="w-4 h-4" />
                        Business Account ID
                      </label>
                      <Input
                        value={formData.whatsapp?.businessAccountId || ''}
                        className="h-11 font-mono bg-muted/50 cursor-not-allowed"
                        placeholder="Non configuré"
                        disabled
                        readOnly
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        ID du compte WhatsApp Business
                      </p>
                    </div>

                    {/* Status indicator */}
                    <div className={cn(
                      'flex items-center gap-3 p-3 rounded-xl',
                      formData.whatsapp?.phoneNumberId && formData.whatsapp?.businessAccountId
                        ? 'bg-emerald-500/10'
                        : 'bg-muted/50'
                    )}>
                      <div className={cn(
                        'w-3 h-3 rounded-full',
                        formData.whatsapp?.phoneNumberId && formData.whatsapp?.businessAccountId
                          ? 'bg-emerald-500 animate-pulse'
                          : 'bg-muted-foreground'
                      )} />
                      <span className={cn(
                        'text-sm font-medium',
                        formData.whatsapp?.phoneNumberId && formData.whatsapp?.businessAccountId
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-muted-foreground'
                      )}>
                        {formData.whatsapp?.phoneNumberId && formData.whatsapp?.businessAccountId
                          ? 'WhatsApp Business API configuré et actif'
                          : 'En attente de configuration par l\'administrateur'}
                      </span>
                    </div>
                  </div>
                </SettingSection>

                {/* WhatsApp Native Catalog - Like Uber Eats */}
                <SettingSection
                  icon={ShoppingBag}
                  title="Catalogue WhatsApp Natif"
                  description="Affichez vos produits comme Uber Eats avec images, prix et boutons '+'"
                >
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-gradient-to-br from-green-500/10 to-emerald-500/10 border border-green-500/20">
                      <div className="flex items-start gap-3">
                        <ShoppingBag className="w-5 h-5 text-green-500 shrink-0 mt-0.5" />
                        <div>
                          <p className="text-sm font-medium text-green-600 dark:text-green-400">
                            Expérience Shopping Native
                          </p>
                          <p className="text-xs text-green-600/80 dark:text-green-400/80 mt-1">
                            Activez le catalogue natif pour afficher vos produits avec images, descriptions et boutons "+" comme sur les apps de livraison (Uber Eats, Deliveroo).
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Catalog toggle */}
                    <div className="flex items-center justify-between p-4 rounded-xl bg-muted/50">
                      <div className="flex items-center gap-3">
                        <ShoppingBag className="w-5 h-5 text-green-500" />
                        <div>
                          <p className="font-medium">Activer le catalogue natif</p>
                          <p className="text-sm text-muted-foreground">Affiche les produits avec images et boutons</p>
                        </div>
                      </div>
                      <Switch
                        checked={formData.catalogEnabled || false}
                        onCheckedChange={() => handleToggle('catalogEnabled')}
                      />
                    </div>

                    {formData.catalogEnabled && (
                      <div className="space-y-4 pl-4 border-l-2 border-green-500/20">
                        <div>
                          <label className="flex items-center gap-2 text-sm font-medium mb-2">
                            <Hash className="w-4 h-4 text-muted-foreground" />
                            Catalog ID (Facebook Commerce Manager)
                          </label>
                          <Input
                            name="whatsappCatalogId"
                            value={formData.whatsappCatalogId || ''}
                            onChange={handleChange}
                            className="h-11 font-mono"
                            placeholder="123456789012345"
                          />
                          <p className="text-xs text-muted-foreground mt-1">
                            Trouvez votre Catalog ID dans{' '}
                            <a
                              href="https://business.facebook.com/commerce"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-primary hover:underline"
                            >
                              Facebook Commerce Manager
                            </a>
                          </p>
                        </div>

                        {/* Sync button */}
                        <Button
                          type="button"
                          variant="outline"
                          className="w-full"
                          onClick={async () => {
                            try {
                              setSaving(true);
                              const result = await catalogApi.syncAllProducts();
                              alert(`✅ ${result.message || 'Synchronisation réussie!'}`);
                            } catch (error) {
                              console.error('Sync error:', error);
                              const errorMsg = error.response?.data?.error || 'Échec de la synchronisation';
                              alert(`❌ Erreur: ${errorMsg}`);
                            } finally {
                              setSaving(false);
                            }
                          }}
                          disabled={!formData.catalogEnabled || !formData.whatsappCatalogId || isSaving}
                        >
                          {isSaving ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              Synchronisation en cours...
                            </>
                          ) : (
                            <>
                              <RefreshCw className="w-4 h-4 mr-2" />
                              Synchroniser tous les produits vers Meta Catalog
                            </>
                          )}
                        </Button>

                        <div className="p-3 rounded-lg bg-muted/50 text-xs text-muted-foreground">
                          <p className="font-medium mb-2">Comment configurer :</p>
                          <ol className="list-decimal list-inside space-y-1">
                            <li>Créez un catalogue dans Facebook Commerce Manager</li>
                            <li>Ajoutez vos produits avec images et prix</li>
                            <li>Liez le catalogue à votre compte WhatsApp Business</li>
                            <li>Copiez l'ID du catalogue ici</li>
                            <li>Ajoutez les SKU (Product Retailer ID) à vos articles du menu</li>
                          </ol>
                        </div>
                      </div>
                    )}
                  </div>
                </SettingSection>

              </>
            ) : (
              <SettingSection
                icon={MessageCircle}
                title="WhatsApp Business API"
                description="Automatisez vos commandes via WhatsApp"
              >
                <div className="space-y-4">
                  <div className="p-6 rounded-xl bg-gradient-to-br from-green-500/10 to-emerald-500/10 border border-green-500/20 text-center">
                    <MessageCircle className="w-12 h-12 text-green-500 mx-auto mb-3" />
                    <h3 className="text-lg font-semibold mb-2">Passez au plan Pro</h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      Recevez automatiquement les commandes de vos clients via WhatsApp avec notre chatbot intelligent.
                    </p>
                    <Button
                      type="button"
                      onClick={() => handleUpgrade('PRO')}
                      disabled={upgradeLoading === 'PRO'}
                      className="bg-green-500 hover:bg-green-600"
                    >
                      {upgradeLoading === 'PRO' ? (
                        <LoadingSpinner size="sm" className="mr-2" />
                      ) : (
                        <Zap className="w-4 h-4 mr-2" />
                      )}
                      Passer au plan Pro - 89€/mois
                    </Button>
                  </div>
                </div>
              </SettingSection>
            )}
          </>
        );

      case 'notifications':
        return (
          <>
            {/* Notification settings */}
            <SettingSection
              icon={Bell}
              title="Notifications"
              description="Configurez les alertes pour les nouvelles commandes"
            >
              <div className="space-y-4">
                {/* Sound toggle */}
                <div className="flex items-center justify-between p-4 rounded-xl bg-muted/50">
                  <div className="flex items-center gap-3">
                    {soundEnabled ? (
                      <Volume2 className="w-5 h-5 text-primary" />
                    ) : (
                      <VolumeX className="w-5 h-5 text-muted-foreground" />
                    )}
                    <div>
                      <p className="font-medium">Son de notification</p>
                      <p className="text-sm text-muted-foreground">Jouer un son lors d'une nouvelle commande</p>
                    </div>
                  </div>
                  <Switch
                    checked={soundEnabled}
                    onCheckedChange={setSoundEnabled}
                  />
                </div>

                {/* Browser notifications */}
                <div className="flex items-center justify-between p-4 rounded-xl bg-muted/50">
                  <div className="flex items-center gap-3">
                    <Bell className="w-5 h-5 text-primary" />
                    <div>
                      <p className="font-medium">Notifications navigateur</p>
                      <p className="text-sm text-muted-foreground">
                        {permissionGranted
                          ? 'Les notifications sont activées'
                          : 'Cliquez pour activer les notifications'}
                      </p>
                    </div>
                  </div>
                  {permissionGranted ? (
                    <CheckCircle2 className="w-5 h-5 text-green-500" />
                  ) : (
                    <Button type="button" variant="outline" size="sm" onClick={requestPermission}>
                      Activer
                    </Button>
                  )}
                </div>

                {/* Test notification */}
                <Button
                  type="button"
                  variant="outline"
                  onClick={testNotification}
                  className="w-full"
                >
                  <Bell className="w-4 h-4 mr-2" />
                  Tester les notifications
                </Button>
              </div>
            </SettingSection>

            {/* Language settings */}
            <SettingSection
              icon={Globe}
              title="Langue"
              description="Choisissez la langue de l'interface"
            >
              <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 gap-2 sm:gap-3">
                {languages.map((lang) => (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => handleLanguageChange(lang.code)}
                    disabled={languageLoading}
                    className={cn(
                      'flex flex-col items-center gap-1 sm:gap-2 p-2.5 sm:p-4 rounded-xl border-2 transition-all',
                      selectedLanguage === lang.code
                        ? 'border-primary bg-primary/10'
                        : 'border-muted hover:border-muted-foreground/50 bg-muted/30'
                    )}
                  >
                    <span className="text-xl sm:text-2xl">{lang.flag}</span>
                    <span className="text-[10px] sm:text-sm font-medium truncate w-full text-center">{lang.name}</span>
                    {selectedLanguage === lang.code && (
                      <Check className="w-3 h-3 sm:w-4 sm:h-4 text-primary" />
                    )}
                  </button>
                ))}
              </div>
            </SettingSection>
          </>
        );

      case 'security':
        return (
          <>
            {/* Blocked Phones (Anti-Spam) */}
            <SettingSection
              icon={ShieldCheck}
              title="Numéros bloqués temporairement"
              description="Gestion des numéros bloqués par le système anti-spam"
            >
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-amber-600 dark:text-amber-400">
                        Protection anti-spam automatique
                      </p>
                      <p className="text-xs text-amber-600/80 dark:text-amber-400/80 mt-1">
                        Les numéros qui envoient trop de messages sont temporairement bloqués. Vous pouvez les débloquer manuellement si nécessaire.
                      </p>
                    </div>
                  </div>
                </div>

                {blockedPhonesLoading ? (
                  <div className="flex items-center justify-center p-8">
                    <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                  </div>
                ) : blockedPhones.length === 0 ? (
                  <div className="text-center p-8 rounded-xl bg-muted/30">
                    <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto mb-3" />
                    <p className="text-sm text-muted-foreground">
                      Aucun numéro bloqué actuellement
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {blockedPhones.map((blocked) => {
                      const expiresIn = Math.floor(blocked.expiresIn / 60); // Convert to minutes
                      const isUnblocking = unblockingPhone === blocked.phone;

                      return (
                        <div
                          key={blocked.phone}
                          className="flex items-center justify-between p-4 rounded-xl bg-red-500/10 border border-red-500/20"
                        >
                          <div className="flex-1">
                            <p className="font-medium font-mono">{blocked.phone}</p>
                            <p className="text-xs text-muted-foreground mt-1">
                              Raison: {blocked.reason}
                            </p>
                            <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                              Expire dans {expiresIn} minute{expiresIn > 1 ? 's' : ''}
                            </p>
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => handleUnblockPhone(blocked.phone)}
                            disabled={isUnblocking}
                            className="ml-4"
                          >
                            {isUnblocking ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <>
                                <CheckCircle2 className="w-4 h-4 mr-2" />
                                Débloquer
                              </>
                            )}
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                )}

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={fetchBlockedPhones}
                  disabled={blockedPhonesLoading}
                  className="w-full"
                >
                  <RefreshCw className={cn("w-4 h-4 mr-2", blockedPhonesLoading && "animate-spin")} />
                  Actualiser
                </Button>
              </div>
            </SettingSection>
          </>
        );

      case 'account':
        return (
          <>
            {/* Subscription */}
            <SettingSection
              icon={Crown}
              title="Abonnement"
              description={`Votre plan actuel : ${getPlanName()}`}
            >
              <div className="space-y-4">
                {/* Plan cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3">
                  {PLANS.map((plan) => {
                    const Icon = plan.icon;
                    const isCurrent = currentPlanCode === plan.code;
                    const isLoading = upgradeLoading === plan.code;

                    return (
                      <div
                        key={plan.code}
                        className={cn(
                          'relative p-3 sm:p-4 rounded-xl border-2 transition-all',
                          isCurrent ? plan.color : 'border-muted bg-muted/30'
                        )}
                      >
                        {plan.popular && !isCurrent && (
                          <span className="absolute -top-2 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-orange-500 text-white text-[9px] font-bold rounded-full">
                            Populaire
                          </span>
                        )}
                        {isCurrent && (
                          <span className="absolute -top-2 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-green-500 text-white text-[9px] font-bold rounded-full">
                            Actuel
                          </span>
                        )}
                        <div className="flex items-center justify-between sm:justify-start gap-2 mb-1 sm:mb-2">
                          <div className="flex items-center gap-2">
                            <Icon className={cn('w-4 h-4 sm:w-5 sm:h-5', isCurrent ? 'text-primary' : 'text-muted-foreground')} />
                            <span className="font-semibold text-sm sm:text-base">{plan.name}</span>
                          </div>
                          <p className="text-lg sm:text-2xl font-bold sm:hidden">{plan.price}€<span className="text-[10px] text-muted-foreground font-normal">/mois</span></p>
                        </div>
                        <p className="hidden sm:block text-2xl font-bold">{plan.price}€<span className="text-xs text-muted-foreground font-normal">/mois</span></p>
                        <p className="text-[10px] sm:text-xs text-muted-foreground mt-0.5 sm:mt-1">{plan.description}</p>

                        {!isCurrent && (
                          <Button
                            type="button"
                            size="sm"
                            variant={plan.code === 'PRO' ? 'default' : 'outline'}
                            className="w-full mt-2 sm:mt-3 h-8 sm:h-9 text-xs sm:text-sm"
                            onClick={() => handleUpgrade(plan.code)}
                            disabled={isLoading}
                          >
                            {isLoading ? (
                              <LoadingSpinner size="sm" />
                            ) : currentPlanCode === 'ULTRA' || (currentPlanCode === 'PRO' && plan.code === 'BASIC') ? (
                              'Rétrograder'
                            ) : (
                              'Passer à ce plan'
                            )}
                          </Button>
                        )}
                        {isCurrent && (
                          <div className="mt-2 sm:mt-3 flex items-center justify-center gap-1 text-[10px] sm:text-xs text-green-600 dark:text-green-400">
                            <Check className="w-3 h-3 sm:w-4 sm:h-4" />
                            Plan actif
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Manage subscription button */}
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={handleManageSubscription}
                  disabled={portalLoading}
                >
                  {portalLoading ? (
                    <LoadingSpinner size="sm" className="mr-2" />
                  ) : (
                    <ExternalLink className="w-4 h-4 mr-2" />
                  )}
                  Gérer mon abonnement (factures, moyens de paiement)
                </Button>
              </div>
            </SettingSection>

            {/* Email verification - Collapsible when not verified */}
            {user?.emailVerified ? (
              <SettingSection
                icon={ShieldCheck}
                title="Vérification du compte"
                description="Votre compte est sécurisé"
              >
                <div className="flex items-center gap-3 p-4 rounded-xl bg-emerald-500/10">
                  <BadgeCheck className="w-5 h-5 text-emerald-500" />
                  <div>
                    <p className="font-medium flex items-center gap-2">
                      {user?.email}
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs rounded-full">
                        <BadgeCheck className="w-3 h-3" />
                        Vérifié
                      </span>
                    </p>
                    <p className="text-sm text-muted-foreground">Votre adresse email est vérifiée</p>
                  </div>
                </div>
              </SettingSection>
            ) : emailSectionExpanded ? (
              <SettingSection
                icon={ShieldCheck}
                title="Vérification du compte"
                description="Vérifiez votre adresse email pour sécuriser votre compte"
              >
                <div className="space-y-4">
                  {/* Dismiss button */}
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleDismissEmailSection}
                      className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                    >
                      Masquer pour l'instant
                    </button>
                  </div>

                  {/* Email status */}
                  <div className="flex items-center gap-3 p-4 rounded-xl bg-amber-500/10">
                    <AlertTriangle className="w-5 h-5 text-amber-500" />
                    <div>
                      <p className="font-medium">{user?.email}</p>
                      <p className="text-sm text-muted-foreground">Votre adresse email n'est pas vérifiée</p>
                    </div>
                  </div>

                  {/* Verification flow */}
                  {emailVerificationStep === 'idle' && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleSendVerificationEmail}
                      className="w-full"
                    >
                      <Mail className="w-4 h-4 mr-2" />
                      Envoyer un code de vérification
                    </Button>
                  )}

                  {emailVerificationStep === 'sending' && (
                    <div className="flex items-center justify-center gap-2 p-4 text-muted-foreground">
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>Envoi du code en cours...</span>
                    </div>
                  )}

                  {(emailVerificationStep === 'code_sent' || emailVerificationStep === 'verifying') && (
                    <div className="space-y-3">
                      <p className="text-sm text-muted-foreground">
                        Un code à 6 chiffres a été envoyé à votre adresse email. Vérifiez vos spams si vous ne le trouvez pas.
                      </p>
                      <div className="flex gap-2">
                        <Input
                          type="text"
                          placeholder="123456"
                          value={verificationCode}
                          onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                          className="flex-1 text-center text-lg tracking-widest h-12"
                          maxLength={6}
                        />
                        <Button
                          type="button"
                          onClick={handleVerifyEmail}
                          disabled={emailVerificationStep === 'verifying' || verificationCode.length !== 6}
                          className="h-12"
                        >
                          {emailVerificationStep === 'verifying' ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            'Vérifier'
                          )}
                        </Button>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={handleSendVerificationEmail}
                        className="w-full text-muted-foreground"
                      >
                        Renvoyer le code
                      </Button>
                    </div>
                  )}

                  {verificationError && (
                    <p className="text-sm text-red-500">{verificationError}</p>
                  )}
                </div>
              </SettingSection>
            ) : (
              /* Collapsed state - small reminder */
              <button
                type="button"
                onClick={handleExpandEmailSection}
                className="w-full p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-between hover:bg-amber-500/15 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                  <span className="text-sm text-amber-600 dark:text-amber-400">
                    Email non vérifié
                  </span>
                </div>
                <span className="text-xs text-muted-foreground">Cliquez pour vérifier</span>
              </button>
            )}

            {/* Danger Zone - Delete Account */}
            <SettingSection
              icon={Trash2}
              title="Zone de danger"
              description="Actions irréversibles sur votre compte"
              className="border-red-500/20"
            >
              <div className="space-y-4">
                <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4">
                  <p className="text-sm text-red-600 dark:text-red-400">
                    La suppression de votre compte est irréversible. Toutes vos données, commandes, menu et paramètres seront définitivement supprimés.
                  </p>
                </div>

                {!showDeleteModal ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full border-red-500/50 text-red-500 hover:bg-red-500/10 hover:text-red-600"
                    onClick={() => setShowDeleteModal(true)}
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Supprimer mon compte
                  </Button>
                ) : (
                  <div className="space-y-4 bg-red-500/5 border border-red-500/20 rounded-xl p-4">
                    <p className="text-sm font-medium text-red-600 dark:text-red-400">
                      Pour confirmer, tapez "SUPPRIMER MON COMPTE" et entrez votre mot de passe :
                    </p>

                    <Input
                      type="text"
                      placeholder="SUPPRIMER MON COMPTE"
                      value={deleteConfirmation}
                      onChange={(e) => setDeleteConfirmation(e.target.value)}
                      className="h-11 border-red-500/30 focus:border-red-500"
                    />

                    <Input
                      type="password"
                      placeholder="Votre mot de passe"
                      value={deletePassword}
                      onChange={(e) => setDeletePassword(e.target.value)}
                      className="h-11 border-red-500/30 focus:border-red-500"
                    />

                    {deleteError && (
                      <p className="text-sm text-red-500">{deleteError}</p>
                    )}

                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        className="flex-1"
                        onClick={() => {
                          setShowDeleteModal(false);
                          setDeletePassword('');
                          setDeleteConfirmation('');
                          setDeleteError('');
                        }}
                      >
                        Annuler
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        className="flex-1"
                        onClick={handleDeleteAccount}
                        disabled={deleteLoading}
                      >
                        {deleteLoading ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          'Supprimer définitivement'
                        )}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </SettingSection>
          </>
        );

      default:
        return null;
    }
  };

  return (
    <div className="pb-20 lg:pb-0">
      {/* Payment status messages */}
      {paymentStatus === 'success' && (
        <div className="mb-6 p-4 rounded-xl bg-green-500/10 border border-green-500/20 text-green-600 dark:text-green-400">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5" />
            <span className="font-medium">{t('settings.paymentSuccess', 'Paiement réussi ! Votre abonnement a été activé.')}</span>
          </div>
        </div>
      )}
      {paymentStatus === 'cancelled' && (
        <div className="mb-6 p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5" />
            <span className="font-medium">{t('settings.paymentCancelled', 'Paiement annulé. Vous pouvez réessayer à tout moment.')}</span>
          </div>
        </div>
      )}

      {/* Category tabs navigation */}
      <div className="mb-4 sm:mb-6 -mx-3 sm:-mx-4 px-3 sm:px-4 overflow-x-auto scrollbar-none">
        <div className="flex gap-1.5 sm:gap-2 min-w-max pb-2">
          {SETTINGS_CATEGORIES.map((category) => {
            const Icon = category.icon;
            const isActive = activeCategory === category.id;
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => setActiveCategory(category.id)}
                className={cn(
                  'flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-lg sm:rounded-xl text-xs sm:text-sm font-medium transition-all whitespace-nowrap touch-target',
                  isActive
                    ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/25'
                    : 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span>{category.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="max-w-3xl space-y-6">
        {/* Dynamic content based on active category */}
        {renderCategoryContent()}

        {/* Submit button */}
        <div className="sticky bottom-24 lg:bottom-4 z-10 -mx-1">
          <Button
            type="submit"
            className={cn(
              'w-full h-11 sm:h-12 rounded-xl text-sm sm:text-base font-semibold shadow-lg transition-all',
              saveSuccess
                ? 'bg-green-500 hover:bg-green-600 shadow-green-500/25'
                : 'shadow-primary/25'
            )}
            disabled={isSaving}
          >
            {isSaving ? (
              <>
                <LoadingSpinner size="sm" className="mr-2" />
                <span className="hidden sm:inline">Enregistrement...</span>
                <span className="sm:hidden">Sauvegarde...</span>
              </>
            ) : saveSuccess ? (
              <>
                <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 mr-2" />
                <span className="hidden sm:inline">Paramètres sauvegardés !</span>
                <span className="sm:hidden">Sauvegardé !</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4 sm:w-5 sm:h-5 mr-2" />
                <span className="hidden sm:inline">Enregistrer les paramètres</span>
                <span className="sm:hidden">Enregistrer</span>
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default SettingsPage;
