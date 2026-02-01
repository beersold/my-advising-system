import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { PageHero } from '@/components/layout/PageHero';
import { StatCard } from '@/components/layout/StatCard';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Project, PROJECT_STATUS_LABELS, APPROVAL_STATUS_LABELS, ApprovalStatus } from '@/lib/projectTypes';
import { ProjectStatusBadge } from '@/components/projects/ProjectStatusBadge';
import { ApprovalStatusBadge } from '@/components/projects/ApprovalStatusBadge';
import { ProjectDetailModal } from '@/components/projects/ProjectDetailModal';
import { format } from 'date-fns';
import { FolderOpen, Clock, CheckCircle, AlertCircle, Search, FileText } from 'lucide-react';

export default function AdvisorProjects() {
  const { user } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [approvalFilter, setApprovalFilter] = useState<string>('all');
  const [stats, setStats] = useState({ total: 0, pending: 0, needsReview: 0, completed: 0 });
  const [loading, setLoading] = useState(true);

  const fetchProjects = async () => {
    if (!user) return;
    setLoading(true);

    let query = supabase
      .from('projects')
      .select(`
        *,
        student:profiles!projects_student_id_fkey(id, full_name, student_id, department)
      `)
      .eq('advisor_id', user.id)
      .order('updated_at', { ascending: false });

    if (statusFilter !== 'all') {
      query = query.eq('status', statusFilter as any);
    }

    if (approvalFilter !== 'all') {
      query = query.eq('approval_status', approvalFilter);
    }

    const { data } = await query;

    let projectsData = (data || []) as unknown as Project[];

    // Client-side search filter
    if (search) {
      const searchLower = search.toLowerCase();
      projectsData = projectsData.filter(p => 
        p.title.toLowerCase().includes(searchLower) ||
        p.topic.toLowerCase().includes(searchLower) ||
        (p.student as any)?.full_name?.toLowerCase().includes(searchLower)
      );
    }

    setProjects(projectsData);

    // Calculate stats (from unfiltered data)
    const { data: allData } = await supabase
      .from('projects')
      .select('status, approval_status')
      .eq('advisor_id', user.id);

    const allProjects = allData || [];
    setStats({
      total: allProjects.length,
      pending: allProjects.filter(p => p.approval_status === 'pending').length,
      needsReview: allProjects.filter(p => ['in_review', 'needs_revision'].includes(p.status)).length,
      completed: allProjects.filter(p => ['approved', 'completed'].includes(p.status)).length,
    });

    setLoading(false);
  };

  useEffect(() => {
    fetchProjects();
  }, [user, statusFilter, approvalFilter, search]);

  const handleProjectClick = (project: Project) => {
    setSelectedProject(project);
    setModalOpen(true);
  };

  return (
    <DashboardLayout allowedRoles={['advisor']}>
      <PageHero
        title="Track Projects"
        subtitle="Review and evaluate student projects"
      />

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard
          title="Total Projects"
          value={stats.total}
          Icon={FolderOpen}
          iconColor="text-primary-600"
        />
        <StatCard
          title="Pending Approval"
          value={stats.pending}
          Icon={Clock}
          iconColor="text-amber-600"
        />
        <StatCard
          title="In Review"
          value={stats.needsReview}
          Icon={AlertCircle}
          iconColor="text-blue-600"
        />
        <StatCard
          title="Completed"
          value={stats.completed}
          Icon={CheckCircle}
          iconColor="text-green-600"
        />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4 mb-6">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search projects..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 rounded-xl"
          />
        </div>
        <Select value={approvalFilter} onValueChange={setApprovalFilter}>
          <SelectTrigger className="w-40 rounded-xl">
            <SelectValue placeholder="Approval" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Approvals</SelectItem>
            {Object.entries(APPROVAL_STATUS_LABELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>{label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-40 rounded-xl">
            <SelectValue placeholder="Project Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            {Object.entries(PROJECT_STATUS_LABELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>{label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Projects List */}
      <Card className="shadow-lg rounded-2xl">
        <CardContent className="p-0">
          {loading ? (
            <div className="text-center py-12 text-muted-foreground">Loading...</div>
          ) : projects.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="h-12 w-12 mx-auto text-gray-300 mb-3" />
              <p className="text-gray-500">No projects found</p>
            </div>
          ) : (
            <div className="divide-y">
              {projects.map((project) => (
                <button
                  key={project.id}
                  onClick={() => handleProjectClick(project)}
                  className="w-full text-left p-4 hover:bg-gray-50 transition-colors flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-12 h-12 rounded-xl bg-primary-100 flex items-center justify-center flex-shrink-0">
                      <FolderOpen className="h-6 w-6 text-primary-600" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-gray-900 truncate">{project.title}</p>
                      <p className="text-sm text-gray-500 truncate">
                        Student: {(project.student as any)?.full_name} ({(project.student as any)?.student_id})
                      </p>
                      <p className="text-xs text-gray-400 mt-1">
                        Last updated: {format(new Date(project.updated_at), 'd MMM yyyy HH:mm')}
                      </p>
                    </div>
                  </div>
                  <div className="flex-shrink-0 flex flex-col gap-1 items-end">
                    <ApprovalStatusBadge status={project.approval_status as ApprovalStatus} />
                    <ProjectStatusBadge status={project.status} />
                  </div>
                </button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Detail Modal */}
      <ProjectDetailModal
        project={selectedProject}
        isAdvisor={true}
        open={modalOpen}
        onOpenChange={setModalOpen}
        onUpdate={fetchProjects}
      />
    </DashboardLayout>
  );
}
