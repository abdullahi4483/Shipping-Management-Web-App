import { ReactNode } from 'react';
import { Link, useNavigate, useLocation } from 'react-router';
import { LayoutDashboard, Users, Package, DollarSign, MessageSquare, Settings, LogOut, Menu, X } from 'lucide-react';
import { Button } from '../ui/button';
import { useAuth } from '../../context/AuthContext';
import { useState } from 'react';

interface AdminLayoutProps {
  children: ReactNode;
}

export function AdminLayout({ children }: AdminLayoutProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const navItems = [
    { path: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/admin/users', label: 'Users', icon: Users },
    { path: '/admin/shipments', label: 'Shipments', icon: Package },
    { path: '/admin/billing', label: 'Billing & Revenue', icon: DollarSign },
    { path: '/admin/tickets', label: 'Support Tickets', icon: MessageSquare },
    { path: '/admin/settings', label: 'Settings', icon: Settings },
  ];

  const SidebarContent = ({ showLabels }: { showLabels: boolean }) => (
    <>
      <div className="p-4 border-b border-gray-700">
        <div className="flex items-center justify-between">
          {showLabels && (
            <div className="flex items-center gap-2">
              <Package className="h-8 w-8 text-[#22c55e]" />
              <span className="text-xl font-bold">ShipExpress</span>
            </div>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSidebarOpen(!sidebarOpen);
              setMobileSidebarOpen(false);
            }}
            className="text-white hover:bg-gray-700"
          >
            {mobileSidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
        {showLabels && (
          <div className="mt-3 text-sm text-gray-400">Admin Portal</div>
        )}
      </div>

      <nav className="flex-1 p-4 space-y-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          return (
            <Link key={item.path} to={item.path} onClick={() => setMobileSidebarOpen(false)}>
              <div
                className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                  isActive
                    ? 'bg-[#22c55e] text-white'
                    : 'text-gray-300 hover:bg-gray-700'
                }`}
              >
                <Icon className="h-5 w-5 flex-shrink-0" />
                {showLabels && <span>{item.label}</span>}
              </div>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-gray-700">
        {showLabels && (
          <div className="mb-3 px-3">
            <div className="text-sm font-medium">{user?.name}</div>
            <div className="text-xs text-gray-400">{user?.email}</div>
          </div>
        )}
        <Button
          onClick={handleLogout}
          variant="ghost"
          className="w-full text-white hover:bg-gray-700 justify-start"
        >
          <LogOut className="h-5 w-5 mr-3" />
          {showLabels && 'Logout'}
        </Button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-gray-100 flex">
      {/* Mobile overlay */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      {/* Mobile Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#1e293b] text-white flex flex-col transition-transform duration-300 lg:hidden ${
          mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <SidebarContent showLabels={true} />
      </aside>

      {/* Desktop Sidebar */}
      <aside className={`hidden lg:flex bg-[#1e293b] text-white ${sidebarOpen ? 'w-64' : 'w-20'} transition-all duration-300 flex-col`}>
        <SidebarContent showLabels={sidebarOpen} />
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto min-w-0">
        {/* Mobile top bar */}
        <div className="lg:hidden bg-[#1e293b] text-white px-4 py-3 flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setMobileSidebarOpen(true)}
            className="text-white hover:bg-gray-700 p-1"
          >
            <Menu className="h-5 w-5" />
          </Button>
          <Package className="h-6 w-6 text-[#22c55e]" />
          <span className="text-lg font-bold">ShipExpress Admin</span>
        </div>
        <div className="p-4 sm:p-6 lg:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
