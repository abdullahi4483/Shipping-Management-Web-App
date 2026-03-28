import { ReactNode } from 'react';
import { Link, useNavigate, useLocation } from 'react-router';
import { Package, Home, Send, MapPin, CreditCard, User, HelpCircle, LogOut } from 'lucide-react';
import { Button } from '../ui/button';
import { useAuth } from '../../context/AuthContext';

interface ClientLayoutProps {
  children: ReactNode;
}

export function ClientLayout({ children }: ClientLayoutProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const navItems = [
    { path: '/client/dashboard', label: 'Dashboard', icon: Home },
    { path: '/client/ship', label: 'Ship Package', icon: Send },
    { path: '/client/track', label: 'Track', icon: MapPin },
    { path: '/client/billing', label: 'Billing', icon: CreditCard },
    { path: '/client/profile', label: 'Profile', icon: User },
    { path: '/client/support', label: 'Support', icon: HelpCircle },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top Navbar */}
      <nav className="bg-[#333366] text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link to="/client/dashboard" className="flex items-center gap-2">
              <Package className="h-8 w-8 text-[#CC0000]" />
              <span className="text-2xl font-bold">ShipExpress</span>
            </Link>
            <div className="flex items-center gap-2 sm:gap-4">
              <div className="text-right hidden sm:block">
                <div className="text-sm font-medium">{user?.name}</div>
                {user?.accountType === 'business' && (
                  <div className="text-xs text-gray-300">Balance: ${user?.balance?.toFixed(2)}</div>
                )}
              </div>
              <Button onClick={handleLogout} variant="ghost" className="text-white hover:bg-[#4444aa] px-2 sm:px-4">
                <LogOut className="h-4 w-4 sm:mr-2" />
                <span className="hidden sm:inline">Logout</span>
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Secondary Navigation */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex gap-1 overflow-x-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link key={item.path} to={item.path}>
                  <Button
                    variant="ghost"
                    className={`rounded-none border-b-2 ${
                      isActive
                        ? 'border-[#CC0000] text-[#CC0000]'
                        : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
                    }`}
                  >
                    <Icon className="h-4 w-4 mr-2" />
                    {item.label}
                  </Button>
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  );
}
