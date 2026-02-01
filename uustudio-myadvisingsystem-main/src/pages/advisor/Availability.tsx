import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AdvisorAvailability, WEEKDAYS } from '@/lib/types';
import { Plus, Trash2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

export default function AdvisorAvailabilityPage() {
  const { user } = useAuth();
  const [availability, setAvailability] = useState<AdvisorAvailability[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // New slot form
  const [newWeekday, setNewWeekday] = useState<string>('');
  const [newStartTime, setNewStartTime] = useState('09:00');
  const [newEndTime, setNewEndTime] = useState('10:00');

  const fetchAvailability = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('advisor_availability')
      .select('*')
      .eq('advisor_id', user.id)
      .order('weekday')
      .order('start_time');

    setAvailability((data || []) as AdvisorAvailability[]);
    setLoading(false);
  };

  useEffect(() => {
    fetchAvailability();
  }, [user]);

  const handleAddSlot = async () => {
    if (!newWeekday || !newStartTime || !newEndTime) {
      toast.error('Please fill all fields');
      return;
    }

    if (newStartTime >= newEndTime) {
      toast.error('End time must be after start time');
      return;
    }

    setSaving(true);
    const { error } = await supabase.from('advisor_availability').insert({
      advisor_id: user!.id,
      weekday: parseInt(newWeekday),
      start_time: newStartTime,
      end_time: newEndTime,
      is_active: true,
    });

    if (error) {
      toast.error('Failed to add slot');
    } else {
      toast.success('Slot added');
      setNewWeekday('');
      setNewStartTime('09:00');
      setNewEndTime('10:00');
      fetchAvailability();
    }
    setSaving(false);
  };

  const handleDeleteSlot = async (id: string) => {
    const { error } = await supabase.from('advisor_availability').delete().eq('id', id);
    if (error) {
      toast.error('Failed to delete slot');
    } else {
      toast.success('Slot removed');
      fetchAvailability();
    }
  };

  const handleToggleActive = async (id: string, currentValue: boolean) => {
    const { error } = await supabase
      .from('advisor_availability')
      .update({ is_active: !currentValue })
      .eq('id', id);

    if (error) {
      toast.error('Failed to update slot');
    } else {
      fetchAvailability();
    }
  };

  // Group by weekday
  const groupedAvailability = availability.reduce((acc, slot) => {
    if (!acc[slot.weekday]) acc[slot.weekday] = [];
    acc[slot.weekday].push(slot);
    return acc;
  }, {} as Record<number, AdvisorAvailability[]>);

  return (
    <DashboardLayout allowedRoles={['advisor']}>
      <div className="page-header">
        <h1 className="page-title">My Availability</h1>
        <p className="page-description">Set your weekly availability for student bookings</p>
      </div>

      {/* Add new slot */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Add Availability Slot</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4 items-end">
            <div className="space-y-2">
              <Label>Day</Label>
              <Select value={newWeekday} onValueChange={setNewWeekday}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Select day" />
                </SelectTrigger>
                <SelectContent>
                  {WEEKDAYS.map((day, index) => (
                    <SelectItem key={index} value={index.toString()}>
                      {day}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Start Time</Label>
              <Input
                type="time"
                value={newStartTime}
                onChange={(e) => setNewStartTime(e.target.value)}
                className="w-32"
              />
            </div>
            <div className="space-y-2">
              <Label>End Time</Label>
              <Input
                type="time"
                value={newEndTime}
                onChange={(e) => setNewEndTime(e.target.value)}
                className="w-32"
              />
            </div>
            <Button onClick={handleAddSlot} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Plus className="h-4 w-4 mr-2" />}
              Add Slot
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Current availability */}
      <Card>
        <CardHeader>
          <CardTitle>Current Schedule</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">Loading...</div>
          ) : availability.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No availability set. Add slots above to let students book appointments.
            </div>
          ) : (
            <div className="space-y-6">
              {WEEKDAYS.map((day, index) => {
                const slots = groupedAvailability[index];
                if (!slots || slots.length === 0) return null;

                return (
                  <div key={index}>
                    <h3 className="font-semibold mb-2">{day}</h3>
                    <div className="space-y-2">
                      {slots.map((slot) => (
                        <div
                          key={slot.id}
                          className={`flex items-center justify-between p-3 border rounded-lg ${
                            !slot.is_active ? 'opacity-50' : ''
                          }`}
                        >
                          <div className="flex items-center gap-4">
                            <span className="font-medium">
                              {slot.start_time.slice(0, 5)} - {slot.end_time.slice(0, 5)}
                            </span>
                            <button
                              onClick={() => handleToggleActive(slot.id, slot.is_active)}
                              className={`text-sm px-2 py-1 rounded ${
                                slot.is_active
                                  ? 'bg-success/10 text-success'
                                  : 'bg-muted text-muted-foreground'
                              }`}
                            >
                              {slot.is_active ? 'Active' : 'Inactive'}
                            </button>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteSlot(slot.id)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}
