import React, { useEffect, useState } from 'react';
import { api } from '../lib/axios';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Avatar } from '../components/ui/Avatar';
import {
  Video,
  Calendar,
  CheckCircle2,
  Clock,
  Users,
  Plus,
  ArrowUpRight,
  TrendingUp,
  Activity,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

export const DashboardPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    async function loadDashboard() {
      try {
        const res: any = await api.get('/analytics/dashboard');
        setData(res.data);
      } catch (err) {
        console.error('Failed to load dashboard:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadDashboard();
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const taskPieData = [
    { name: 'Completed', value: data?.completedTasks || 0, color: '#10b981' },
    { name: 'Pending', value: data?.pendingTasks || 0, color: '#f59e0b' },
    { name: 'Urgent', value: data?.urgentTasks || 0, color: '#f43f5e' },
  ];

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-gradient-to-r from-brand-950 via-slate-900 to-indigo-950 border border-brand-500/20 rounded-3xl p-6 md:p-8 shadow-xl">
        <div className="space-y-1">
          <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
            IntellMeet Executive Command Center
          </h1>
          <p className="text-xs md:text-sm text-slate-300">
            Real-time meeting intelligence, AI action extraction, and team productivity analytics.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button onClick={() => navigate('/meetings')} icon={<Plus className="w-4 h-4" />}>
            New Meeting
          </Button>
        </div>
      </div>

      {/* Key Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <Card className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400">Total Meetings</p>
            <h3 className="text-2xl font-bold text-slate-100 mt-1">{data?.totalMeetings || 0}</h3>
            <p className="text-[11px] text-emerald-400 flex items-center gap-1 mt-1">
              <TrendingUp className="w-3 h-3" /> {data?.upcomingMeetings || 0} upcoming
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-brand-500/10 border border-brand-500/20 text-brand-400 flex items-center justify-center">
            <Video className="w-6 h-6" />
          </div>
        </Card>

        <Card className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400">Meeting Hours</p>
            <h3 className="text-2xl font-bold text-slate-100 mt-1">{data?.totalDurationHours || 0} hrs</h3>
            <p className="text-[11px] text-slate-400 mt-1">Avg {data?.avgDurationMinutes || 0} mins / meeting</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center">
            <Clock className="w-6 h-6" />
          </div>
        </Card>

        <Card className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400">Pending Action Items</p>
            <h3 className="text-2xl font-bold text-slate-100 mt-1">{data?.pendingTasks || 0}</h3>
            <p className="text-[11px] text-amber-400 mt-1">{data?.taskCompletionRate || 0}% Completion Rate</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </Card>

        <Card className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400">Team Members</p>
            <h3 className="text-2xl font-bold text-slate-100 mt-1">{data?.teamMembers || 1}</h3>
            <p className="text-[11px] text-emerald-400 mt-1">Active workspace</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
        </Card>
      </div>

      {/* Analytics Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Meetings per week bar chart */}
        <Card className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-100">Meetings Activity Trend</h3>
              <p className="text-xs text-slate-400">Daily scheduled & completed meetings for past 7 days</p>
            </div>
            <Activity className="w-5 h-5 text-brand-400" />
          </div>
          <div className="h-64 w-full pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.meetingsPerWeek || []}>
                <XAxis dataKey="day" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }}
                />
                <Bar dataKey="count" fill="#0c8ce9" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Task Completion Breakdown */}
        <Card className="space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-100">Task Status Breakdown</h3>
            <p className="text-xs text-slate-400">AI-extracted and manual action items</p>
          </div>
          <div className="h-52 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={taskPieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={70}>
                  {taskPieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex items-center justify-around text-xs border-t border-slate-800 pt-3">
            <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> Completed ({data?.completedTasks || 0})</div>
            <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span> Pending ({data?.pendingTasks || 0})</div>
          </div>
        </Card>
      </div>

      {/* Recent Meetings & Activity Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Meetings */}
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-100">Recent Meetings</h3>
            <Link to="/meetings" className="text-xs text-brand-400 hover:underline flex items-center gap-1 font-semibold">
              View all <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-3">
            {(!data?.recentMeetings || data.recentMeetings.length === 0) ? (
              <p className="text-xs text-slate-500 italic py-4">No recent meetings scheduled.</p>
            ) : (
              data.recentMeetings.map((m: any) => (
                <div
                  key={m._id}
                  onClick={() => navigate(`/meetings/${m._id}`)}
                  className="flex items-center justify-between p-3.5 bg-slate-950/60 hover:bg-slate-800/80 rounded-xl border border-slate-800 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <Avatar name={m.organizerId?.name || 'Organizer'} url={m.organizerId?.avatarUrl} size="sm" />
                    <div>
                      <h4 className="text-xs font-semibold text-slate-100">{m.title}</h4>
                      <p className="text-[11px] text-slate-400 flex items-center gap-1.5 mt-0.5">
                        <Calendar className="w-3 h-3" /> {new Date(m.scheduledStart).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <Badge variant={m.meetingStatus === 'LIVE' ? 'danger' : m.meetingStatus === 'COMPLETED' ? 'success' : 'info'}>
                    {m.meetingStatus}
                  </Badge>
                </div>
              ))
            )}
          </div>
        </Card>

        {/* Audit & System Activity */}
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-100">Audit Trail & Activity Log</h3>
            <span className="text-[11px] text-slate-500">Real-time system events</span>
          </div>

          <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
            {(!data?.recentActivities || data.recentActivities.length === 0) ? (
              <p className="text-xs text-slate-500 italic py-4">No activity logs recorded.</p>
            ) : (
              data.recentActivities.map((act: any) => (
                <div key={act._id} className="flex items-start gap-3 p-3 bg-slate-950/40 rounded-xl border border-slate-800/60">
                  <div className="w-7 h-7 rounded-lg bg-slate-800 flex items-center justify-center shrink-0 text-slate-400 mt-0.5">
                    <Activity className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-xs space-y-0.5">
                    <p className="font-semibold text-slate-200">
                      {act.userId?.name || 'User'} <span className="text-brand-400 font-normal">{act.action}</span>
                    </p>
                    <p className="text-[10px] text-slate-500">{new Date(act.createdAt).toLocaleString()}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};
