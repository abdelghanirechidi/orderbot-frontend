import { useState, useEffect } from 'react';
import {
  ShieldCheck, UserPlus, RefreshCw, Loader2, WifiOff, Wifi,
  Trash2, AlertCircle, Phone
} from 'lucide-react';
import * as adminApi from '../../api/admin';
import useAdminStore from '../../stores/adminStore';
import { useAdminVoiceCallContext } from '../../components/providers/AdminVoiceCallProvider';
import { useAdminLayout } from '../../components/layout/AdminLayout';
import { cn } from '../../utils/cn';
import { formatRelativeTime } from '../../utils/formatters';

const AdminAdminsPage = () => {
  const { setPageTitle, setRefreshHandler } = useAdminLayout();
  const { admin } = useAdminStore();
  const voiceCallCtx = useAdminVoiceCallContext();
  const connectedAdmins = voiceCallCtx?.connectedAdmins || [];

  const [adminsList, setAdminsList] = useState([]);
  const [adminsLoading, setAdminsLoading] = useState(false);
  const [showCreateAdmin, setShowCreateAdmin] = useState(false);
  const [newAdminForm, setNewAdminForm] = useState({ name: '', username: '', email: '', password: '' });
  const [createAdminLoading, setCreateAdminLoading] = useState(false);
  const [adminError, setAdminError] = useState('');

  useEffect(() => { setPageTitle('Admins'); }, [setPageTitle]);

  const fetchAdmins = async () => {
    setAdminsLoading(true);
    try {
      const data = await adminApi.getAdmins();
      setAdminsList(data);
    } catch (error) {
      console.error('Failed to fetch admins:', error);
    } finally {
      setAdminsLoading(false);
    }
  };

  useEffect(() => { fetchAdmins(); }, []);
  useEffect(() => {
    setRefreshHandler(() => fetchAdmins);
    return () => setRefreshHandler(null);
  }, [setRefreshHandler]);

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    setCreateAdminLoading(true);
    setAdminError('');
    try {
      await adminApi.createAdmin(newAdminForm);
      setNewAdminForm({ name: '', username: '', email: '', password: '' });
      setShowCreateAdmin(false);
      await fetchAdmins();
    } catch (error) {
      setAdminError(error.response?.data?.error || 'Erreur lors de la création');
    } finally {
      setCreateAdminLoading(false);
    }
  };

  const handleDeleteAdmin = async (adminId) => {
    if (!confirm('Supprimer cet admin ?')) return;
    try {
      await adminApi.deleteAdmin(adminId);
      await fetchAdmins();
    } catch (error) {
      alert(error.response?.data?.error || 'Erreur lors de la suppression');
    }
  };

  const handleToggleAdmin = async (adminItem) => {
    try {
      await adminApi.updateAdmin(adminItem.id, { isActive: !adminItem.isActive });
      await fetchAdmins();
    } catch (error) {
      console.error('Failed to toggle admin:', error);
    }
  };

  return (
    <div className="card-premium rounded-xl sm:rounded-2xl p-4 sm:p-6">
      <div className="flex items-center justify-between mb-4 sm:mb-6">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
          <div className="p-1.5 sm:p-2 bg-purple-500/10 rounded-lg sm:rounded-xl shrink-0">
            <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5 text-purple-400" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold text-sm sm:text-base truncate">Super Admins</h2>
            <p className="text-[10px] sm:text-xs text-muted-foreground truncate">
              {adminsList.length} admin{adminsList.length > 1 ? 's' : ''} &bull; <span className="text-emerald-400">{connectedAdmins.length} en ligne</span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={fetchAdmins} disabled={adminsLoading} className="p-1.5 sm:p-2 rounded-lg hover:bg-muted/50 transition-colors shrink-0">
            <RefreshCw className={cn('w-3.5 h-3.5 sm:w-4 sm:h-4', adminsLoading && 'animate-spin')} />
          </button>
          {voiceCallCtx?.groupCall && (
            <button
              onClick={() => voiceCallCtx.groupCall.createGroupCall()}
              disabled={voiceCallCtx.groupCall.groupCallState !== 'idle'}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-violet-500/10 text-violet-400 border border-violet-500/20 rounded-lg text-xs font-medium hover:bg-violet-500/20 transition-colors disabled:opacity-50"
            >
              <Phone className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Appel groupe</span>
            </button>
          )}
          <button
            onClick={() => setShowCreateAdmin(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground rounded-lg text-xs font-medium hover:bg-primary/90 transition-colors"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Nouveau</span>
          </button>
        </div>
      </div>

      {/* Create Admin Form */}
      {showCreateAdmin && (
        <form onSubmit={handleCreateAdmin} className="mb-4 sm:mb-6 p-4 bg-muted/30 rounded-xl border border-border/50 space-y-3">
          <h3 className="font-medium text-sm">Créer un nouvel admin</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input type="text" placeholder="Nom complet" value={newAdminForm.name} onChange={(e) => setNewAdminForm(prev => ({ ...prev, name: e.target.value }))} required className="px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
            <input type="text" placeholder="Identifiant" value={newAdminForm.username} onChange={(e) => setNewAdminForm(prev => ({ ...prev, username: e.target.value }))} required className="px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
            <input type="email" placeholder="Email (optionnel)" value={newAdminForm.email} onChange={(e) => setNewAdminForm(prev => ({ ...prev, email: e.target.value }))} className="px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
            <input type="password" placeholder="Mot de passe (12+ car.)" value={newAdminForm.password} onChange={(e) => setNewAdminForm(prev => ({ ...prev, password: e.target.value }))} required minLength={12} className="px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
          </div>
          {adminError && (
            <p className="text-xs text-red-500 flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5" />
              {adminError}
            </p>
          )}
          <div className="flex items-center gap-2">
            <button type="submit" disabled={createAdminLoading} className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-xs font-medium hover:bg-primary/90 transition-colors disabled:opacity-50">
              {createAdminLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Créer'}
            </button>
            <button type="button" onClick={() => { setShowCreateAdmin(false); setAdminError(''); }} className="px-4 py-2 border border-border rounded-lg text-xs font-medium hover:bg-muted transition-colors">
              Annuler
            </button>
          </div>
        </form>
      )}

      {/* Admin List */}
      {adminsLoading ? (
        <div className="flex items-center justify-center p-8">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <div className="space-y-2">
          {adminsList.map((adminItem) => {
            const isOnline = connectedAdmins.some(ca => ca.id === adminItem.id);
            return (
              <div key={adminItem.id} className="flex items-center gap-2 sm:gap-3 p-2.5 sm:p-4 rounded-xl hover:bg-muted/30 transition-colors group">
                <div className="relative shrink-0">
                  <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg sm:rounded-xl flex items-center justify-center text-white font-bold text-sm sm:text-base">
                    {adminItem.name.charAt(0)}
                  </div>
                  <div className={cn('absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-card', isOnline ? 'bg-emerald-500' : 'bg-gray-500')} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                    <p className="font-medium truncate text-sm sm:text-base">{adminItem.name}</p>
                    <span className={cn('px-1.5 sm:px-2 py-0.5 text-[9px] sm:text-[10px] font-medium rounded-full shrink-0', isOnline ? 'bg-emerald-500/10 text-emerald-400' : 'bg-gray-500/10 text-gray-400')}>
                      {isOnline ? 'En ligne' : 'Hors ligne'}
                    </span>
                    {adminItem.id === admin?.id && (
                      <span className="px-1.5 py-0.5 text-[9px] font-medium rounded-full bg-primary/10 text-primary shrink-0">Vous</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <p className="text-[10px] sm:text-xs text-muted-foreground truncate">@{adminItem.username}</p>
                    {adminItem.email && (
                      <p className="text-[10px] sm:text-xs text-muted-foreground truncate hidden sm:block">{adminItem.email}</p>
                    )}
                  </div>
                  {adminItem.lastLogin && (
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      Dernière connexion : {formatRelativeTime(adminItem.lastLogin)}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => handleToggleAdmin(adminItem)}
                    disabled={adminItem.id === admin?.id}
                    className={cn('p-1.5 sm:p-2 rounded-lg transition-colors disabled:opacity-30', adminItem.isActive ? 'hover:bg-red-500/10' : 'hover:bg-emerald-500/10')}
                    title={adminItem.isActive ? 'Désactiver' : 'Activer'}
                  >
                    {adminItem.isActive ? (
                      <WifiOff className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-red-400" />
                    ) : (
                      <Wifi className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400" />
                    )}
                  </button>
                  <button
                    onClick={() => handleDeleteAdmin(adminItem.id)}
                    disabled={adminItem.id === admin?.id}
                    className="p-1.5 sm:p-2 rounded-lg hover:bg-red-500/10 transition-colors disabled:opacity-30"
                    title="Supprimer"
                  >
                    <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-red-400" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AdminAdminsPage;
