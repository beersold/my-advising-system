import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Booking, BookingEvent, Message, Conversation } from '@/lib/types';
import { format } from 'date-fns';
import { ArrowLeft, Send, RefreshCw, Calendar, Clock, MapPin, User, Loader2, Check, X, CalendarClock } from 'lucide-react';
import { toast } from 'sonner';

export default function BookingDetail() {
  const { id } = useParams<{ id: string }>();
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const [booking, setBooking] = useState<Booking | null>(null);
  const [events, setEvents] = useState<BookingEvent[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [loading, setLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);

  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);

  // Dialog states
  const [rejectReason, setRejectReason] = useState('');
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleStartTime, setRescheduleStartTime] = useState('');
  const [rescheduleEndTime, setRescheduleEndTime] = useState('');
  const [dialogOpen, setDialogOpen] = useState<'reject' | 'reschedule' | 'cancel' | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchBooking = async () => {
    if (!id) return;

    const { data: bookingData } = await supabase
      .from('bookings')
      .select(`
        *,
        student:profiles!bookings_student_id_fkey(id, full_name, email, student_id, department),
        advisor:profiles!bookings_advisor_id_fkey(id, full_name, email, advisor_title, department, office_location)
      `)
      .eq('id', id)
      .single();

    setBooking(bookingData as unknown as Booking);
    setLoading(false);
  };

  const fetchEvents = async () => {
    if (!id) return;

    const { data } = await supabase
      .from('booking_events')
      .select(`
        *,
        actor:profiles!booking_events_actor_id_fkey(id, full_name)
      `)
      .eq('booking_id', id)
      .order('created_at', { ascending: false });

    setEvents((data || []) as unknown as BookingEvent[]);
  };

  const fetchMessages = async () => {
    if (!id) return;
    setMessagesLoading(true);

    // Get or create conversation
    let { data: conv } = await supabase
      .from('conversations')
      .select('*')
      .eq('booking_id', id)
      .maybeSingle();

    if (!conv) {
      const { data: newConv } = await supabase
        .from('conversations')
        .insert({ booking_id: id })
        .select()
        .single();
      conv = newConv;
    }

    setConversation(conv as Conversation);

    if (conv) {
      const { data: msgs } = await supabase
        .from('messages')
        .select(`
          *,
          sender:profiles!messages_sender_id_fkey(id, full_name)
        `)
        .eq('conversation_id', conv.id)
        .order('created_at', { ascending: true })
        .limit(50);

      setMessages((msgs || []) as unknown as Message[]);
    }
    setMessagesLoading(false);
  };

  useEffect(() => {
    fetchBooking();
    fetchEvents();
    fetchMessages();

    // Auto-refresh messages every 10 seconds
    const interval = setInterval(fetchMessages, 10000);
    return () => clearInterval(interval);
  }, [id]);

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !conversation || !booking) return;

    setSending(true);
    const { error } = await supabase.from('messages').insert({
      conversation_id: conversation.id,
      booking_id: booking.id,
      sender_id: user!.id,
      body: newMessage.trim(),
    });

    if (error) {
      toast.error('Failed to send message');
    } else {
      // Notify the other participant
      const recipientId = user!.id === booking.student_id ? booking.advisor_id : booking.student_id;
      await supabase.from('notifications').insert({
        user_id: recipientId,
        type: 'new_message',
        title: 'New Message',
        body: `You have a new message regarding "${booking.topic}"`,
        link: `/bookings/${booking.id}`,
      });

      setNewMessage('');
      fetchMessages();
    }
    setSending(false);
  };

  const handleStatusChange = async (newStatus: string, reason?: string) => {
    if (!booking) return;
    setActionLoading(true);

    const updateData: Record<string, any> = { status: newStatus };
    
    if (reason) {
      updateData.advisor_response_reason = reason;
    }

    if (newStatus === 'reschedule_proposed') {
      updateData.reschedule_date = rescheduleDate;
      updateData.reschedule_start_time = rescheduleStartTime;
      updateData.reschedule_end_time = rescheduleEndTime;
    }

    const { error } = await supabase
      .from('bookings')
      .update(updateData)
      .eq('id', booking.id);

    if (error) {
      toast.error('Failed to update booking');
      setActionLoading(false);
      return;
    }

    // Create event
    await supabase.from('booking_events').insert({
      booking_id: booking.id,
      actor_id: user!.id,
      event_type: newStatus,
      metadata: { reason },
    });

    // Create notification
    const recipientId = user!.id === booking.student_id ? booking.advisor_id : booking.student_id;
    let notificationType: string;
    let notificationTitle: string;
    let notificationBody: string;

    switch (newStatus) {
      case 'approved':
        notificationType = 'booking_approved';
        notificationTitle = 'Booking Approved';
        notificationBody = `Your booking for "${booking.topic}" has been approved.`;
        break;
      case 'rejected':
        notificationType = 'booking_rejected';
        notificationTitle = 'Booking Rejected';
        notificationBody = `Your booking for "${booking.topic}" has been rejected.`;
        break;
      case 'reschedule_proposed':
        notificationType = 'booking_reschedule';
        notificationTitle = 'Reschedule Proposed';
        notificationBody = `A new time has been proposed for "${booking.topic}".`;
        break;
      case 'cancelled':
        notificationType = 'booking_cancelled';
        notificationTitle = 'Booking Cancelled';
        notificationBody = `The booking for "${booking.topic}" has been cancelled.`;
        break;
      default:
        notificationType = 'booking_created';
        notificationTitle = 'Booking Updated';
        notificationBody = `Your booking for "${booking.topic}" has been updated.`;
    }

    await supabase.from('notifications').insert({
      user_id: recipientId,
      type: notificationType as any,
      title: notificationTitle,
      body: notificationBody,
      link: `/bookings/${booking.id}`,
    });

    toast.success('Booking updated!');
    setDialogOpen(null);
    setRejectReason('');
    setRescheduleDate('');
    setRescheduleStartTime('');
    setRescheduleEndTime('');
    fetchBooking();
    fetchEvents();
    setActionLoading(false);
  };

  const handleAcceptReschedule = async () => {
    if (!booking) return;
    setActionLoading(true);

    const { error } = await supabase
      .from('bookings')
      .update({
        status: 'approved',
        date: booking.reschedule_date,
        start_time: booking.reschedule_start_time,
        end_time: booking.reschedule_end_time,
        reschedule_date: null,
        reschedule_start_time: null,
        reschedule_end_time: null,
      })
      .eq('id', booking.id);

    if (error) {
      toast.error('Failed to accept reschedule');
    } else {
      await supabase.from('booking_events').insert({
        booking_id: booking.id,
        actor_id: user!.id,
        event_type: 'reschedule_accepted',
        metadata: {},
      });

      await supabase.from('notifications').insert({
        user_id: booking.advisor_id,
        type: 'booking_approved',
        title: 'Reschedule Accepted',
        body: `The student has accepted the new time for "${booking.topic}".`,
        link: `/bookings/${booking.id}`,
      });

      toast.success('Reschedule accepted!');
      fetchBooking();
      fetchEvents();
    }
    setActionLoading(false);
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  if (!booking) {
    return (
      <DashboardLayout>
        <div className="text-center py-12">
          <p className="text-muted-foreground">Booking not found</p>
          <Button variant="link" onClick={() => navigate(-1)}>Go back</Button>
        </div>
      </DashboardLayout>
    );
  }

  const isStudent = user?.id === booking.student_id;
  const isAdvisor = user?.id === booking.advisor_id;
  const otherParty = isStudent ? (booking.advisor as any) : (booking.student as any);

  return (
    <DashboardLayout>
      <Button
        variant="ghost"
        onClick={() => navigate(-1)}
        className="mb-4"
      >
        <ArrowLeft className="h-4 w-4 mr-2" />
        Back
      </Button>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Main Info */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-start justify-between">
              <div>
                <CardTitle className="text-xl">{booking.topic}</CardTitle>
                <p className="text-muted-foreground mt-1">
                  {isStudent ? 'with ' : 'from '}
                  {otherParty?.advisor_title ? `${otherParty.advisor_title} ` : ''}
                  {otherParty?.full_name}
                </p>
              </div>
              <StatusBadge status={booking.status} />
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Calendar className="h-4 w-4" />
                  <span>{format(new Date(booking.date), 'EEEE, MMMM d, yyyy')}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Clock className="h-4 w-4" />
                  <span>{booking.start_time.slice(0, 5)} - {booking.end_time.slice(0, 5)}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <MapPin className="h-4 w-4" />
                  <span className="capitalize">{booking.mode}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <User className="h-4 w-4" />
                  <span>{otherParty?.department}</span>
                </div>
              </div>

              {booking.notes && (
                <div>
                  <p className="text-sm font-medium mb-1">Notes</p>
                  <p className="text-muted-foreground">{booking.notes}</p>
                </div>
              )}

              {booking.status === 'rejected' && booking.advisor_response_reason && (
                <div className="bg-destructive/10 p-3 rounded-lg">
                  <p className="text-sm font-medium text-destructive mb-1">Rejection Reason</p>
                  <p className="text-sm">{booking.advisor_response_reason}</p>
                </div>
              )}

              {booking.status === 'reschedule_proposed' && booking.reschedule_date && (
                <div className="bg-primary/10 p-3 rounded-lg">
                  <p className="text-sm font-medium text-primary mb-1">Proposed New Time</p>
                  <p className="text-sm">
                    {format(new Date(booking.reschedule_date), 'EEEE, MMMM d, yyyy')} • {booking.reschedule_start_time?.slice(0, 5)} - {booking.reschedule_end_time?.slice(0, 5)}
                  </p>
                </div>
              )}

              <Separator />

              {/* Actions */}
              <div className="flex flex-wrap gap-2">
                {/* Advisor actions */}
                {isAdvisor && booking.status === 'pending' && (
                  <>
                    <Button onClick={() => handleStatusChange('approved')} disabled={actionLoading}>
                      <Check className="h-4 w-4 mr-2" />
                      Approve
                    </Button>
                    <Dialog open={dialogOpen === 'reject'} onOpenChange={(open) => setDialogOpen(open ? 'reject' : null)}>
                      <DialogTrigger asChild>
                        <Button variant="destructive">
                          <X className="h-4 w-4 mr-2" />
                          Reject
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Reject Booking</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4">
                          <div className="space-y-2">
                            <Label>Reason for rejection</Label>
                            <Textarea
                              value={rejectReason}
                              onChange={(e) => setRejectReason(e.target.value)}
                              placeholder="Please provide a reason..."
                            />
                          </div>
                        </div>
                        <DialogFooter>
                          <Button variant="outline" onClick={() => setDialogOpen(null)}>Cancel</Button>
                          <Button variant="destructive" onClick={() => handleStatusChange('rejected', rejectReason)} disabled={actionLoading}>
                            Reject Booking
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                    <Dialog open={dialogOpen === 'reschedule'} onOpenChange={(open) => setDialogOpen(open ? 'reschedule' : null)}>
                      <DialogTrigger asChild>
                        <Button variant="outline">
                          <CalendarClock className="h-4 w-4 mr-2" />
                          Propose Reschedule
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Propose New Time</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4">
                          <div className="space-y-2">
                            <Label>New Date</Label>
                            <Input
                              type="date"
                              value={rescheduleDate}
                              onChange={(e) => setRescheduleDate(e.target.value)}
                              min={new Date().toISOString().split('T')[0]}
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label>Start Time</Label>
                              <Input
                                type="time"
                                value={rescheduleStartTime}
                                onChange={(e) => setRescheduleStartTime(e.target.value)}
                              />
                            </div>
                            <div className="space-y-2">
                              <Label>End Time</Label>
                              <Input
                                type="time"
                                value={rescheduleEndTime}
                                onChange={(e) => setRescheduleEndTime(e.target.value)}
                              />
                            </div>
                          </div>
                        </div>
                        <DialogFooter>
                          <Button variant="outline" onClick={() => setDialogOpen(null)}>Cancel</Button>
                          <Button onClick={() => handleStatusChange('reschedule_proposed')} disabled={actionLoading || !rescheduleDate || !rescheduleStartTime || !rescheduleEndTime}>
                            Send Proposal
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </>
                )}

                {/* Student actions for reschedule */}
                {isStudent && booking.status === 'reschedule_proposed' && (
                  <>
                    <Button onClick={handleAcceptReschedule} disabled={actionLoading}>
                      <Check className="h-4 w-4 mr-2" />
                      Accept New Time
                    </Button>
                    <Button variant="outline" onClick={() => handleStatusChange('cancelled')} disabled={actionLoading}>
                      Decline
                    </Button>
                  </>
                )}

                {/* Cancel action */}
                {['pending', 'approved', 'reschedule_proposed'].includes(booking.status) && (
                  <Dialog open={dialogOpen === 'cancel'} onOpenChange={(open) => setDialogOpen(open ? 'cancel' : null)}>
                    <DialogTrigger asChild>
                      <Button variant="ghost" className="text-destructive">
                        Cancel Booking
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Cancel Booking</DialogTitle>
                      </DialogHeader>
                      <p>Are you sure you want to cancel this booking?</p>
                      <DialogFooter>
                        <Button variant="outline" onClick={() => setDialogOpen(null)}>No, keep it</Button>
                        <Button variant="destructive" onClick={() => handleStatusChange('cancelled')} disabled={actionLoading}>
                          Yes, cancel
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                )}

                {/* Complete action for advisor */}
                {isAdvisor && booking.status === 'approved' && (
                  <Button variant="outline" onClick={() => handleStatusChange('completed')} disabled={actionLoading}>
                    Mark as Completed
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

        </div>

        {/* Timeline */}
        <div>
          <Card>
            <CardHeader>
              <CardTitle>Activity Timeline</CardTitle>
            </CardHeader>
            <CardContent>
              {events.length === 0 ? (
                <p className="text-muted-foreground text-sm">No activity yet</p>
              ) : (
                <div className="space-y-4">
                  {events.map((event) => (
                    <div key={event.id} className="flex gap-3">
                      <div className="w-2 h-2 rounded-full bg-primary mt-2" />
                      <div className="flex-1">
                        <p className="text-sm font-medium">
                          {event.event_type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          by {(event.actor as any)?.full_name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {format(new Date(event.created_at), 'MMM d, h:mm a')}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
