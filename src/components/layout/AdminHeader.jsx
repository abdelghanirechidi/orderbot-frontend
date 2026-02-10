import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { RefreshCw, LogOut, Users, Menu, MessageCircle, Phone } from 'lucide-react';
import useAdminStore from '../../stores/adminStore';
import { useAdminVoiceCallContext } from '../providers/AdminVoiceCallProvider';
import { cn } from '../../utils/cn';

const AdminHeader = ({ pageTitle, onRefresh, refreshing, onMobileMenuOpen }) => {
  const navigate = useNavigate();
  const { admin, logout } = useAdminStore();
  const voiceCallCtx = useAdminVoiceCallContext();
  const connectedAdmins = voiceCallCtx?.connectedAdmins || [];
  const onlineRestaurants = voiceCallCtx?.onlineRestaurants || [];
  const totalOnline = connectedAdmins.length + onlineRestaurants.length;

  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    if (showDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showDropdown]);

  const handleLogout = () => {
    logout();
    navigate('/admin/login');
  };

  return (
    <header className="admin-header">
      <div className="admin-header-content">
        {/* Left: mobile menu + page title */}
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <button
            onClick={onMobileMenuOpen}
            className="lg:hidden p-2 rounded-lg border border-[rgba(255,255,255,0.06)] text-[#a1a1aa] hover:text-[#fafafa] hover:bg-[#1f1f23] transition-all shrink-0"
          >
            <Menu className="w-4 h-4" />
          </button>
          <h2 className="text-sm sm:text-base font-semibold text-[#fafafa] truncate">
            {pageTitle}
          </h2>
        </div>

        {/* Right: actions */}
        <div className="admin-header-actions">
          {onRefresh && (
            <button
              onClick={onRefresh}
              disabled={refreshing}
              className="admin-refresh-button"
              title="Rafraîchir"
            >
              <RefreshCw className={cn(refreshing && 'animate-spin')} />
            </button>
          )}

          {/* Online users dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setShowDropdown(!showDropdown)}
              className="admin-online-badge cursor-pointer hover:scale-105 transition-transform"
            >
              <span className="admin-online-count">{totalOnline}</span>
            </button>

            {showDropdown && (
              <div className="absolute right-0 top-full mt-2 w-80 bg-card/95 backdrop-blur-xl border border-border/50 rounded-xl shadow-2xl z-50 overflow-hidden">
                <div className="p-3 border-b border-border/50">
                  <h4 className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-emerald-400" />
                    En ligne ({totalOnline})
                  </h4>
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {connectedAdmins.length > 0 && (
                    <div>
                      <div className="px-3 pt-2.5 pb-1.5">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-violet-400">
                          Admins ({connectedAdmins.length})
                        </p>
                      </div>
                      {connectedAdmins.map((ca) => (
                        <div
                          key={`admin-${ca.id}`}
                          className="flex items-center gap-3 px-3 py-2.5 hover:bg-muted/30 transition-colors"
                        >
                          <div className="relative">
                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-500 to-purple-500 flex items-center justify-center text-white text-xs font-bold">
                              {(ca.name || ca.username || '?').charAt(0).toUpperCase()}
                            </div>
                            <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-card" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{ca.name || ca.username}</p>
                            <p className="text-[10px] text-muted-foreground">Admin</p>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setShowDropdown(false);
                                navigate('/admin/messaging');
                              }}
                              className="p-1.5 rounded-lg hover:bg-muted/50 transition-colors text-muted-foreground hover:text-foreground"
                              title="Envoyer un message"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setShowDropdown(false);
                                if (voiceCallCtx?.groupCall) {
                                  voiceCallCtx.groupCall.createGroupCall();
                                }
                              }}
                              className="p-1.5 rounded-lg hover:bg-muted/50 transition-colors text-muted-foreground hover:text-emerald-400"
                              title="Appeler"
                            >
                              <Phone className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {onlineRestaurants.length > 0 && (
                    <div>
                      <div className={cn("px-3 pt-2.5 pb-1.5", connectedAdmins.length > 0 && "border-t border-border/30 mt-1")}>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-primary">
                          Restaurants ({onlineRestaurants.length})
                        </p>
                      </div>
                      {onlineRestaurants.map((r) => (
                        <div
                          key={`resto-${r.id}`}
                          className="flex items-center gap-3 px-3 py-2.5 hover:bg-muted/30 transition-colors"
                        >
                          <div className="relative">
                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-orange-400 flex items-center justify-center text-white text-xs font-bold">
                              {(r.name || '?').charAt(0).toUpperCase()}
                            </div>
                            <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-card" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{r.name}</p>
                            <p className="text-[10px] text-muted-foreground">Restaurant</p>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setShowDropdown(false);
                                navigate('/admin/messaging');
                              }}
                              className="p-1.5 rounded-lg hover:bg-muted/50 transition-colors text-muted-foreground hover:text-foreground"
                              title="Envoyer un message"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setShowDropdown(false);
                                if (voiceCallCtx?.voiceCall) {
                                  voiceCallCtx.voiceCall.initiateCall(r.id, r.name);
                                }
                              }}
                              className="p-1.5 rounded-lg hover:bg-muted/50 transition-colors text-muted-foreground hover:text-emerald-400"
                              title="Appeler"
                            >
                              <Phone className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {totalOnline === 0 && (
                    <p className="text-xs text-muted-foreground p-4 text-center">Personne en ligne</p>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="admin-user-section">
            <span className="admin-user-name">{admin?.name}</span>
            <button
              onClick={handleLogout}
              className="admin-logout-button"
              title="Déconnexion"
            >
              <LogOut />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};

export default AdminHeader;
