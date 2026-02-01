import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth'; // เรียกใช้ข้อมูล User
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Profile, Department } from '@/lib/types';
import { Search, MapPin, Building, Calendar, ArrowRight, Filter, User, Mail, BookOpen } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

// สมมติข้อมูลคณะและสาขา (ถ้าใน DB มีแค่ตาราง departments อาจต้อง Map แบบนี้ หรือดึงจาก DB จริง)
const FACULTIES = {
  "Science & Technology": ["Computer Science", "Information Technology", "Mathematics", "Physics"],
  "Engineering": ["Computer Engineering", "Civil Engineering", "Electrical Engineering"],
  "Business": ["Marketing", "Finance", "Management"],
  // เพิ่มตามจริง
};

export default function AdvisorDirectory() {
  const { user, profile } = useAuth(); // ดึงข้อมูลนักศึกษาที่ Login อยู่
  const [searchParams] = useSearchParams();
  
  // State สำหรับขั้นตอน (Step)
  // Step 1: Filter Form (กรอกหัวข้อ, คณะ, สาขา, ยืนยันตัวตน)
  // Step 2: Result List (แสดงรายชื่ออาจารย์)
  const [step, setStep] = useState<1 | 2>(1);

  // Form Data
  const [topic, setTopic] = useState('');
  const [selectedFaculty, setSelectedFaculty] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('');

  // Data
  const [advisors, setAdvisors] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(false);

  // ดึงรายชื่ออาจารย์เมื่อ Step 2 และมีการเลือกสาขาแล้ว
  useEffect(() => {
    if (step === 2 && selectedDepartment) {
      const fetchAdvisors = async () => {
        setLoading(true);
        let query = supabase
          .from('profiles')
          .select('*')
          .eq('role', 'advisor')
          .eq('is_suspended', false);

        // กรองตามสาขาที่เลือกมาจาก Step 1
        if (selectedDepartment && selectedDepartment !== 'all') {
          query = query.ilike('department', `%${selectedDepartment}%`);
        }
        
        // (Optional) กรองจาก Expertise ตามหัวข้อที่กรอกได้ด้วย ถ้าต้องการ
        // if (topic) { ... }

        const { data, error } = await query;
        
        if (!error && data) {
          setAdvisors(data as Profile[]);
        }
        setLoading(false);
      };

      fetchAdvisors();
    }
  }, [step, selectedDepartment]);

  // ฟังก์ชันกดปุ่ม Next
  const handleSearch = () => {
    if (!topic || !selectedFaculty || !selectedDepartment) return; // บังคับกรอกให้ครบ
    setStep(2);
  };

  // ฟังก์ชันกดปุ่ม Reset เพื่อค้นหาใหม่
  const handleReset = () => {
    setStep(1);
    setAdvisors([]);
  };

  return (
    <DashboardLayout role="student">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Find an Advisor</h1>
          <p className="text-muted-foreground">
            {step === 1 
              ? "Please provide your project details to find suitable advisors." 
              : `Showing advisors for "${selectedDepartment}"`}
          </p>
        </div>

        {/* STEP 1: FILTER FORM */}
        {step === 1 && (
          <div className="max-w-2xl mx-auto mt-8">
            <Card className="shadow-lg border-primary/20">
              <CardHeader className="bg-primary/5 rounded-t-xl pb-6">
                <CardTitle className="flex items-center gap-2 text-xl">
                  <Filter className="h-5 w-5 text-primary" />
                  Project Proposal & Filter
                </CardTitle>
                <CardDescription>
                  Define your interest area before selecting an advisor.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6 pt-6">
                
                {/* 1. Project Topic */}
                <div className="space-y-3">
                  <Label className="text-base font-semibold flex items-center gap-2">
                    <BookOpen className="h-4 w-4" /> 1. Proposed Topic / Interest Area
                  </Label>
                  <Input 
                    placeholder="e.g. AI-based Traffic Control System" 
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="h-12 text-lg"
                    autoFocus
                  />
                  <p className="text-xs text-muted-foreground">What topic do you want to propose?</p>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  {/* 2. Select Faculty */}
                  <div className="space-y-3">
                    <Label className="text-base font-semibold flex items-center gap-2">
                      <Building className="h-4 w-4" /> 2. Faculty
                    </Label>
                    <Select value={selectedFaculty} onValueChange={setSelectedFaculty}>
                      <SelectTrigger className="h-12">
                        <SelectValue placeholder="Select Faculty" />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.keys(FACULTIES).map((faculty) => (
                          <SelectItem key={faculty} value={faculty}>{faculty}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* 3. Select Department */}
                  <div className="space-y-3">
                    <Label className="text-base font-semibold flex items-center gap-2">
                      <Building className="h-4 w-4" /> 3. Department / Branch
                    </Label>
                    <Select 
                      value={selectedDepartment} 
                      onValueChange={setSelectedDepartment}
                      disabled={!selectedFaculty}
                    >
                      <SelectTrigger className="h-12">
                        <SelectValue placeholder="Select Department" />
                      </SelectTrigger>
                      <SelectContent>
                        {selectedFaculty && (FACULTIES as any)[selectedFaculty].map((dept: string) => (
                          <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="bg-muted/50 p-4 rounded-xl space-y-4 border">
                  <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider">
                    4. Student Information (Verify)
                  </h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    {/* 4. Student Name (Read Only) */}
                    <div className="space-y-2">
                      <Label className="flex items-center gap-2 text-muted-foreground">
                        <User className="h-4 w-4" /> Name - Surname
                      </Label>
                      <div className="h-10 px-3 py-2 bg-background border rounded-md font-medium text-foreground">
                        {profile?.full_name || 'Loading...'}
                      </div>
                    </div>
                    {/* 5. Student Email (Read Only) */}
                    <div className="space-y-2">
                      <Label className="flex items-center gap-2 text-muted-foreground">
                        <Mail className="h-4 w-4" /> Institute Email
                      </Label>
                      <div className="h-10 px-3 py-2 bg-background border rounded-md font-medium text-foreground">
                        {profile?.email || user?.email || 'Loading...'}
                      </div>
                    </div>
                  </div>
                </div>

              </CardContent>
              <CardFooter className="pt-2 pb-6">
                <Button 
                  className="w-full h-12 text-lg rounded-full shadow-lg shadow-primary/20" 
                  onClick={handleSearch}
                  disabled={!topic || !selectedFaculty || !selectedDepartment}
                >
                  Next: Find Advisors <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </CardFooter>
            </Card>
          </div>
        )}

        {/* STEP 2: ADVISOR LIST */}
        {step === 2 && (
          <div className="space-y-6">
            {/* Summary Bar */}
            <div className="bg-card border rounded-xl p-4 flex flex-col md:flex-row items-center justify-between gap-4 shadow-sm">
              <div className="flex items-center gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">Topic:</span>
                  <span className="font-semibold ml-2 text-primary">"{topic}"</span>
                </div>
                <div className="h-4 w-px bg-border hidden md:block" />
                <div>
                  <span className="text-muted-foreground">Department:</span>
                  <Badge variant="secondary" className="ml-2">{selectedDepartment}</Badge>
                </div>
              </div>
              <Button variant="outline" onClick={handleReset} size="sm">
                Change Criteria
              </Button>
            </div>

            {/* Results Grid */}
            {loading ? (
              <div className="text-center py-12">Loading advisors...</div>
            ) : advisors.length === 0 ? (
              <Card className="border-dashed">
                <CardContent className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground">
                  <Search className="h-12 w-12 mb-4 opacity-20" />
                  No advisors found in <strong>{selectedDepartment}</strong>. <br/>
                  Try selecting a different department.
                </CardContent>
              </Card>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {advisors.map((advisor) => (
                  <Card key={advisor.id} className="card-hover group">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-lg flex items-center justify-between">
                        <span>{advisor.advisor_title ? `${advisor.advisor_title} ` : ''}{advisor.full_name}</span>
                      </CardTitle>
                      <CardDescription className="flex items-center gap-1">
                        <Building className="h-3 w-3" /> {advisor.department}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {/* Expertise Badge */}
                      {advisor.expertise && (
                        <div className="flex flex-wrap gap-1">
                          {advisor.expertise.split(',').slice(0, 3).map((skill, i) => (
                            <Badge key={i} variant="outline" className="text-xs bg-primary/5">
                              {skill.trim()}
                            </Badge>
                          ))}
                        </div>
                      )}
                      
                      {advisor.office_location && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <MapPin className="h-4 w-4" />
                          <span>{advisor.office_location}</span>
                        </div>
                      )}

                      {/* ส่ง Topic ไปยังหน้าจองด้วย */}
                      <Link to={`/bookings/new?advisor=${advisor.id}&topic=${encodeURIComponent(topic)}`}>
                        <Button className="w-full mt-2 group-hover:shadow-md transition-all">
                          <Calendar className="h-4 w-4 mr-2" />
                          Propose Topic to Advisor
                        </Button>
                      </Link>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}