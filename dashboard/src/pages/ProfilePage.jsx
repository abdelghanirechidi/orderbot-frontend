import { useState, useRef } from 'react';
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

  // Get avatar URL from user state or construct full URL
  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
  const BASE_URL = API_URL.replace('/api', '');
  const avatarUrl = user?.avatarUrl ? `${BASE_URL}${user.avatarUrl}` : null;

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
      setAvatarError('Image trop lourde (max 2MB)');
      return;
    }

    setAvatarLoading(true);
    setAvatarError(null);

    try {
      const result = await userApi.uploadAvatar(file);
      // Update user in store with new avatar URL
      setUser({ ...user, avatarUrl: result.avatarUrl });
    } catch (error) {
      console.error('Failed to upload avatar:', error);
      setAvatarError(error.response?.data?.error || 'Erreur lors de l\'upload');
    } finally {
      setAvatarLoading(false);
      // Reset input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDeleteAvatar = async () => {
    if (!user?.avatarUrl || avatarLoading) return;

    setAvatarLoading(true);
    setAvatarError(null);

    try {
      await userApi.deleteAvatar();
      setUser({ ...user, avatarUrl: null });
    } catch (error) {
      console.error('Failed to delete avatar:', error);
      setAvatarError('Erreur lors de la suppression');
    } finally {
      setAvatarLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveSuccess(false);

    try {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // Update user in store
      setUser({
        ...user,
        ...formData,
      });

      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (error) {
      console.error('Failed to update profile:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordError(null);

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setPasswordError('Les mots de passe ne correspondent pas');
      return;
    }

    if (passwordData.newPassword.length < 6) {
      setPasswordError('Le mot de passe doit contenir au moins 6 caracteres');
      return;
    }

    setIsChangingPassword(true);
    try {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1000));

      setPasswordData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });

      alert('Mot de passe modifie avec succes !');
    } catch (error) {
      setPasswordError('Erreur lors du changement de mot de passe');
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
    <div className="pb-20 lg:pb-0">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Profile header with photo */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col sm:flex-row items-center gap-6">
              {/* Profile image */}
              <div className="relative group">
                <div
                  onClick={handleImageClick}
                  className={cn(
                    'w-28 h-28 rounded-full flex items-center justify-center cursor-pointer transition-all',
                    'bg-gradient-to-br from-primary to-primary/80',
                    'group-hover:scale-105 group-hover:shadow-xl group-hover:shadow-primary/25',
                    avatarLoading && 'opacity-50'
                  )}
                >
                  {avatarLoading ? (
                    <Loader2 className="w-8 h-8 text-primary-foreground animate-spin" />
                  ) : avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt="Profile"
                      className="w-full h-full object-cover rounded-full"
                    />
                  ) : (
                    <span className="text-3xl font-bold text-primary-foreground">
                      {initials}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleImageClick}
                  disabled={avatarLoading}
                  className="absolute bottom-0 right-0 p-2 rounded-full bg-background border-2 border-border shadow-lg hover:bg-muted transition-colors disabled:opacity-50"
                >
                  <Camera className="w-4 h-4" />
                </button>
                {avatarUrl && !avatarLoading && (
                  <button
                    type="button"
                    onClick={handleDeleteAvatar}
                    className="absolute bottom-0 left-0 p-2 rounded-full bg-destructive border-2 border-background shadow-lg hover:bg-destructive/90 transition-colors"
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
              {avatarError && (
                <p className="text-sm text-destructive mt-2">{avatarError}</p>
              )}

              {/* User info */}
              <div className="text-center sm:text-left flex-1">
                <h2 className="text-2xl font-bold">
                  {formData.firstName} {formData.lastName}
                </h2>
                <p className="text-muted-foreground">{formData.email}</p>
                {restaurant && (
                  <div className="mt-2 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium">
                    <Shield className="w-3.5 h-3.5" />
                    {restaurant.name}
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Profile form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="w-5 h-5 text-primary" />
              Informations personnelles
            </CardTitle>
            <CardDescription>
              Modifiez vos informations de profil
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium mb-2">Prenom</label>
                  <Input
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleChange}
                    className="h-11"
                    placeholder="Jean"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Nom</label>
                  <Input
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleChange}
                    className="h-11"
                    placeholder="Dupont"
                  />
                </div>
              </div>

              <div>
                <label className="flex items-center gap-2 text-sm font-medium mb-2">
                  <Mail className="w-4 h-4 text-muted-foreground" />
                  Email
                </label>
                <Input
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  className="h-11"
                  placeholder="jean@restaurant.fr"
                />
              </div>

              <div>
                <label className="flex items-center gap-2 text-sm font-medium mb-2">
                  <Phone className="w-4 h-4 text-muted-foreground" />
                  Telephone
                </label>
                <Input
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  className="h-11"
                  placeholder="+33 6 12 34 56 78"
                />
              </div>

              <Button
                type="submit"
                className={cn(
                  'w-full h-11 rounded-xl font-semibold',
                  saveSuccess && 'bg-green-500 hover:bg-green-600'
                )}
                disabled={isSaving}
              >
                {isSaving ? (
                  <>
                    <LoadingSpinner size="sm" className="mr-2" />
                    Enregistrement...
                  </>
                ) : saveSuccess ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 mr-2" />
                    Profil mis a jour !
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    Enregistrer
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Password change */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Key className="w-5 h-5 text-primary" />
              Securite
            </CardTitle>
            <CardDescription>
              Changez votre mot de passe
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Mot de passe actuel</label>
                <Input
                  name="currentPassword"
                  type="password"
                  value={passwordData.currentPassword}
                  onChange={handlePasswordChange}
                  className="h-11"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium mb-2">Nouveau mot de passe</label>
                  <Input
                    name="newPassword"
                    type="password"
                    value={passwordData.newPassword}
                    onChange={handlePasswordChange}
                    className="h-11"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Confirmer le mot de passe</label>
                  <Input
                    name="confirmPassword"
                    type="password"
                    value={passwordData.confirmPassword}
                    onChange={handlePasswordChange}
                    className="h-11"
                  />
                </div>
              </div>

              {passwordError && (
                <div className="p-3 text-sm text-destructive bg-destructive/10 rounded-lg">
                  {passwordError}
                </div>
              )}

              <Button
                type="submit"
                variant="outline"
                className="w-full h-11 rounded-xl font-semibold"
                disabled={isChangingPassword}
              >
                {isChangingPassword ? (
                  <>
                    <LoadingSpinner size="sm" className="mr-2" />
                    Modification...
                  </>
                ) : (
                  <>
                    <Key className="w-4 h-4 mr-2" />
                    Changer le mot de passe
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Logout */}
        <Card className="border-destructive/20">
          <CardContent className="pt-6">
            <Button
              variant="destructive"
              className="w-full h-11 rounded-xl font-semibold"
              onClick={handleLogout}
            >
              <LogOut className="w-4 h-4 mr-2" />
              Deconnexion
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ProfilePage;
