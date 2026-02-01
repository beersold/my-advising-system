import { useState, useEffect } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2 } from 'lucide-react';
import { AppRole, Department } from '@/lib/types';

export default function SetupProfile() {
  const { user, profile, refreshProfile, loading: authLoading } = useAuth();
  const [role, setRole] = useState<AppRole | ''>('');
  const [fullName, setFullName] = useState('');
  const [department, setDepartment] = useState('');
  const [studentId, setStudentId] = useState('');
  const [advisorTitle, setAdvisorTitle] = useState('');
  const [officeLocation, setOfficeLocation] = useState('');
  const [departments, setDepartments] = useState<Department[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchDepartments = async () => {
      const { data } = await supabase
        .from('departments')
        .select('*')
        .eq('is_active', true)
        .order('name');
      setDepartments((data || []) as Department[]);
    };
    fetchDepartments();
  }, []);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (profile?.role) {
    switch (profile.role) {
      case 'student':
        return <Navigate to="/student/dashboard" replace />;
      case 'advisor':
        return <Navigate to="/advisor/dashboard" replace />;
      case 'admin':
        return <Navigate to="/admin/dashboard" replace />;
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!role) {
      setError('Please select a role');
      return;
    }
    if (!fullName.trim()) {
      setError('Please enter your full name');
      return;
    }
    if (!department) {
      setError('Please select a department');
      return;
    }
    if (role === 'student' && !studentId.trim()) {
      setError('Please enter your student ID');
      return;
    }

    setLoading(true);

    const updateData: Record<string, any> = {
      role,
      full_name: fullName.trim(),
      department,
    };

    if (role === 'student') {
      updateData.student_id = studentId.trim();
    } else if (role === 'advisor') {
      updateData.advisor_title = advisorTitle.trim() || null;
      updateData.office_location = officeLocation.trim() || null;
    }

    const { error: updateError } = await supabase
      .from('profiles')
      .update(updateData)
      .eq('id', user.id);

    if (updateError) {
      setError(updateError.message);
      setLoading(false);
      return;
    }

    // Add to user_roles table for admin check
    await supabase.from('user_roles').insert({
      user_id: user.id,
      role: role,
    });

    await refreshProfile();
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <div className="hero-gradient py-8">
        <div className="container mx-auto px-4 flex items-center justify-center">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
              <span className="text-white font-bold text-lg">A</span>
            </div>
            <span className="text-white font-semibold text-lg">
              Advisor Appointment System
            </span>
          </Link>
        </div>
      </div>
      <div className="flex-1 flex items-center justify-center px-4 py-12 bg-muted/30">
        <Card className="w-full max-w-md shadow-xl rounded-2xl">
          <CardHeader className="text-center space-y-2">
            <CardTitle className="text-2xl font-bold">Setup Profile</CardTitle>
            <CardDescription>Fill in your information to get started</CardDescription>
          </CardHeader>
          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-4">
              {error && (
                <Alert variant="destructive" className="rounded-xl">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              
              <div className="space-y-2">
                <Label>Role</Label>
                <Select value={role} onValueChange={(val) => setRole(val as AppRole)}>
                  <SelectTrigger className="rounded-xl h-12">
                    <SelectValue placeholder="Select role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="student">Student</SelectItem>
                    <SelectItem value="advisor">Advisor</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="fullName">Full Name</Label>
                <Input
                  id="fullName"
                  placeholder="Your full name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="rounded-xl h-12"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label>Department</Label>
                <Select value={department} onValueChange={setDepartment}>
                  <SelectTrigger className="rounded-xl h-12">
                    <SelectValue placeholder="Select department" />
                  </SelectTrigger>
                  <SelectContent>
                    {departments.map((dept) => (
                      <SelectItem key={dept.id} value={dept.name}>
                        {dept.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {role === 'student' && (
                <div className="space-y-2">
                  <Label htmlFor="studentId">Student ID</Label>
                  <Input
                    id="studentId"
                    placeholder="e.g., 6401234567"
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    className="rounded-xl h-12"
                    required
                  />
                </div>
              )}

              {role === 'advisor' && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="advisorTitle">Academic Title (Optional)</Label>
                    <Input
                      id="advisorTitle"
                      placeholder="e.g., Professor, Dr."
                      value={advisorTitle}
                      onChange={(e) => setAdvisorTitle(e.target.value)}
                      className="rounded-xl h-12"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="officeLocation">Office Location (Optional)</Label>
                    <Input
                      id="officeLocation"
                      placeholder="e.g., Building A, Room 101"
                      value={officeLocation}
                      onChange={(e) => setOfficeLocation(e.target.value)}
                      className="rounded-xl h-12"
                    />
                  </div>
                </>
              )}
            </CardContent>
            <CardFooter>
              <Button type="submit" className="w-full rounded-full h-12 text-base" disabled={loading}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Get Started
              </Button>
            </CardFooter>
          </form>
        </Card>
      </div>
    </div>
  );
}
