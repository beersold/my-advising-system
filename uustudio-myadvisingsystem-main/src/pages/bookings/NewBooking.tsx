import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Profile, AdvisorAvailability, WEEKDAYS } from '@/lib/types';
import { Loader2, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { format, addDays, isBefore, startOfToday } from 'date-fns';

export default function NewBooking() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedAdvisorId = searchParams.get('advisor');

  const [advisors, setAdvisors] = useState<Profile[]>([]);
  const [selectedAdvisor, setSelectedAdvisor] = useState<string>(preselectedAdvisorId || '');
  const [availability, setAvailability] = useState<AdvisorAvailability[]>([]);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedSlot, setSelectedSlot] = useState('');
  const [topic, setTopic] = useState('');
  const [mode, setMode] = useState<'online' | 'onsite'>('onsite');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Fetch advisors
  useEffect(() => {
    const fetchAdvisors = async () => {
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('role', 'advisor')
        .eq('is_suspended', false)
        .eq('advisor_status', 'active')
        .order('full_name');
      setAdvisors((data || []) as Profile[]);
    };
    fetchAdvisors();
  }, []);

  // Fetch advisor availability when selected
  useEffect(() => {
    const fetchAvailability = async () => {
      if (!selectedAdvisor) {
        setAvailability([]);
        return;
      }
      const { data } = await supabase
        .from('advisor_availability')
        .select('*')
        .eq('advisor_id', selectedAdvisor)
        .eq('is_active', true)
        .order('weekday')
        .order('start_time');
      setAvailability((data || []) as AdvisorAvailability[]);
    };
    fetchAvailability();
  }, [selectedAdvisor]);

  // Get available dates for next 30 days
  const getAvailableDates = () => {
    const dates: { date: string; weekday: number; label: string }[] = [];
    const today = startOfToday();
    const availableWeekdays = new Set(availability.map(a => a.weekday));

    for (let i = 1; i <= 30; i++) {
      const date = addDays(today, i);
      const weekday = date.getDay();
      if (availableWeekdays.has(weekday)) {
        dates.push({
          date: format(date, 'yyyy-MM-dd'),
          weekday,
          label: format(date, 'EEEE, MMMM d, yyyy'),
        });
      }
    }
    return dates;
  };

  // Get slots for selected date
  const getAvailableSlots = () => {
    if (!selectedDate) return [];
    const dateObj = new Date(selectedDate);
    const weekday = dateObj.getDay();
    return availability.filter(a => a.weekday === weekday);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!selectedAdvisor || !selectedDate || !selectedSlot || !topic.trim()) {
      setError('Please fill all required fields');
      return;
    }

    const slot = availability.find(a => a.id === selectedSlot);
    if (!slot) {
      setError('Invalid slot selected');
      return;
    }

    setLoading(true);

    // Check for overlap
    const { data: existingBookings } = await supabase
      .from('bookings')
      .select('*')
      .eq('advisor_id', selectedAdvisor)
      .eq('date', selectedDate)
      .in('status', ['pending', 'approved', 'reschedule_proposed']);

    const hasOverlap = existingBookings?.some(booking => {
      const existingStart = booking.start_time;
      const existingEnd = booking.end_time;
      const newStart = slot.start_time;
      const newEnd = slot.end_time;

      return (newStart < existingEnd && newEnd > existingStart);
    });

    if (hasOverlap) {
      setError('This time slot already has a booking. Please choose another slot.');
      setLoading(false);
      return;
    }

    // Create booking
    const { data: booking, error: bookingError } = await supabase
      .from('bookings')
      .insert({
        student_id: user!.id,
        advisor_id: selectedAdvisor,
        date: selectedDate,
        start_time: slot.start_time,
        end_time: slot.end_time,
        topic: topic.trim(),
        mode,
        notes: notes.trim() || null,
        status: 'pending',
      })
      .select()
      .single();

    if (bookingError) {
      setError(bookingError.message);
      setLoading(false);
      return;
    }

    // Create conversation
    await supabase.from('conversations').insert({
      booking_id: booking.id,
    });

    // Create booking event
    await supabase.from('booking_events').insert({
      booking_id: booking.id,
      actor_id: user!.id,
      event_type: 'created',
      metadata: { topic, mode },
    });

    // Create notification for advisor
    await supabase.from('notifications').insert({
      user_id: selectedAdvisor,
      type: 'booking_created',
      title: 'New Booking Request',
      body: `You have a new booking request for "${topic}"`,
      link: `/bookings/${booking.id}`,
    });

    toast.success('Booking request submitted!');
    navigate(`/bookings/${booking.id}`);
  };

  const availableDates = getAvailableDates();
  const availableSlots = getAvailableSlots();

  return (
    <DashboardLayout allowedRoles={['student']}>
      <div className="max-w-2xl mx-auto">
        <Button
          variant="ghost"
          onClick={() => navigate(-1)}
          className="mb-4"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>

        <Card>
          <CardHeader>
            <CardTitle>Book an Appointment</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              {/* Advisor Selection */}
              <div className="space-y-2">
                <Label>Select Advisor *</Label>
                <Select value={selectedAdvisor} onValueChange={(val) => {
                  setSelectedAdvisor(val);
                  setSelectedDate('');
                  setSelectedSlot('');
                }}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose an advisor" />
                  </SelectTrigger>
                  <SelectContent>
                    {advisors.map((advisor) => (
                      <SelectItem key={advisor.id} value={advisor.id}>
                        {advisor.advisor_title ? `${advisor.advisor_title} ` : ''}{advisor.full_name} - {advisor.department}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Date Selection */}
              {selectedAdvisor && (
                <div className="space-y-2">
                  <Label>Select Date *</Label>
                  {availableDates.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No available dates. This advisor hasn't set their availability yet.</p>
                  ) : (
                    <Select value={selectedDate} onValueChange={(val) => {
                      setSelectedDate(val);
                      setSelectedSlot('');
                    }}>
                      <SelectTrigger>
                        <SelectValue placeholder="Choose a date" />
                      </SelectTrigger>
                      <SelectContent>
                        {availableDates.map((d) => (
                          <SelectItem key={d.date} value={d.date}>
                            {d.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>
              )}

              {/* Time Slot Selection */}
              {selectedDate && (
                <div className="space-y-2">
                  <Label>Select Time Slot *</Label>
                  <Select value={selectedSlot} onValueChange={setSelectedSlot}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a time slot" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableSlots.map((slot) => (
                        <SelectItem key={slot.id} value={slot.id}>
                          {slot.start_time.slice(0, 5)} - {slot.end_time.slice(0, 5)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* Topic */}
              <div className="space-y-2">
                <Label htmlFor="topic">Topic / Reason *</Label>
                <Input
                  id="topic"
                  placeholder="e.g., Course selection advice, Thesis discussion"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  required
                />
              </div>

              {/* Mode */}
              <div className="space-y-2">
                <Label>Meeting Mode *</Label>
                <Select value={mode} onValueChange={(val) => setMode(val as 'online' | 'onsite')}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="onsite">On-site (In Person)</SelectItem>
                    <SelectItem value="online">Online (Virtual)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Notes */}
              <div className="space-y-2">
                <Label htmlFor="notes">Additional Notes (Optional)</Label>
                <Textarea
                  id="notes"
                  placeholder="Any additional information for your advisor..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                />
              </div>

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Submit Booking Request
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
