import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Profile, AppRole } from '@/lib/types';
import { Search, ChevronLeft, ChevronRight, UserCog, Users, UserCheck, Shield } from 'lucide-react';
import { toast } from 'sonner';
import { UserProfileModal } from '@/components/admin/UserProfileModal';
import { StatCard } from '@/components/layout/StatCard';

export default function AdminUsers() {
  const [users, setUsers] = useState<Profile[]>([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [stats, setStats] = useState({ total: 0, students: 0, advisors: 0, admins: 0 });
  const pageSize = 10;

  const fetchUsers = async () => {
    setLoading(true);

    let query = supabase
      .from('profiles')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range((page - 1) * pageSize, page * pageSize - 1);

    if (search) {
      query = query.or(`full_name.ilike.%${search}%,email.ilike.%${search}%`);
    }

    if (roleFilter !== 'all') {
      query = query.eq('role', roleFilter as any);
    }

    const { data, count } = await query;
    setUsers((data || []) as Profile[]);
    setTotalCount(count || 0);
    setLoading(false);
  };

  const fetchStats = async () => {
    const { data } = await supabase.from('profiles').select('role');
    const profiles = data || [];
    setStats({
      total: profiles.length,
      students: profiles.filter(p => p.role === 'student').length,
      advisors: profiles.filter(p => p.role === 'advisor').length,
      admins: profiles.filter(p => p.role === 'admin').length,
    });
  };

  useEffect(() => {
    fetchUsers();
  }, [search, roleFilter, page]);

  useEffect(() => {
    fetchStats();
  }, []);

  const handleOpenProfile = (userId: string) => {
    setSelectedUserId(userId);
    setModalOpen(true);
  };

  const handleModalClose = () => {
    setModalOpen(false);
    setSelectedUserId(null);
  };

  const handleUpdate = () => {
    fetchUsers();
    fetchStats();
  };

  const totalPages = Math.ceil(totalCount / pageSize);

  const getRoleBadge = (role: AppRole | null) => {
    switch (role) {
      case 'admin':
        return <Badge className="bg-purple-100 text-purple-700">Admin</Badge>;
      case 'advisor':
        return <Badge className="bg-blue-100 text-blue-700">Advisor</Badge>;
      case 'student':
        return <Badge className="bg-green-100 text-green-700">Student</Badge>;
      default:
        return <Badge variant="outline">Unknown</Badge>;
    }
  };

  return (
    <DashboardLayout allowedRoles={['admin']}>
      <div className="page-header">
        <h1 className="page-title">Manage Users</h1>
        <p className="page-description">View and manage all system users</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard
          title="Total Users"
          value={stats.total}
          Icon={Users}
          iconColor="text-primary-600"
        />
        <StatCard
          title="Students"
          value={stats.students}
          Icon={UserCheck}
          iconColor="text-green-600"
        />
        <StatCard
          title="Advisors"
          value={stats.advisors}
          Icon={UserCog}
          iconColor="text-blue-600"
        />
        <StatCard
          title="Admins"
          value={stats.admins}
          Icon={Shield}
          iconColor="text-purple-600"
        />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4 mb-6">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="pl-10"
          />
        </div>
        <Select value={roleFilter} onValueChange={(val) => { setRoleFilter(val); setPage(1); }}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="All Roles" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Roles</SelectItem>
            <SelectItem value="student">Student</SelectItem>
            <SelectItem value="advisor">Advisor</SelectItem>
            <SelectItem value="admin">Admin</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Users List */}
      <Card className="shadow-lg rounded-2xl">
        <CardContent className="p-0">
          {loading ? (
            <div className="text-center py-12 text-muted-foreground">Loading...</div>
          ) : users.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">No users found</div>
          ) : (
            <div className="divide-y">
              {users.map((user) => (
                <div key={user.id} className="p-4 flex items-center justify-between gap-4 hover:bg-gray-50 transition-colors">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium truncate">{user.full_name || 'No name'}</p>
                      {getRoleBadge(user.role)}
                      {user.is_suspended && (
                        <Badge variant="destructive">Suspended</Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground truncate">{user.email}</p>
                    <p className="text-xs text-muted-foreground">
                      {user.department} {user.student_id ? `• ID: ${user.student_id}` : ''}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleOpenProfile(user.id)}
                    className="flex items-center gap-2"
                  >
                    <UserCog className="h-4 w-4" />
                    View / Edit
                  </Button>
                </div>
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

      {/* User Profile Modal */}
      <UserProfileModal
        userId={selectedUserId}
        open={modalOpen}
        onOpenChange={(open) => {
          if (!open) handleModalClose();
        }}
        onUpdate={handleUpdate}
      />
    </DashboardLayout>
  );
}
