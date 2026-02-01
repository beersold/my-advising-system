import { ReactNode, useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { TopNavbar } from './TopNavbar';
import { supabase } from '@/integrations/supabase/client';
import { Notification } from '@/lib/types';

interface DashboardLayoutProps {
  children: ReactNode;
  allowedRoles?: ('student' | 'advisor' | 'admin')[];
}

export function DashboardLayout({ children, allowedRoles }: DashboardLayoutProps) {
  const { user, profile, loading } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [notificationsLoading, setNotificationsLoading] = useState(false);

  const fetchNotifications = async () => {
    if (!user) return;
    setNotificationsLoading(true);
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50);
    
    setNotifications((data || []) as Notification[]);
    setNotificationsLoading(false);
  };

  useEffect(() => {
    if (user) {
      fetchNotifications();
      // Auto-refresh every 30 seconds
      const interval = setInterval(fetchNotifications, 30000);
      return () => clearInterval(interval);
    }
  }, [user]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center animate-pulse">
            <span className="text-primary font-bold text-xl">A</span>
          </div>
          <div className="animate-spin rounded-full h-6 w-6 border-2 border-primary border-t-transparent"></div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!profile?.role) {
    return <Navigate to="/setup-profile" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(profile.role)) {
    // Redirect to appropriate dashboard
    switch (profile.role) {
      case 'student':
        return <Navigate to="/student/dashboard" replace />;
      case 'advisor':
        return <Navigate to="/advisor/dashboard" replace />;
      case 'admin':
        return <Navigate to="/admin/dashboard" replace />;
      default:
        return <Navigate to="/" replace />;
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <TopNavbar 
        notifications={notifications}
        onRefreshNotifications={fetchNotifications}
        notificationsLoading={notificationsLoading}
        onMarkAsRead={async (id) => {
          await supabase
            .from('notifications')
            .update({ is_read: true })
            .eq('id', id);
          fetchNotifications();
        }}
        onMarkAllAsRead={async () => {
          if (!user) return;
          await supabase
            .from('notifications')
            .update({ is_read: true })
            .eq('user_id', user.id)
            .eq('is_read', false);
          fetchNotifications();
        }}
      />
      <main className="pt-[72px]">
        <div className="max-w-7xl mx-auto p-6">
          {children}
        </div>
      </main>
    </div>
  );
}
