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
import { Calendar, Clock, Users, Plus, ArrowRight } from 'lucide-react';
import { format } from 'date-fns';

export default function StudentDashboard() {
  const { user, profile } = useAuth();
  const [upcomingBookings, setUpcomingBookings] = useState<Booking[]>([]);
  const [stats, setStats] = useState({ pending: 0, approved: 0, total: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;

      // Fetch upcoming bookings
      const today = new Date().toISOString().split('T')[0];
      const { data: bookings } = await supabase
        .from('bookings')
        .select(`
          *,
          advisor:profiles!bookings_advisor_id_fkey(id, full_name, department, advisor_title)
        `)
        .eq('student_id', user.id)
        .gte('date', today)
        .in('status', ['pending', 'approved', 'reschedule_proposed'])
        .order('date', { ascending: true })
        .limit(5);

      setUpcomingBookings((bookings || []) as unknown as Booking[]);

      // Fetch stats
      const { count: pendingCount } = await supabase
        .from('bookings')
        .select('*', { count: 'exact', head: true })
        .eq('student_id', user.id)
        .eq('status', 'pending');

      const { count: approvedCount } = await supabase
        .from('bookings')
        .select('*', { count: 'exact', head: true })
        .eq('student_id', user.id)
        .eq('status', 'approved');

      const { count: totalCount } = await supabase
        .from('bookings')
        .select('*', { count: 'exact', head: true })
        .eq('student_id', user.id);

      setStats({
        pending: pendingCount || 0,
        approved: approvedCount || 0,
        total: totalCount || 0,
      });

      setLoading(false);
    };

    fetchData();
  }, [user]);

  return (
    <DashboardLayout allowedRoles={['student']}>
      <PageHero 
        title="Welcome!" 
        subtitle={`Hello ${profile?.full_name || 'Student'}, track and manage your appointments here`}
      />

      {/* Welcome Card */}
      <Card className="rounded-2xl shadow-lg -mt-6 relative z-10 mb-8">
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold mb-1">Ready to book an advisor?</h2>
              <p className="text-muted-foreground">Find an advisor and schedule your appointment</p>
            </div>
            <Link to="/advisors">
              <Button size="lg" className="rounded-full">
                <Plus className="h-4 w-4 mr-2" />
                Book New Appointment
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid md:grid-cols-3 gap-4 mb-8">
        <StatCard
          icon={<Clock className="h-6 w-6" />}
          value={stats.pending}
          label="Pending"
          iconClassName="bg-amber-100 text-amber-600"
        />
        <StatCard
          icon={<Calendar className="h-6 w-6" />}
          value={stats.approved}
          label="Approved"
          iconClassName="bg-emerald-100 text-emerald-600"
        />
        <StatCard
          icon={<Users className="h-6 w-6" />}
          value={stats.total}
          label="Total Appointments"
          iconClassName="bg-primary/10 text-primary"
        />
      </div>

      {/* Upcoming Bookings */}
      <Card className="rounded-2xl shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-xl">Upcoming Appointments</CardTitle>
          <Link to="/student/bookings">
            <Button variant="ghost" size="sm" className="gap-1">
              View All <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">Loading...</div>
          ) : upcomingBookings.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                <Calendar className="h-8 w-8 text-muted-foreground" />
              </div>
              <p className="text-muted-foreground mb-4">No appointments yet</p>
              <Link to="/advisors">
                <Button variant="outline" className="rounded-full">Find Advisor</Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {upcomingBookings.map((booking) => (
                <Link
                  key={booking.id}
                  to={`/bookings/${booking.id}`}
                  className={`list-row-card block accent-strip-${booking.status}`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-semibold text-foreground">{booking.topic}</p>
                      <p className="text-sm text-muted-foreground">
                        with {(booking.advisor as any)?.advisor_title} {(booking.advisor as any)?.full_name}
                      </p>
                      <p className="text-sm text-muted-foreground mt-1">
                        {format(new Date(booking.date), 'EEEE, MMMM d, yyyy')} • {booking.start_time.slice(0, 5)} - {booking.end_time.slice(0, 5)}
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
    </DashboardLayout>
  );
}
