import { useState, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import {
  User,
  Mail,
  Phone,
  Camera,
  Save,
  LogOut,
  Shield,
  Key,
  CheckCircle2,
  Trash2,
  Loader2,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import LoadingSpinner from '../components/common/LoadingSpinner';
import useAuthStore from '../stores/authStore';
import { cn } from '../utils/cn';
import * as userApi from '../api/user';

// Profile page component
const ProfilePage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, restaurant, logout, setUser } = useAuthStore();
  const fileInputRef = useRef(null);

  const [formData, setFormData] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    email: user?.email || '',
    phone: user?.phone || '',
  });
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [avatarLoading, setAvatarLoading] = useState(false);
  const [avatarError, setAvatarError] = useState(null);

  // Get avatar data (base64) from user state
  const avatarData = user?.avatarData || null;

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordError, setPasswordError] = useState(null);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordData({ ...passwordData, [name]: value });
    setPasswordError(null);
  };

  const handleImageClick = () => {
    if (!avatarLoading) {
      fileInputRef.current?.click();
    }
  };

  const handleImageChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file size (2MB max)
    if (file.size > 2 * 1024 * 1024) {
      setAvatarError(t('profile.imageTooLarge'));
      return;
    }

    setAvatarLoading(true);
    setAvatarError(null);

    try {
      const result = await userApi.uploadAvatar(file);
      // Update user in store with new avatar data (base64)
      setUser({ ...user, avatarData: result.avatarData });
    } catch (error) {
      console.error('Failed to upload avatar:', error);
      setAvatarError(error.response?.data?.error || t('profile.uploadError'));
    } finally {
      setAvatarLoading(false);
      // Reset input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDeleteAvatar = async () => {
    if (!user?.avatarData || avatarLoading) return;

    setAvatarLoading(true);
    setAvatarError(null);

    try {
      await userApi.deleteAvatar();
      setUser({ ...user, avatarData: null });
    } catch (error) {
      console.error('Failed to delete avatar:', error);
      setAvatarError(t('profile.deleteError'));
    } finally {
      setAvatarLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveSuccess(false);

    try {
      // Update profile (firstName, lastName, phone)
      const profileData = {
        firstName: formData.firstName,
        lastName: formData.lastName,
        phone: formData.phone,
      };
      await userApi.updateProfile(profileData);

      // Update email separately if changed (resets verification)
      if (formData.email !== user?.email) {
        await userApi.updateEmail(formData.email);
      }

      // Update user in store
      setUser({
        ...user,
        ...formData,
        emailVerified: formData.email !== user?.email ? false : user?.emailVerified,
      });

      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (error) {
      console.error('Failed to update profile:', error);
      alert(error.response?.data?.error || t('profile.updateError'));
    } finally {
      setIsSaving(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordError(null);

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setPasswordError(t('profile.passwordMismatch'));
      return;
    }

    if (passwordData.newPassword.length < 8) {
      setPasswordError(t('profile.passwordMinLength'));
      return;
    }

    setIsChangingPassword(true);
    try {
      await userApi.changePassword(passwordData.currentPassword, passwordData.newPassword);

      setPasswordData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });

      alert(t('profile.passwordChanged'));
    } catch (error) {
      console.error('Failed to change password:', error);
      setPasswordError(error.response?.data?.error || t('profile.passwordError'));
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const initials = `${formData.firstName?.[0] || ''}${formData.lastName?.[0] || ''}`.toUpperCase() || 'U';

  return (
    <div className="pb-24 lg:pb-0 px-0 sm:px-0">
      <div className="max-w-2xl mx-auto space-y-4 sm:space-y-6">
        {/* Profile header with photo */}
        <Card className="overflow-hidden">
          <CardContent className="p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6">
              {/* Profile image */}
              <div className="relative group shrink-0">
                <div
                  onClick={handleImageClick}
                  className={cn(
                    'w-24 h-24 sm:w-28 sm:h-28 rounded-2xl sm:rounded-full flex items-center justify-center cursor-pointer transition-all',
                    'bg-gradient-to-br from-primary to-primary/80',
                    'group-hover:scale-105 group-hover:shadow-xl group-hover:shadow-primary/25',
                    'ring-4 ring-background shadow-lg',
                    avatarLoading && 'opacity-50'
                  )}
                >
                  {avatarLoading ? (
                    <Loader2 className="w-8 h-8 text-primary-foreground animate-spin" />
                  ) : avatarData ? (
                    <img
                      src={avatarData}
                      alt="Profile"
                      className="w-full h-full object-cover rounded-2xl sm:rounded-full"
                    />
                  ) : (
                    <span className="text-2xl sm:text-3xl font-bold text-primary-foreground">
                      {initials}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleImageClick}
                  disabled={avatarLoading}
                  className="absolute -bottom-1 -right-1 sm:bottom-0 sm:right-0 p-2 rounded-full bg-background border-2 border-border shadow-lg hover:bg-muted transition-colors disabled:opacity-50"
                >
                  <Camera className="w-4 h-4" />
                </button>
                {avatarData && !avatarLoading && (
                  <button
                    type="button"
                    onClick={handleDeleteAvatar}
                    className="absolute -bottom-1 -left-1 sm:bottom-0 sm:left-0 p-2 rounded-full bg-destructive border-2 border-background shadow-lg hover:bg-destructive/90 transition-colors"
                  >
                    <Trash2 className="w-4 h-4 text-destructive-foreground" />
                  </button>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="hidden"
                />
              </div>

              {/* User info */}
              <div className="text-center sm:text-left flex-1 min-w-0">
                <h2 className="text-xl sm:text-2xl font-bold truncate">
                  {formData.firstName} {formData.lastName}
                </h2>
                <p className="text-muted-foreground text-sm sm:text-base truncate">{formData.email}</p>
                {restaurant && (
                  <div className="mt-2 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-xs sm:text-sm font-medium">
                    <Shield className="w-3.5 h-3.5" />
                    <span className="truncate max-w-[180px]">{restaurant.name}</span>
                  </div>
                )}
                {avatarError && (
                  <p className="text-xs sm:text-sm text-destructive mt-2">{avatarError}</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Profile form */}
        <Card>
          <CardHeader className="px-4 sm:px-6 pb-2 sm:pb-4">
            <div className="flex items-start gap-3">
              <div className="p-2 sm:p-2.5 rounded-xl bg-primary/10 shrink-0">
                <User className="w-4 h-4 sm:w-5 sm:h-5 text-primary" />
              </div>
              <div>
                <CardTitle className="text-base sm:text-lg">{t('profile.personalInfo')}</CardTitle>
                <CardDescription className="text-xs sm:text-sm mt-0.5">
                  {t('profile.editProfile')}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="px-4 sm:px-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2">
                <div>
                  <label className="block text-xs sm:text-sm font-medium mb-1.5 sm:mb-2">{t('profile.firstName')}</label>
                  <Input
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleChange}
                    className="h-10 sm:h-11 text-sm"
                    placeholder="Jean"
                  />
                </div>
                <div>
                  <label className="block text-xs sm:text-sm font-medium mb-1.5 sm:mb-2">{t('profile.lastName')}</label>
                  <Input
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleChange}
                    className="h-10 sm:h-11 text-sm"
                    placeholder="Dupont"
                  />
                </div>
              </div>

              <div>
                <label className="flex items-center gap-2 text-xs sm:text-sm font-medium mb-1.5 sm:mb-2">
                  <Mail className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-muted-foreground" />
                  {t('profile.email')}
                </label>
                <Input
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  className="h-10 sm:h-11 text-sm"
                  placeholder="jean@restaurant.fr"
                />
              </div>

              <div>
                <label className="flex items-center gap-2 text-xs sm:text-sm font-medium mb-1.5 sm:mb-2">
                  <Phone className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-muted-foreground" />
                  {t('profile.phone')}
                </label>
                <Input
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  className="h-10 sm:h-11 text-sm"
                  placeholder="+33 6 12 34 56 78"
                />
              </div>

              <Button
                type="submit"
                className={cn(
                  'w-full h-10 sm:h-11 rounded-xl font-semibold text-sm sm:text-base',
                  saveSuccess && 'bg-green-500 hover:bg-green-600'
                )}
                disabled={isSaving}
              >
                {isSaving ? (
                  <>
                    <LoadingSpinner size="sm" className="mr-2" />
                    {t('profile.saving')}
                  </>
                ) : saveSuccess ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 mr-2" />
                    {t('profile.profileUpdated')}
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    {t('profile.save')}
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Password change */}
        <Card>
          <CardHeader className="px-4 sm:px-6 pb-2 sm:pb-4">
            <div className="flex items-start gap-3">
              <div className="p-2 sm:p-2.5 rounded-xl bg-primary/10 shrink-0">
                <Key className="w-4 h-4 sm:w-5 sm:h-5 text-primary" />
              </div>
              <div>
                <CardTitle className="text-base sm:text-lg">{t('profile.security')}</CardTitle>
                <CardDescription className="text-xs sm:text-sm mt-0.5">
                  {t('profile.changePassword')}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="px-4 sm:px-6">
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div>
                <label className="block text-xs sm:text-sm font-medium mb-1.5 sm:mb-2">{t('profile.currentPassword')}</label>
                <Input
                  name="currentPassword"
                  type="password"
                  value={passwordData.currentPassword}
                  onChange={handlePasswordChange}
                  className="h-10 sm:h-11 text-sm"
                />
              </div>

              <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2">
                <div>
                  <label className="block text-xs sm:text-sm font-medium mb-1.5 sm:mb-2">{t('profile.newPassword')}</label>
                  <Input
                    name="newPassword"
                    type="password"
                    value={passwordData.newPassword}
                    onChange={handlePasswordChange}
                    className="h-10 sm:h-11 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs sm:text-sm font-medium mb-1.5 sm:mb-2">{t('profile.confirmPassword')}</label>
                  <Input
                    name="confirmPassword"
                    type="password"
                    value={passwordData.confirmPassword}
                    onChange={handlePasswordChange}
                    className="h-10 sm:h-11 text-sm"
                  />
                </div>
              </div>

              {passwordError && (
                <div className="p-2.5 sm:p-3 text-xs sm:text-sm text-destructive bg-destructive/10 rounded-lg">
                  {passwordError}
                </div>
              )}

              <Button
                type="submit"
                variant="outline"
                className="w-full h-10 sm:h-11 rounded-xl font-semibold text-sm sm:text-base"
                disabled={isChangingPassword}
              >
                {isChangingPassword ? (
                  <>
                    <LoadingSpinner size="sm" className="mr-2" />
                    {t('profile.changing')}
                  </>
                ) : (
                  <>
                    <Key className="w-4 h-4 mr-2" />
                    {t('profile.changePasswordBtn')}
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Logout */}
        <Card className="border-destructive/20">
          <CardContent className="p-4 sm:pt-6">
            <Button
              variant="destructive"
              className="w-full h-10 sm:h-11 rounded-xl font-semibold text-sm sm:text-base"
              onClick={handleLogout}
            >
              <LogOut className="w-4 h-4 mr-2" />
              {t('profile.logout')}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ProfilePage;
