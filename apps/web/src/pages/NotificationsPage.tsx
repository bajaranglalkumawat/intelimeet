import React, { useEffect, useState } from 'react';
import { api } from '../lib/axios';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Bell, CheckCheck, Video, CheckSquare, Shield } from 'lucide-react';

export const NotificationsPage: React.FC = () => {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchNotifications();
  }, []);

  async function fetchNotifications() {
    setIsLoading(true);
    try {
      const res: any = await api.get('/notifications');
      setNotifications(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      fetchNotifications();
    } catch (err) {
      console.error(err);
    }
  };

  const markRead = async (id: string) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      fetchNotifications();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-100">Notifications</h1>
          <p className="text-xs text-slate-400">Meeting invites, task assignments, and system updates</p>
        </div>
        <Button variant="outline" size="sm" onClick={markAllRead} icon={<CheckCheck className="w-4 h-4" />}>
          Mark All Read
        </Button>
      </div>

      <Card className="divide-y divide-slate-800">
        {isLoading ? (
          <div className="flex justify-center py-8">
            <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : notifications.length === 0 ? (
          <div className="text-center py-12 space-y-2">
            <Bell className="w-10 h-10 mx-auto text-slate-600" />
            <p className="text-xs text-slate-400">No notifications found.</p>
          </div>
        ) : (
          notifications.map((n) => (
            <div
              key={n._id}
              onClick={() => markRead(n._id)}
              className={`p-4 flex items-start justify-between gap-4 cursor-pointer transition-colors ${
                !n.read ? 'bg-brand-950/20' : 'hover:bg-slate-950/40'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-slate-800 flex items-center justify-center shrink-0 text-brand-400 mt-0.5">
                  {n.type?.includes('MEETING') ? <Video className="w-4 h-4" /> : <CheckSquare className="w-4 h-4" />}
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-bold text-slate-100">{n.title || n.type}</p>
                    {!n.read && <span className="w-2 h-2 rounded-full bg-brand-500"></span>}
                  </div>
                  <p className="text-xs text-slate-300">{n.body}</p>
                  <p className="text-[10px] text-slate-500">{new Date(n.createdAt).toLocaleString()}</p>
                </div>
              </div>
            </div>
          ))
        )}
      </Card>
    </div>
  );
};
