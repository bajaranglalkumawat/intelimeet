import React, { useEffect, useState } from 'react';
import { api } from '../lib/axios';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Plus, Clock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const CalendarPage: React.FC = () => {
  const [meetings, setMeetings] = useState<any[]>([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    async function loadMeetings() {
      try {
        const res: any = await api.get('/meetings');
        setMeetings(res.data || []);
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    }
    loadMeetings();
  }, []);

  const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
  const firstDayOfWeek = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay();

  const prevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const monthName = currentDate.toLocaleString('default', { month: 'long', year: 'numeric' });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-100">Meeting Calendar</h1>
          <p className="text-xs text-slate-400">Timezone-aware scheduled meetings view</p>
        </div>
        <div className="flex items-center gap-3">
          <Button onClick={() => navigate('/meetings')} icon={<Plus className="w-4 h-4" />}>
            Schedule Meeting
          </Button>
        </div>
      </div>

      <Card className="space-y-6">
        {/* Month Navigation */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <CalendarIcon className="w-5 h-5 text-brand-400" />
            <h2 className="text-lg font-bold text-slate-100">{monthName}</h2>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={prevMonth} icon={<ChevronLeft className="w-4 h-4" />}></Button>
            <Button variant="outline" size="sm" onClick={() => setCurrentDate(new Date())}>Today</Button>
            <Button variant="outline" size="sm" onClick={nextMonth} icon={<ChevronRight className="w-4 h-4" />}></Button>
          </div>
        </div>

        {/* Days of Week Header */}
        <div className="grid grid-cols-7 gap-2 text-center text-xs font-bold text-slate-400 uppercase tracking-wider">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
            <div key={day} className="py-2">{day}</div>
          ))}
        </div>

        {/* Month Grid */}
        <div className="grid grid-cols-7 gap-2">
          {Array.from({ length: firstDayOfWeek }).map((_, idx) => (
            <div key={`empty-${idx}`} className="h-28 bg-slate-950/20 rounded-xl border border-slate-800/30"></div>
          ))}

          {Array.from({ length: daysInMonth }).map((_, idx) => {
            const dayNum = idx + 1;
            const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
            const dayMeetings = meetings.filter(
              (m) => m.scheduledStart && m.scheduledStart.startsWith(dateStr),
            );

            const isToday =
              dayNum === new Date().getDate() &&
              currentDate.getMonth() === new Date().getMonth() &&
              currentDate.getFullYear() === new Date().getFullYear();

            return (
              <div
                key={dayNum}
                className={`h-28 p-2 rounded-xl border transition-all flex flex-col justify-between overflow-hidden ${
                  isToday ? 'bg-brand-950/30 border-brand-500/50' : 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-bold ${isToday ? 'text-brand-400' : 'text-slate-300'}`}>
                    {dayNum}
                  </span>
                  {dayMeetings.length > 0 && (
                    <Badge variant="info" className="text-[9px] px-1.5 py-0">{dayMeetings.length}</Badge>
                  )}
                </div>

                <div className="space-y-1 overflow-y-auto">
                  {dayMeetings.slice(0, 2).map((m) => (
                    <div
                      key={m._id}
                      onClick={() => navigate(`/meetings/${m._id}`)}
                      className="p-1 rounded bg-brand-600/20 border border-brand-500/30 text-[10px] text-brand-300 truncate cursor-pointer hover:bg-brand-600/40"
                    >
                      {m.title}
                    </div>
                  ))}
                  {dayMeetings.length > 2 && (
                    <span className="text-[9px] text-slate-500">+{dayMeetings.length - 2} more</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
};
