import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Booking, STATUS_LABELS } from '@/lib/types';
import { format } from 'date-fns';
import { Search, ChevronLeft, ChevronRight } from 'lucide-react';

export default function AdminBookings() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const pageSize = 10;

  useEffect(() => {
    const fetchBookings = async () => {
      setLoading(true);

      let query = supabase
        .from('bookings')
        .select(`
          *,
          student:profiles!bookings_student_id_fkey(id, full_name, student_id),
          advisor:profiles!bookings_advisor_id_fkey(id, full_name, advisor_title)
        `, { count: 'exact' })
        .order('created_at', { ascending: false })
        .range((page - 1) * pageSize, page * pageSize - 1);

      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter as any);
      }

      const { data, count } = await query;
      
      // Client-side filter for search (topic)
      let filtered = (data || []) as unknown as Booking[];
      if (search) {
        const searchLower = search.toLowerCase();
        filtered = filtered.filter(b => 
          b.topic.toLowerCase().includes(searchLower) ||
          (b.student as any)?.full_name?.toLowerCase().includes(searchLower) ||
          (b.advisor as any)?.full_name?.toLowerCase().includes(searchLower)
        );
      }

      setBookings(filtered);
      setTotalCount(count || 0);
      setLoading(false);
    };

    fetchBookings();
  }, [search, statusFilter, page]);

  const totalPages = Math.ceil(totalCount / pageSize);

  return (
    <DashboardLayout allowedRoles={['admin']}>
      <div className="page-header">
        <h1 className="page-title">All Bookings</h1>
        <p className="page-description">View all bookings across the system</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4 mb-6">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by topic or name..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="pl-10"
          />
        </div>
        <Select value={statusFilter} onValueChange={(val) => { setStatusFilter(val); setPage(1); }}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="All Statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>{label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Bookings List */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="text-center py-12 text-muted-foreground">Loading...</div>
          ) : bookings.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">No bookings found</div>
          ) : (
            <div className="divide-y">
              {bookings.map((booking) => (
                <Link
                  key={booking.id}
                  to={`/bookings/${booking.id}`}
                  className="block p-4 hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-medium">{booking.topic}</p>
                      <p className="text-sm text-muted-foreground">
                        {(booking.student as any)?.full_name} → {(booking.advisor as any)?.advisor_title} {(booking.advisor as any)?.full_name}
                      </p>
                      <p className="text-sm text-muted-foreground mt-1">
                        {format(new Date(booking.date), 'MMM d, yyyy')} • {booking.start_time.slice(0, 5)} - {booking.end_time.slice(0, 5)}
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

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-6">
          <Button
            variant="outline"
            size="icon"
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {page} of {totalPages}
          </span>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}
    </DashboardLayout>
  );
}
