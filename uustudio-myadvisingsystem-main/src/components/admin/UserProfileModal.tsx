import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Profile, AppRole } from '@/lib/types';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Loader2, Save, KeyRound, History, User, Shield } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

interface AuditLog {
  id: string;
  admin_id: string;
  action_type: string;
  old_value: any;
  new_value: any;
  description: string;
  created_at: string;
  admin?: { full_name: string };
}

interface UserProfileModalProps {
  userId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdate: () => void;
}

export function UserProfileModal({ userId, open, onOpenChange, onUpdate }: UserProfileModalProps) {
  const { user: currentUser } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  
  // Form state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [studentId, setStudentId] = useState('');
  const [department, setDepartment] = useState('');
  const [role, setRole] = useState<AppRole>('student');
  const [isSuspended, setIsSuspended] = useState(false);
  
  // Password reset state
  const [showPasswordSection, setShowPasswordSection] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [forceReset, setForceReset] = useState(true);
  const [tempPassword, setTempPassword] = useState<string | null>(null);

  useEffect(() => {
    if (userId && open) {
      fetchProfile();
      fetchAuditLogs();
    }
  }, [userId, open]);

  const fetchProfile = async () => {
    if (!userId) return;
    setLoading(true);

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) {
      toast.error('Failed to load profile');
      setLoading(false);
      return;
    }

    const profileData = data as Profile;
    setProfile(profileData);
    setFullName(profileData.full_name || '');
    setEmail(profileData.email || '');
    setStudentId(profileData.student_id || '');
    setDepartment(profileData.department || '');
    setRole(profileData.role || 'student');
    setIsSuspended(profileData.is_suspended || false);
    setLoading(false);
  };

  const fetchAuditLogs = async () => {
    if (!userId) return;

    const { data } = await supabase
      .from('admin_audit_logs')
      .select(`
        *,
        admin:profiles!admin_audit_logs_admin_id_fkey(full_name)
      `)
      .eq('target_user_id', userId)
      .order('created_at', { ascending: false })
      .limit(50);

    setAuditLogs((data || []) as unknown as AuditLog[]);
  };

  const logAdminAction = async (actionType: string, oldValue: any, newValue: any, description: string) => {
    if (!currentUser || !userId) return;

    await supabase.from('admin_audit_logs').insert({
      admin_id: currentUser.id,
      target_user_id: userId,
      action_type: actionType,
      old_value: oldValue,
      new_value: newValue,
      description: description,
    });
  };

  const handleSaveProfile = async () => {
    if (!userId || !profile) return;
    setSaving(true);

    const oldValues = {
      full_name: profile.full_name,
      email: profile.email,
      student_id: profile.student_id,
      department: profile.department,
      role: profile.role,
      is_suspended: profile.is_suspended,
    };

    const newValues = {
      full_name: fullName,
      email: email,
      student_id: studentId || null,
      department: department || null,
      role: role,
      is_suspended: isSuspended,
    };

    // Update profile
    const { error } = await supabase
      .from('profiles')
      .update(newValues)
      .eq('id', userId);

    if (error) {
      toast.error('Failed to save profile: ' + error.message);
      setSaving(false);
      return;
    }

    // Update user_roles table if role changed
    if (oldValues.role !== role) {
      await supabase.from('user_roles').delete().eq('user_id', userId);
      await supabase.from('user_roles').insert({ user_id: userId, role: role });
    }

    // Log the action
    const changedFields: string[] = [];
    if (oldValues.full_name !== newValues.full_name) changedFields.push('name');
    if (oldValues.email !== newValues.email) changedFields.push('email');
    if (oldValues.student_id !== newValues.student_id) changedFields.push('student ID');
    if (oldValues.department !== newValues.department) changedFields.push('department');
    if (oldValues.role !== newValues.role) changedFields.push('role');
    if (oldValues.is_suspended !== newValues.is_suspended) changedFields.push('suspension status');

    if (changedFields.length > 0) {
      await logAdminAction(
        'profile_update',
        oldValues,
        newValues,
        `Updated: ${changedFields.join(', ')}`
      );
    }

    toast.success('Profile saved successfully ✅');
    fetchAuditLogs();
    onUpdate();
    setSaving(false);
  };

  const handleResetPassword = async (generateTemp: boolean) => {
    if (!userId) return;
    setResetting(true);
    setTempPassword(null);

    try {
      const response = await supabase.functions.invoke('admin-reset-password', {
        body: {
          targetUserId: userId,
          newPassword: generateTemp ? undefined : newPassword,
          generateTemp: generateTemp,
          forceReset: forceReset,
        },
      });

      if (response.error) {
        throw new Error(response.error.message);
      }

      const data = response.data;
      
      if (data.tempPassword) {
        setTempPassword(data.tempPassword);
        toast.success('Temporary password generated');
      } else {
        toast.success('Password updated successfully ✅');
        setNewPassword('');
        setShowPasswordSection(false);
      }

      fetchAuditLogs();
    } catch (error: any) {
      toast.error('Failed to reset password: ' + error.message);
    } finally {
      setResetting(false);
    }
  };

  const getActionBadgeColor = (actionType: string) => {
    switch (actionType) {
      case 'password_reset':
        return 'bg-orange-100 text-orange-700';
      case 'profile_update':
        return 'bg-blue-100 text-blue-700';
      case 'role_change':
        return 'bg-purple-100 text-purple-700';
      case 'suspension':
        return 'bg-red-100 text-red-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  if (!userId) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            User Profile Management
          </DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <Tabs defaultValue="profile" className="flex-1 overflow-hidden flex flex-col">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="profile">Profile</TabsTrigger>
              <TabsTrigger value="security">Security</TabsTrigger>
              <TabsTrigger value="history">History</TabsTrigger>
            </TabsList>

            {/* Profile Tab */}
            <TabsContent value="profile" className="flex-1 overflow-auto space-y-4">
              <div className="grid gap-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="fullName">Full Name</Label>
                    <Input
                      id="fullName"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="studentId">Student ID / Staff ID</Label>
                    <Input
                      id="studentId"
                      value={studentId}
                      onChange={(e) => setStudentId(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="department">Department / Faculty</Label>
                    <Input
                      id="department"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Role</Label>
                    <Select value={role} onValueChange={(val) => setRole(val as AppRole)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="student">Student</SelectItem>
                        <SelectItem value="advisor">Advisor</SelectItem>
                        <SelectItem value="admin">Admin</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Account Status</Label>
                    <Select
                      value={isSuspended ? 'suspended' : 'active'}
                      onValueChange={(val) => setIsSuspended(val === 'suspended')}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="suspended">Suspended</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <Button onClick={handleSaveProfile} disabled={saving} className="w-full">
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <Save className="h-4 w-4 mr-2" />
                  )}
                  Save Changes
                </Button>
              </div>
            </TabsContent>

            {/* Security Tab */}
            <TabsContent value="security" className="flex-1 overflow-auto space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <KeyRound className="h-4 w-4" />
                    Password Management
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {tempPassword && (
                    <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                      <p className="text-sm text-green-800 font-medium mb-2">
                        Temporary Password Generated:
                      </p>
                      <code className="block p-2 bg-white rounded border text-lg font-mono">
                        {tempPassword}
                      </code>
                      <p className="text-xs text-green-600 mt-2">
                        Please copy this password and share it securely with the user.
                      </p>
                    </div>
                  )}

                  <div className="space-y-3">
                    <Button
                      variant="outline"
                      className="w-full"
                      onClick={() => handleResetPassword(true)}
                      disabled={resetting}
                    >
                      {resetting ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      ) : (
                        <KeyRound className="h-4 w-4 mr-2" />
                      )}
                      Generate Temporary Password
                    </Button>

                    <div className="relative">
                      <div className="absolute inset-0 flex items-center">
                        <span className="w-full border-t" />
                      </div>
                      <div className="relative flex justify-center text-xs uppercase">
                        <span className="bg-background px-2 text-muted-foreground">Or</span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="newPassword">Set Custom Password</Label>
                      <Input
                        id="newPassword"
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Enter new password..."
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="forceReset"
                        checked={forceReset}
                        onChange={(e) => setForceReset(e.target.checked)}
                        className="rounded border-gray-300"
                      />
                      <Label htmlFor="forceReset" className="text-sm font-normal">
                        Force user to reset password on next login
                      </Label>
                    </div>

                    <Button
                      onClick={() => handleResetPassword(false)}
                      disabled={resetting || !newPassword}
                      className="w-full"
                    >
                      {resetting ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      ) : (
                        <Shield className="h-4 w-4 mr-2" />
                      )}
                      Set Custom Password
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* History Tab */}
            <TabsContent value="history" className="flex-1 overflow-hidden">
              <Card className="h-full flex flex-col">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <History className="h-4 w-4" />
                    Action History
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex-1 overflow-hidden p-0">
                  <ScrollArea className="h-[300px] px-4">
                    {auditLogs.length === 0 ? (
                      <p className="text-center text-muted-foreground py-8">No actions recorded</p>
                    ) : (
                      <div className="space-y-3 py-2">
                        {auditLogs.map((log) => (
                          <div
                            key={log.id}
                            className="p-3 border rounded-lg bg-gray-50 space-y-1"
                          >
                            <div className="flex items-center justify-between">
                              <Badge className={getActionBadgeColor(log.action_type)}>
                                {log.action_type.replace('_', ' ')}
                              </Badge>
                              <span className="text-xs text-muted-foreground">
                                {format(new Date(log.created_at), 'd MMM yyyy HH:mm')}
                              </span>
                            </div>
                            <p className="text-sm">{log.description}</p>
                            <p className="text-xs text-muted-foreground">
                              By: {(log.admin as any)?.full_name || 'Admin'}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </ScrollArea>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
}
