import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../lib/axios';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Avatar } from '../components/ui/Avatar';
import {
  Video,
  Sparkles,
  FileText,
  CheckSquare,
  Lightbulb,
  MessageSquare,
  ArrowLeft,
  Calendar,
  Clock,
  User,
  Share2,
} from 'lucide-react';

export const MeetingDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [meeting, setMeeting] = useState<any>(null);
  const [transcript, setTranscript] = useState<any>(null);
  const [summary, setSummary] = useState<any>(null);
  const [actionItems, setActionItems] = useState<any[]>([]);
  const [decisions, setDecisions] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'overview' | 'transcript' | 'summary' | 'actions' | 'decisions' | 'chat'>('overview');

  const [isLoading, setIsLoading] = useState(true);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [recordingFile, setRecordingFile] = useState<File | null>(null);

  useEffect(() => {
    if (id) loadAllData();
  }, [id]);

  async function loadAllData() {
    setIsLoading(true);
    try {
      const [mRes, tRes, sRes, aRes, dRes, msgRes]: any[] = await Promise.all([
        api.get(`/meetings/${id}`),
        api.get(`/meetings/${id}/transcript`).catch(() => ({ data: null })),
        api.get(`/meetings/${id}/ai/summary`).catch(() => ({ data: null })),
        api.get(`/meetings/${id}/ai/action-items`).catch(() => ({ data: [] })),
        api.get(`/meetings/${id}/ai/decisions`).catch(() => ({ data: [] })),
        api.get(`/meetings/${id}/messages`).catch(() => ({ data: [] })),
      ]);

      setMeeting(mRes.data);
      setTranscript(tRes.data);
      setSummary(sRes.data);
      setActionItems(aRes.data || []);
      setDecisions(dRes.data || []);
      setMessages(msgRes.data || []);
    } catch (err) {
      console.error('Failed to load meeting details:', err);
    } finally {
      setIsLoading(false);
    }
  }

  const handleGenerateAISummary = async () => {
    setIsSummarizing(true);
    try {
      const res: any = await api.post(`/meetings/${id}/ai/summarize`);
      setSummary(res.data);
      loadAllData();
    } catch (err: any) {
      alert(err.message || 'Failed to generate AI summary');
    } finally {
      setIsSummarizing(false);
    }
  };

  const handleTranscribeRecording = async () => {
    if (!recordingFile) return;
    setIsTranscribing(true);
    try {
      const formData = new FormData();
      formData.append('recording', recordingFile);
      const res: any = await api.post(`/meetings/${id}/transcript`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setTranscript(res.data);
      setRecordingFile(null);
    } catch (err: any) {
      alert(err.message || 'Failed to transcribe recording');
    } finally {
      setIsTranscribing(false);
    }
  };

  const copyMeetingLink = () => {
    const url = `${window.location.origin}/meetings/${id}/room`;
    navigator.clipboard.writeText(url);
    alert('Meeting room link copied to clipboard!');
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!meeting) {
    return (
      <Card className="text-center py-12">
        <p className="text-sm font-bold text-slate-200">Meeting Not Found</p>
        <Button onClick={() => navigate('/meetings')} className="mt-4" size="sm">
          Return to Meetings
        </Button>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Back & Actions */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate('/meetings')}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-slate-200"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Meetings
        </button>

        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={copyMeetingLink} icon={<Share2 className="w-3.5 h-3.5" />}>
            Copy Link
          </Button>
          <Button
            size="sm"
            onClick={() => navigate(`/meetings/${id}/room`)}
            icon={<Video className="w-3.5 h-3.5" />}
          >
            Enter Room
          </Button>
        </div>
      </div>

      {/* Meeting Title Banner */}
      <Card className="bg-gradient-to-r from-slate-900 via-slate-900 to-brand-950/40 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Badge variant={meeting.meetingStatus === 'LIVE' ? 'danger' : meeting.meetingStatus === 'COMPLETED' ? 'success' : 'info'}>
                {meeting.meetingStatus}
              </Badge>
              <span className="text-xs text-slate-400">ID: {meeting.meetingRoomId}</span>
            </div>
            <h1 className="text-2xl font-extrabold text-white">{meeting.title}</h1>
            {meeting.description && <p className="text-xs text-slate-300">{meeting.description}</p>}
          </div>

          <Button
            variant="secondary"
            size="sm"
            isLoading={isSummarizing}
            onClick={handleGenerateAISummary}
            icon={<Sparkles className="w-4 h-4 text-amber-400" />}
          >
            {summary ? 'Re-Generate AI Intelligence' : 'Generate AI Intelligence'}
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-6 pt-3 border-t border-slate-800 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-brand-400" />
            <span>{new Date(meeting.scheduledStart).toLocaleString()}</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-purple-400" />
            <span>Duration: {meeting.durationSeconds ? `${Math.round(meeting.durationSeconds / 60)} mins` : 'Pending'}</span>
          </div>
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-emerald-400" />
            <span>Organizer: {meeting.organizerId?.name}</span>
          </div>
        </div>
      </Card>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 overflow-x-auto pb-1">
        {[
          { key: 'overview', label: 'Overview', icon: FileText },
          { key: 'summary', label: 'AI Summary', icon: Sparkles },
          { key: 'actions', label: `Action Items (${actionItems.length})`, icon: CheckSquare },
          { key: 'decisions', label: `Decisions (${decisions.length})`, icon: Lightbulb },
          { key: 'transcript', label: 'Transcript', icon: FileText },
          { key: 'chat', label: `Chat History (${messages.length})`, icon: MessageSquare },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-t-xl transition-all border-b-2 whitespace-nowrap ${
                active
                  ? 'border-brand-500 text-brand-400 bg-slate-900/60'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="space-y-6">
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="md:col-span-2 space-y-4">
              <h3 className="text-sm font-bold text-slate-100">Meeting Agenda</h3>
              <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line">
                {meeting.agenda || 'No formal agenda recorded.'}
              </p>

              <h3 className="text-sm font-bold text-slate-100 pt-4 border-t border-slate-800">Executive Summary</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                {summary?.executiveSummary || 'Click "Generate AI Intelligence" above to summarize discussion.'}
              </p>
            </Card>

            <Card className="space-y-4">
              <h3 className="text-sm font-bold text-slate-100">Participants ({meeting.participantIds?.length || 0})</h3>
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {meeting.participantIds?.map((p: any) => (
                  <div key={p._id} className="flex items-center gap-2.5 p-2 bg-slate-950/50 rounded-xl">
                    <Avatar name={p.name} url={p.avatarUrl} size="sm" />
                    <div>
                      <p className="text-xs font-semibold text-slate-200">{p.name}</p>
                      <p className="text-[10px] text-slate-400">{p.jobTitle || p.email}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}

        {activeTab === 'summary' && (
          <Card className="space-y-6">
            {!summary ? (
              <div className="text-center py-8 space-y-3">
                <Sparkles className="w-10 h-10 mx-auto text-amber-400 animate-pulse" />
                <h3 className="text-base font-bold text-slate-100">No AI Summary Generated Yet</h3>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  Extract executive summaries, key points, questions raised, and follow-up tasks using AI.
                </p>
                <Button isLoading={isSummarizing} onClick={handleGenerateAISummary} size="sm">
                  Generate Summary Now
                </Button>
              </div>
            ) : (
              <div className="space-y-6">
                <div>
                  <h3 className="text-sm font-bold text-brand-400 uppercase tracking-wider mb-2">Detailed Summary</h3>
                  <p className="text-xs text-slate-200 leading-relaxed bg-slate-950 p-4 rounded-xl border border-slate-800">
                    {summary.detailedSummary || summary.summary}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-2">Key Discussion Points</h3>
                    <ul className="space-y-2">
                      {summary.keyPoints?.map((kp: string, idx: number) => (
                        <li key={idx} className="text-xs text-slate-300 flex items-start gap-2 bg-slate-950/60 p-2.5 rounded-lg border border-slate-800">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-1.5 shrink-0"></span>
                          <span>{kp}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h3 className="text-xs font-bold text-purple-400 uppercase tracking-wider mb-2">Follow-up Points & Questions</h3>
                    <ul className="space-y-2">
                      {summary.followUpPoints?.map((fp: string, idx: number) => (
                        <li key={idx} className="text-xs text-slate-300 flex items-start gap-2 bg-slate-950/60 p-2.5 rounded-lg border border-slate-800">
                          <span className="w-1.5 h-1.5 rounded-full bg-purple-400 mt-1.5 shrink-0"></span>
                          <span>{fp}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </Card>
        )}

        {activeTab === 'actions' && (
          <Card className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-100">AI-Extracted & Manual Action Items</h3>
              <Button size="sm" onClick={() => navigate('/tasks')}>
                Manage in Tasks
              </Button>
            </div>

            {actionItems.length === 0 ? (
              <p className="text-xs text-slate-500 italic py-6 text-center">No action items extracted for this meeting.</p>
            ) : (
              <div className="space-y-3">
                {actionItems.map((item) => (
                  <div key={item._id} className="flex items-center justify-between p-3.5 bg-slate-950/70 border border-slate-800 rounded-xl">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-100">{item.title}</span>
                        <Badge variant={item.source === 'AI' ? 'purple' : 'default'}>{item.source}</Badge>
                      </div>
                      {item.description && <p className="text-xs text-slate-400">{item.description}</p>}
                    </div>
                    <Badge variant={item.priority === 'URGENT' ? 'danger' : item.priority === 'HIGH' ? 'warning' : 'info'}>
                      {item.priority}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}

        {activeTab === 'decisions' && (
          <Card className="space-y-4">
            <h3 className="text-sm font-bold text-slate-100">Key Decisions Recorded</h3>
            {decisions.length === 0 ? (
              <p className="text-xs text-slate-500 italic py-6 text-center">No key decisions extracted.</p>
            ) : (
              <div className="space-y-3">
                {decisions.map((dec) => (
                  <div key={dec._id} className="p-4 bg-slate-950/70 border border-slate-800 rounded-xl space-y-1">
                    <p className="text-xs font-bold text-emerald-400">{dec.title}</p>
                    <p className="text-xs text-slate-300">{dec.explanation}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}

        {activeTab === 'transcript' && (
          <Card className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-100">Full Speech-to-Text Transcript</h3>
                <p className="mt-1 text-xs text-slate-400">Upload an audio recording to generate a transcript.</p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  aria-label="Meeting audio recording"
                  type="file"
                  accept="audio/*"
                  onChange={(event) => setRecordingFile(event.target.files?.[0] ?? null)}
                  className="max-w-56 text-xs text-slate-300 file:mr-2 file:rounded-lg file:border-0 file:bg-slate-800 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-slate-200"
                />
                <Button size="sm" disabled={!recordingFile} isLoading={isTranscribing} onClick={handleTranscribeRecording}>
                  Transcribe
                </Button>
              </div>
            </div>
            <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-300 leading-relaxed font-mono whitespace-pre-wrap max-h-96 overflow-y-auto">
              {transcript?.fullText || 'No transcript generated yet.'}
            </div>
          </Card>
        )}

        {activeTab === 'chat' && (
          <Card className="space-y-3">
            <h3 className="text-sm font-bold text-slate-100">In-Meeting Chat History</h3>
            {messages.length === 0 ? (
              <p className="text-xs text-slate-500 italic py-6 text-center">No messages sent during meeting.</p>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
                {messages.map((msg) => (
                  <div key={msg._id} className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-brand-400">{msg.senderId?.name || 'User'}</span>
                      <span className="text-[10px] text-slate-500">{new Date(msg.createdAt).toLocaleTimeString()}</span>
                    </div>
                    <p className="text-slate-200">{msg.body}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}
      </div>
    </div>
  );
};
