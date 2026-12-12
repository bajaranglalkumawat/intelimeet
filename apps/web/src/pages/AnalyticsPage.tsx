import React, { useEffect, useState } from 'react';
import { api } from '../lib/axios';
import { Card } from '../components/ui/Card';
import { BarChart3, TrendingUp, Clock, CheckCircle2, Users } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, LineChart, Line } from 'recharts';

export const AnalyticsPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchAnalytics() {
      try {
        const res: any = await api.get('/analytics/dashboard');
        setData(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    }
    fetchAnalytics();
  }, []);

  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-100">Productivity & Meeting Analytics</h1>
        <p className="text-xs text-slate-400">Deep insights into team meeting efficiency and action item completion rate</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <Card>
          <p className="text-xs font-semibold text-slate-400">Meeting Completion Rate</p>
          <h3 className="text-2xl font-bold text-emerald-400 mt-1">
            {data?.totalMeetings ? Math.round(((data.completedMeetings || 0) / data.totalMeetings) * 100) : 0}%
          </h3>
          <p className="text-[11px] text-slate-400 mt-1">{data?.completedMeetings || 0} of {data?.totalMeetings || 0} completed</p>
        </Card>

        <Card>
          <p className="text-xs font-semibold text-slate-400">Task Completion Rate</p>
          <h3 className="text-2xl font-bold text-brand-400 mt-1">{data?.taskCompletionRate || 0}%</h3>
          <p className="text-[11px] text-slate-400 mt-1">{data?.completedTasks || 0} tasks finished</p>
        </Card>

        <Card>
          <p className="text-xs font-semibold text-slate-400">Avg Duration / Meeting</p>
          <h3 className="text-2xl font-bold text-purple-400 mt-1">{data?.avgDurationMinutes || 0} mins</h3>
          <p className="text-[11px] text-slate-400 mt-1">{data?.totalDurationHours || 0} total hours spent</p>
        </Card>
      </div>

      <Card className="space-y-4">
        <h3 className="text-sm font-bold text-slate-100">Meetings Volume & Duration Trend</h3>
        <div className="h-72 w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data?.meetingsPerWeek || []}>
              <XAxis dataKey="day" stroke="#64748b" fontSize={11} />
              <YAxis stroke="#64748b" fontSize={11} />
              <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }} />
              <Bar dataKey="count" fill="#0c8ce9" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
};
