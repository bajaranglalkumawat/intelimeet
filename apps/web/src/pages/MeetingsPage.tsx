import React, { useEffect, useState } from 'react';
import { api } from '../lib/axios';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Avatar } from '../components/ui/Avatar';
import { Modal } from '../components/ui/Modal';
import { Input } from '../components/ui/Input';
import { Video, Calendar, Plus, Search, ExternalLink, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

export const MeetingsPage: React.FC = () => {
  const [meetings, setMeetings] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const { currentOrg } = useAuthStore();
  const navigate = useNavigate();

  // Create form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [scheduledStart, setScheduledStart] = useState('');
  const [scheduledEnd, setScheduledEnd] = useState('');
  const [agenda, setAgenda] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    fetchMeetings();
  }, [currentOrg]);

  async function fetchMeetings() {
    setIsLoading(true);
    try {
      const url = currentOrg ? `/meetings?organizationId=${currentOrg._id}` : '/meetings';
      const res: any = await api.get(url);
      setMeetings(res.data || []);
    } catch (err) {
      console.error('Failed to fetch meetings:', err);
    } finally {
      setIsLoading(false);
    }
  }

  const handleCreateMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentOrg) return alert('Please select or create an organization first.');
    setIsCreating(true);
    try {
      const startIso = new Date(scheduledStart).toISOString();
      const endIso = new Date(scheduledEnd).toISOString();
      const res: any = await api.post('/meetings', {
        title,
        description,
        organizationId: currentOrg._id,
        scheduledStart: startIso,
        scheduledEnd: endIso,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        agenda,
        participantIds: [],
      });
      setIsModalOpen(false);
      setTitle('');
      setDescription('');
      setAgenda('');
      fetchMeetings();
      navigate(`/meetings/${res.data._id}`);
    } catch (err: any) {
      alert(err.message || 'Failed to create meeting');
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeleteMeeting = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this meeting?')) return;
    try {
      await api.delete(`/meetings/${id}`);
      fetchMeetings();
    } catch (err: any) {
      alert(err.message || 'Failed to delete meeting');
    }
  };

  const filteredMeetings = meetings.filter((m) => {
    const matchesSearch = m.title.toLowerCase().includes(search.toLowerCase());
    if (filter === 'ALL') return matchesSearch;
    return matchesSearch && m.meetingStatus === filter;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-100">Meetings Workspace</h1>
          <p className="text-xs text-slate-400">Schedule, join, and view transcripts & AI summaries</p>
        </div>
        <Button onClick={() => setIsModalOpen(true)} icon={<Plus className="w-4 h-4" />}>
          Schedule Meeting
        </Button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-900 border border-slate-800 rounded-2xl p-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search meetings by title..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto">
          {['ALL', 'SCHEDULED', 'LIVE', 'COMPLETED'].map((st) => (
            <button
              key={st}
              onClick={() => setFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                filter === st
                  ? 'bg-brand-600 text-white shadow-md'
                  : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Meetings Grid */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : filteredMeetings.length === 0 ? (
        <Card className="text-center py-12 space-y-3">
          <Video className="w-12 h-12 mx-auto text-slate-600" />
          <h3 className="text-base font-bold text-slate-200">No Meetings Found</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            Get started by scheduling your first AI-assisted meeting or changing your search filters.
          </p>
          <Button onClick={() => setIsModalOpen(true)} size="sm">
            Schedule Meeting
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredMeetings.map((meeting) => (
            <Card
              key={meeting._id}
              className="flex flex-col justify-between hover:border-slate-700 transition-all cursor-pointer group"
            >
              <div
                onClick={() => navigate(`/meetings/${meeting._id}`)}
                className="space-y-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <Badge variant={meeting.meetingStatus === 'LIVE' ? 'danger' : meeting.meetingStatus === 'COMPLETED' ? 'success' : 'info'}>
                    {meeting.meetingStatus}
                  </Badge>
                  <button
                    onClick={(e) => handleDeleteMeeting(meeting._id, e)}
                    className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-rose-400 transition-opacity p-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div>
                  <h3 className="text-base font-bold text-slate-100 group-hover:text-brand-400 transition-colors">
                    {meeting.title}
                  </h3>
                  {meeting.description && (
                    <p className="text-xs text-slate-400 line-clamp-2 mt-1">{meeting.description}</p>
                  )}
                </div>

                <div className="space-y-1.5 text-xs text-slate-400">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-brand-400" />
                    <span>{new Date(meeting.scheduledStart).toLocaleString()}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-800">
                  <Avatar name={meeting.organizerId?.name || 'Host'} url={meeting.organizerId?.avatarUrl} size="sm" />
                  <span className="text-xs text-slate-300">Host: {meeting.organizerId?.name || 'Organizer'}</span>
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-800/80 flex items-center gap-2">
                <Button
                  variant={meeting.meetingStatus === 'LIVE' ? 'danger' : 'primary'}
                  size="sm"
                  className="w-full"
                  onClick={() => navigate(`/meetings/${meeting._id}/room`)}
                  icon={<ExternalLink className="w-3.5 h-3.5" />}
                >
                  {meeting.meetingStatus === 'LIVE' ? 'Join Live Room' : 'Enter Room'}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate(`/meetings/${meeting._id}`)}
                >
                  Details
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Schedule Meeting Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Schedule New Meeting">
        <form onSubmit={handleCreateMeeting} className="space-y-4">
          <Input
            label="Meeting Title"
            placeholder="e.g. Q4 Platform Architecture & Sprint Planning"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />

          <Input
            label="Description (Optional)"
            placeholder="Brief purpose of the meeting"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Start Time"
              type="datetime-local"
              value={scheduledStart}
              onChange={(e) => setScheduledStart(e.target.value)}
              required
            />

            <Input
              label="End Time"
              type="datetime-local"
              value={scheduledEnd}
              onChange={(e) => setScheduledEnd(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">Agenda</label>
            <textarea
              rows={3}
              placeholder="1. Topic A&#10;2. Topic B"
              value={agenda}
              onChange={(e) => setAgenda(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-lg p-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
            <Button variant="ghost" type="button" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isCreating}>
              Schedule & Create Room
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
