import { useState, useCallback, createContext, useContext } from 'react';
import { Outlet } from 'react-router-dom';
import AdminSidebar from './AdminSidebar';
import AdminHeader from './AdminHeader';
import { cn } from '../../utils/cn';
import '../../pages/admin/admin.css';

const AdminLayoutContext = createContext({
  setPageTitle: () => {},
  setRefreshHandler: () => {},
});

export const useAdminLayout = () => useContext(AdminLayoutContext);

const AdminLayout = () => {
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('admin-sidebar-collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pageTitle, setPageTitle] = useState('Dashboard');
  const [refreshHandler, setRefreshHandler] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const handleToggle = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('admin-sidebar-collapsed', String(next));
      } catch {}
      return next;
    });
  }, []);

  const handleRefresh = useCallback(async () => {
    if (!refreshHandler) return;
    setRefreshing(true);
    try {
      await refreshHandler();
    } finally {
      setRefreshing(false);
    }
  }, [refreshHandler]);

  return (
    <AdminLayoutContext.Provider value={{ setPageTitle, setRefreshHandler }}>
      <div className="admin-layout min-h-screen bg-[#09090b] text-[#fafafa] font-['Outfit',system-ui,-apple-system,sans-serif]">
        {/* Subtle radial glow */}
        <div
          className="fixed inset-0 pointer-events-none z-0"
          style={{
            background:
              'radial-gradient(ellipse at 20% 0%, rgba(249,115,22,0.04) 0%, transparent 50%), radial-gradient(ellipse at 80% 100%, rgba(251,191,36,0.03) 0%, transparent 50%)',
          }}
        />

        <AdminSidebar
          collapsed={collapsed}
          onToggle={handleToggle}
          mobileOpen={mobileOpen}
          onMobileClose={() => setMobileOpen(false)}
        />

        <div
          className={cn(
            'relative z-[1] transition-[margin-left] duration-300 ease-[cubic-bezier(0.4,0,0.2,1)]',
            collapsed ? 'lg:ml-[72px]' : 'lg:ml-[240px]'
          )}
        >
          <AdminHeader
            pageTitle={pageTitle}
            onRefresh={refreshHandler ? handleRefresh : null}
            refreshing={refreshing}
            onMobileMenuOpen={() => setMobileOpen(true)}
          />
          <main className="admin-main">
            <Outlet />
          </main>
        </div>
      </div>
    </AdminLayoutContext.Provider>
  );
};

export default AdminLayout;
