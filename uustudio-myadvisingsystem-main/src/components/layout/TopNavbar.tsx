import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { NotificationsPopover } from '@/components/notifications/NotificationsPopover';
import { Notification } from '@/lib/types';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { 
  Home, 
  Bell, 
  Calendar, 
  FolderOpen, 
  Settings, 
  LogOut, 
  Menu, 
  X, 
  User,
  RefreshCw,
  ChevronDown
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface TopNavbarProps {
  notifications: Notification[];
  onRefreshNotifications: () => void;
  notificationsLoading: boolean;
  onMarkAsRead: (id: string) => Promise<void>;
  onMarkAllAsRead?: () => Promise<void>;
}

export function TopNavbar({ 
  notifications, 
  onRefreshNotifications, 
  notificationsLoading,
  onMarkAsRead,
  onMarkAllAsRead
}: TopNavbarProps) {
  const { profile, signOut } = useAuth();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const getNavItems = () => {
    const baseItems = [
      { title: 'Dashboard', url: getHomeUrl(), icon: Home },
    ];

    if (profile?.role === 'student') {
      return [
        ...baseItems,
        { title: 'Find Advisor', url: '/advisors', icon: User },
        { title: 'Appointments', url: '/student/bookings', icon: Calendar },
        { title: 'My Projects', url: '/student/projects', icon: FolderOpen },
        { title: 'Profile', url: '/profile', icon: User },
      ];
    } else if (profile?.role === 'advisor') {
      return [
        ...baseItems,
        { title: 'Availability', url: '/advisor/availability', icon: Calendar },
        { title: 'Manage Queue', url: '/advisor/bookings', icon: FolderOpen },
        { title: 'Project Tracking', url: '/advisor/projects', icon: FolderOpen },
        { title: 'Profile', url: '/profile', icon: User },
      ];
    } else if (profile?.role === 'admin') {
      return [
        ...baseItems,
        { title: 'Manage Users', url: '/admin/users', icon: User },
        { title: 'All Bookings', url: '/admin/bookings', icon: Calendar },
        { title: 'All Projects', url: '/admin/projects', icon: FolderOpen },
      ];
    }
    return baseItems;
  };

  const getHomeUrl = () => {
    switch (profile?.role) {
      case 'student': return '/student/dashboard';
      case 'advisor': return '/advisor/dashboard';
      case 'admin': return '/admin/dashboard';
      default: return '/';
    }
  };

  const getRoleLabel = () => {
    switch (profile?.role) {
      case 'student': return 'Student';
      case 'advisor': return 'Advisor';
      case 'admin': return 'Admin';
      default: return '';
    }
  };

  const navItems = getNavItems();
  const isActive = (url: string) => location.pathname === url;

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 hero-gradient">
      <div className="glass border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-[72px]">
            {/* Logo */}
            <Link to={getHomeUrl()} className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                <span className="text-white font-bold text-lg">A</span>
              </div>
              <span className="text-white font-semibold text-lg hidden sm:block">
                Advisor Appointment System
              </span>
            </Link>

            {/* Desktop Navigation */}
            <div className="hidden lg:flex items-center gap-1">
              <div className="flex items-center bg-white/10 rounded-full p-1">
                {navItems.map((item) => (
                  <Link
                    key={item.url}
                    to={item.url}
                    className={cn(
                      'nav-pill flex items-center gap-2',
                      isActive(item.url) ? 'nav-pill-active' : 'nav-pill-inactive'
                    )}
                  >
                    <item.icon className="h-4 w-4" />
                    <span>{item.title}</span>
                  </Link>
                ))}
              </div>
            </div>

            {/* Right side actions */}
            <div className="flex items-center gap-3">
              {/* Refresh */}
              <Button
                variant="ghost"
                size="icon"
                onClick={onRefreshNotifications}
                disabled={notificationsLoading}
                className="text-white/80 hover:text-white hover:bg-white/10"
              >
                <RefreshCw className={cn("h-4 w-4", notificationsLoading && "animate-spin")} />
              </Button>

              {/* Notifications */}
              <NotificationsPopover
                notifications={notifications}
                onRefresh={onRefreshNotifications}
                onMarkAsRead={onMarkAsRead}
                onMarkAllAsRead={onMarkAllAsRead}
              />

              {/* User Menu */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button 
                    variant="ghost" 
                    className="hidden sm:flex items-center gap-2 text-white/90 hover:text-white hover:bg-white/10 rounded-full pl-3 pr-2"
                  >
                    <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                      <User className="h-4 w-4" />
                    </div>
                    <div className="text-left">
                      <p className="text-sm font-medium">{profile?.full_name || 'User'}</p>
                      <p className="text-xs text-white/70">{getRoleLabel()}</p>
                    </div>
                    <ChevronDown className="h-4 w-4 text-white/60" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem asChild>
                    <Link to="/profile" className="flex items-center gap-2">
                      <User className="h-4 w-4" />
                      Profile
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={signOut} className="text-destructive">
                    <LogOut className="h-4 w-4 mr-2" />
                    Logout
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              {/* Mobile menu button */}
              <Button
                variant="ghost"
                size="icon"
                className="lg:hidden text-white hover:bg-white/10"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              >
                {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </Button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-white/10 bg-primary-900/95 backdrop-blur-lg">
            <div className="px-4 py-4 space-y-2">
              {navItems.map((item) => (
                <Link
                  key={item.url}
                  to={item.url}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    'flex items-center gap-3 px-4 py-3 rounded-xl transition-colors',
                    isActive(item.url) 
                      ? 'bg-white/20 text-white' 
                      : 'text-white/80 hover:bg-white/10 hover:text-white'
                  )}
                >
                  <item.icon className="h-5 w-5" />
                  <span>{item.title}</span>
                </Link>
              ))}
              <div className="pt-4 border-t border-white/10">
                <button
                  onClick={() => {
                    signOut();
                    setMobileMenuOpen(false);
                  }}
                  className="flex items-center gap-3 px-4 py-3 rounded-xl text-white/80 hover:bg-white/10 hover:text-white w-full"
                >
                  <LogOut className="h-5 w-5" />
                  <span>Logout</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
