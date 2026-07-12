import React, { useEffect, useState } from 'react';
import { Calendar, Clock, Check, X, Ban, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Card } from '../../components/ui/Card';
import {
  Meeting,
  OtherUser,
  fetchOtherUsers,
  fetchMyMeetings,
  scheduleMeeting,
  acceptMeeting,
  rejectMeeting,
  cancelMeeting,
} from '../../services/meetingService';

export const MeetingsPage: React.FC = () => {
  const { user } = useAuth();

  const [otherUsers, setOtherUsers] = useState<OtherUser[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [recipientId, setRecipientId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [users, myMeetings] = await Promise.all([fetchOtherUsers(), fetchMyMeetings()]);
      setOtherUsers(users);
      setMeetings(myMeetings);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!recipientId || !title || !date || !startTime || !endTime) {
      setError('Please fill in every field');
      return;
    }

    const startISO = new Date(`${date}T${startTime}`).toISOString();
    const endISO = new Date(`${date}T${endTime}`).toISOString();

    setIsSubmitting(true);
    try {
      await scheduleMeeting({
        recipientId,
        title,
        description,
        startTime: startISO,
        endTime: endISO,
      });
      toast.success('Meeting request sent!');
      setTitle('');
      setDescription('');
      setDate('');
      setStartTime('');
      setEndTime('');
      setRecipientId('');
      await loadData();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAccept = async (id: string) => {
    try {
      await acceptMeeting(id);
      toast.success('Meeting accepted');
      await loadData();
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const handleReject = async (id: string) => {
    try {
      await rejectMeeting(id);
      toast.success('Meeting rejected');
      await loadData();
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const handleCancel = async (id: string) => {
    try {
      await cancelMeeting(id);
      toast.success('Meeting cancelled');
      await loadData();
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const formatRange = (start: string, end: string) => {
    const s = new Date(start);
    const e = new Date(end);
    const dateStr = s.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
    const startStr = s.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
    const endStr = e.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
    return `${dateStr}, ${startStr} - ${endStr}`;
  };

  const otherPartyName = (m: Meeting) => {
    const otherId = m.requester_id === user?.id ? m.recipient_id : m.requester_id;
    const found = otherUsers.find((u) => u.id === otherId);
    return found ? found.name : 'Unknown user';
  };

  const statusStyles: Record<Meeting['status'], string> = {
    pending: 'bg-yellow-50 text-yellow-700 border-yellow-300',
    accepted: 'bg-green-50 text-green-700 border-green-300',
    rejected: 'bg-red-50 text-red-700 border-red-300',
    cancelled: 'bg-gray-50 text-gray-500 border-gray-300',
  };

  const sortedMeetings = [...meetings].sort(
    (a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime()
  );

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-1">Meetings</h1>
      <p className="text-gray-600 mb-6">Schedule and manage meetings with investors and entrepreneurs.</p>

      {/* Schedule form */}
      <Card className="p-6 mb-8">
        <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <Calendar size={20} className="mr-2 text-primary-600" />
          Schedule a Meeting
        </h2>

        {error && (
          <div className="mb-4 bg-error-50 border border-error-500 text-error-700 px-4 py-3 rounded-md flex items-start">
            <AlertCircle size={18} className="mr-2 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSchedule} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Meet with</label>
            <select
              value={recipientId}
              onChange={(e) => setRecipientId(e.target.value)}
              className="w-full border border-gray-300 rounded-md py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="">Select a person...</option>
              {otherUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.role})
                </option>
              ))}
            </select>
          </div>

          <Input
            label="Meeting title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            fullWidth
            placeholder="e.g. Seed funding discussion"
          />

          <Input
            label="Description (optional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            fullWidth
            placeholder="What's this meeting about?"
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full border border-gray-300 rounded-md py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Start time</label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full border border-gray-300 rounded-md py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">End time</label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full border border-gray-300 rounded-md py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
          </div>

          <Button type="submit" isLoading={isSubmitting} leftIcon={<Calendar size={18} />}>
            Schedule Meeting
          </Button>
        </form>
      </Card>

      {/* Meetings list */}
      <h2 className="text-lg font-semibold text-gray-900 mb-4">Your Meetings</h2>

      {isLoading ? (
        <p className="text-gray-500">Loading meetings...</p>
      ) : sortedMeetings.length === 0 ? (
        <p className="text-gray-500">No meetings yet — schedule one above.</p>
      ) : (
        <div className="space-y-4">
          {sortedMeetings.map((m) => {
            const isRecipient = m.recipient_id === user?.id;
            const isRequester = m.requester_id === user?.id;

            return (
              <Card key={m.id} className="p-4">
                <div className="flex items-start justify-between flex-wrap gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-medium text-gray-900">{m.title}</h3>
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full border capitalize ${statusStyles[m.status]}`}
                      >
                        {m.status}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 mt-1">With {otherPartyName(m)}</p>
                    {m.description && <p className="text-sm text-gray-500 mt-1">{m.description}</p>}
                    <p className="text-xs text-gray-500 mt-2 flex items-center">
                      <Clock size={14} className="mr-1" />
                      {formatRange(m.start_time, m.end_time)}
                    </p>
                  </div>

                  <div className="flex gap-2">
                    {isRecipient && m.status === 'pending' && (
                      <>
                        <Button
                          variant="outline"
                          onClick={() => handleAccept(m.id)}
                          leftIcon={<Check size={16} />}
                        >
                          Accept
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => handleReject(m.id)}
                          leftIcon={<X size={16} />}
                        >
                          Reject
                        </Button>
                      </>
                    )}
                    {isRequester && (m.status === 'pending' || m.status === 'accepted') && (
                      <Button
                        variant="ghost"
                        onClick={() => handleCancel(m.id)}
                        leftIcon={<Ban size={16} />}
                      >
                        Cancel
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};