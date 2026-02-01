import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { PageHero } from '@/components/layout/PageHero';
import { StatCard } from '@/components/layout/StatCard';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Booking } from '@/lib/types';
import { Calendar, Clock, AlertCircle, ArrowRight, CheckCircle, XCircle } from 'lucide-react';
import { format } from 'date-fns';

export default function AdvisorDashboard() {
  const { user, profile } = useAuth();
  const [pendingBookings, setPendingBookings] = useState<Booking[]>([]);
  const [todayBookings, setTodayBookings] = useState<Booking[]>([]);
  const [stats, setStats] = useState({ pending: 0, todayCount: 0, weekCount: 0, cancelled: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;

      const today = new Date().toISOString().split('T')[0];
      const weekFromNow = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

      // Fetch pending bookings
      const { data: pending } = await supabase
        .from('bookings')
        .select(`
          *,
          student:profiles!bookings_student_id_fkey(id, full_name, student_id, department)
        `)
        .eq('advisor_id', user.id)
        .eq('status', 'pending')
        .order('date', { ascending: true })
        .limit(5);

      setPendingBookings((pending || []) as unknown as Booking[]);

      // Fetch today's approved bookings
      const { data: todayData } = await supabase
        .from('bookings')
        .select(`
          *,
          student:profiles!bookings_student_id_fkey(id, full_name, student_id, department)
        `)
        .eq('advisor_id', user.id)
        .eq('date', today)
        .eq('status', 'approved')
        .order('start_time', { ascending: true });

      setTodayBookings((todayData || []) as unknown as Booking[]);

      // Fetch stats
      const { count: pendingCount } = await supabase
        .from('bookings')
        .select('*', { count: 'exact', head: true })
        .eq('advisor_id', user.id)
        .eq('status', 'pending');

      const { count: todayCount } = await supabase
        .from('bookings')
        .select('*', { count: 'exact', head: true })
        .eq('advisor_id', user.id)
        .eq('date', today)
        .eq('status', 'approved');

      const { count: weekCount } = await supabase
        .from('bookings')
        .select('*', { count: 'exact', head: true })
        .eq('advisor_id', user.id)
        .gte('date', today)
        .lte('date', weekFromNow)
        .eq('status', 'approved');

      const { count: cancelledCount } = await supabase
        .from('bookings')
        .select('*', { count: 'exact', head: true })
        .eq('advisor_id', user.id)
        .eq('status', 'cancelled');

      setStats({
        pending: pendingCount || 0,
        todayCount: todayCount || 0,
        weekCount: weekCount || 0,
        cancelled: cancelledCount || 0,
      });

      setLoading(false);
    };

    fetchData();
  }, [user]);

  return (
    <DashboardLayout allowedRoles={['advisor']}>
      <PageHero 
        title="Manage Appointments" 
        subtitle={`Hello ${profile?.advisor_title || ''} ${profile?.full_name || 'Advisor'}, manage your bookings and schedule here`}
      />

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8 -mt-6 relative z-10">
        <StatCard
          icon={<Clock className="h-6 w-6" />}
          value={stats.todayCount}
          label="Today's Queue"
          iconClassName="bg-primary/10 text-primary"
        />
        <StatCard
          icon={<AlertCircle className="h-6 w-6" />}
          value={stats.pending}
          label="Pending"
          iconClassName="bg-amber-100 text-amber-600"
        />
        <StatCard
          icon={<CheckCircle className="h-6 w-6" />}
          value={stats.weekCount}
          label="Confirmed (This Week)"
          iconClassName="bg-emerald-100 text-emerald-600"
        />
        <StatCard
          icon={<XCircle className="h-6 w-6" />}
          value={stats.cancelled}
          label="Cancelled/No-show"
          iconClassName="bg-gray-100 text-gray-600"
        />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Pending Requests */}
        <Card className="rounded-2xl shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-xl">Pending Requests</CardTitle>
            <Link to="/advisor/bookings">
              <Button variant="ghost" size="sm" className="gap-1">
                View All <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8 text-muted-foreground">Loading...</div>
            ) : pendingBookings.length === 0 ? (
              <div className="text-center py-8">
                <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <CheckCircle className="h-6 w-6 text-emerald-600" />
                </div>
                <p className="text-muted-foreground">No pending requests</p>
              </div>
            ) : (
              <div className="space-y-3">
                {pendingBookings.map((booking) => (
                  <Link
                    key={booking.id}
                    to={`/bookings/${booking.id}`}
                    className="list-row-card block accent-strip-pending"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-semibold text-foreground">{booking.topic}</p>
                        <p className="text-sm text-muted-foreground">
                          {(booking.student as any)?.full_name} ({(booking.student as any)?.student_id})
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {format(new Date(booking.date), 'MMM d')} • {booking.start_time.slice(0, 5)}
                        </p>
                      </div>
                      <StatusBadge status={booking.status} />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Today's Schedule */}
        <Card className="rounded-2xl shadow-sm">
          <CardHeader>
            <CardTitle className="text-xl">Today's Schedule</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8 text-muted-foreground">Loading...</div>
            ) : todayBookings.length === 0 ? (
              <div className="text-center py-8">
                <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center mx-auto mb-3">
                  <Calendar className="h-6 w-6 text-muted-foreground" />
                </div>
                <p className="text-muted-foreground">No appointments today</p>
              </div>
            ) : (
              <div className="space-y-3">
                {todayBookings.map((booking) => (
                  <Link
                    key={booking.id}
                    to={`/bookings/${booking.id}`}
                    className="list-row-card block"
                  >
                    <div className="flex items-center gap-4">
                      <div className="text-center bg-primary/10 rounded-xl px-3 py-2 min-w-[60px]">
                        <p className="text-sm font-bold text-primary">{booking.start_time.slice(0, 5)}</p>
                      </div>
                      <div className="flex-1">
                        <p className="font-semibold text-foreground">{booking.topic}</p>
                        <p className="text-sm text-muted-foreground">
                          {(booking.student as any)?.full_name}
                        </p>
                      </div>
                      <span className="text-xs px-2 py-1 rounded-full bg-muted text-muted-foreground capitalize">
                        {booking.mode === 'online' ? 'Online' : 'Onsite'}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
