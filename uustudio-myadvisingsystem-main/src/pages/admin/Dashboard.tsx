import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { PageHero } from '@/components/layout/PageHero';
import { StatCard } from '@/components/layout/StatCard';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, Calendar, UserCheck, ArrowRight } from 'lucide-react';

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalStudents: 0,
    totalAdvisors: 0,
    totalBookings: 0,
    pendingBookings: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      const { count: totalUsers } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true });

      const { count: totalStudents } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .eq('role', 'student');

      const { count: totalAdvisors } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .eq('role', 'advisor');

      const { count: totalBookings } = await supabase
        .from('bookings')
        .select('*', { count: 'exact', head: true });

      const { count: pendingBookings } = await supabase
        .from('bookings')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'pending');

      setStats({
        totalUsers: totalUsers || 0,
        totalStudents: totalStudents || 0,
        totalAdvisors: totalAdvisors || 0,
        totalBookings: totalBookings || 0,
        pendingBookings: pendingBookings || 0,
      });
      setLoading(false);
    };

    fetchStats();
  }, []);

  return (
    <DashboardLayout allowedRoles={['admin']}>
      <PageHero 
        title="Admin Dashboard" 
        subtitle="Overview and management of the entire appointment system"
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8 -mt-6 relative z-10">
        <StatCard icon={<Users className="h-6 w-6" />} value={stats.totalUsers} label="Total Users" iconClassName="bg-primary/10 text-primary" />
        <StatCard icon={<Users className="h-6 w-6" />} value={stats.totalStudents} label="Students" iconClassName="bg-blue-100 text-blue-600" />
        <StatCard icon={<UserCheck className="h-6 w-6" />} value={stats.totalAdvisors} label="Advisors" iconClassName="bg-emerald-100 text-emerald-600" />
        <StatCard icon={<Calendar className="h-6 w-6" />} value={stats.totalBookings} label="Total Bookings" iconClassName="bg-amber-100 text-amber-600" />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Link to="/admin/users">
          <Card className="rounded-2xl shadow-sm card-hover cursor-pointer">
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Users className="h-5 w-5 text-primary" />
                </div>
                Manage Users
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground mb-4">View and manage all users, change roles, suspend accounts</p>
              <div className="flex items-center text-primary font-medium">Go to Management <ArrowRight className="h-4 w-4 ml-1" /></div>
            </CardContent>
          </Card>
        </Link>
        <Link to="/admin/bookings">
          <Card className="rounded-2xl shadow-sm card-hover cursor-pointer">
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center">
                  <Calendar className="h-5 w-5 text-amber-600" />
                </div>
                Manage Bookings
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground mb-4">View all bookings in the system ({stats.pendingBookings} pending)</p>
              <div className="flex items-center text-primary font-medium">Go to Management <ArrowRight className="h-4 w-4 ml-1" /></div>
            </CardContent>
          </Card>
        </Link>
      </div>
    </DashboardLayout>
  );
}
