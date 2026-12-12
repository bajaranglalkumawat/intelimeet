import React, { useEffect, useState } from 'react';
import { api } from '../lib/axios';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Avatar } from '../components/ui/Avatar';
import { Shield, Users, Building2, Video, Activity, Ban, CheckCircle } from 'lucide-react';

export const AdminPage: React.FC = () => {
  const [stats, setStats] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [orgs, setOrgs] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'users' | 'organizations' | 'logs'>('users');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadAdminData();
  }, []);

  async function loadAdminData() {
    setIsLoading(true);
    try {
      const [sRes, uRes, oRes, lRes]: any[] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/users'),
        api.get('/admin/organizations'),
        api.get('/admin/logs'),
      ]);
      setStats(sRes.data);
      setUsers(uRes.data || []);
      setOrgs(oRes.data || []);
      setLogs(lRes.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }

  const handleToggleDisable = async (userId: string, currentStatus: boolean) => {
    try {
      await api.patch(`/admin/users/${userId}/disable`, { isDisabled: !currentStatus });
      loadAdminData();
    } catch (err: any) {
      alert(err.message || 'Failed to update user status');
    }
  };

  const handleRoleChange = async (userId: string, newRole: string) => {
    try {
      await api.patch(`/admin/users/${userId}/role`, { role: newRole });
      loadAdminData();
    } catch (err: any) {
      alert(err.message || 'Failed to update user role');
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
          <Shield className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-2xl font-extrabold text-slate-100">Super Admin Control Center</h1>
          <p className="text-xs text-slate-400">Platform-wide system management, users, and audit logs</p>
        </div>
      </div>

      {/* System Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-5">
        <Card className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400">Total Platform Users</p>
            <h3 className="text-2xl font-bold text-slate-100 mt-1">{stats?.totalUsers || 0}</h3>
          </div>
          <Users className="w-6 h-6 text-brand-400" />
        </Card>

        <Card className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400">Organizations</p>
            <h3 className="text-2xl font-bold text-slate-100 mt-1">{stats?.totalOrganizations || 0}</h3>
          </div>
          <Building2 className="w-6 h-6 text-purple-400" />
        </Card>

        <Card className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400">Total Meetings</p>
            <h3 className="text-2xl font-bold text-slate-100 mt-1">{stats?.totalMeetings || 0}</h3>
          </div>
          <Video className="w-6 h-6 text-emerald-400" />
        </Card>

        <Card className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400">Disabled Users</p>
            <h3 className="text-2xl font-bold text-rose-400 mt-1">{stats?.disabledUsers || 0}</h3>
          </div>
          <Ban className="w-6 h-6 text-rose-400" />
        </Card>
      </div>

      {/* Admin Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-1">
        {[
          { key: 'users', label: `Users (${users.length})` },
          { key: 'organizations', label: `Organizations (${orgs.length})` },
          { key: 'logs', label: `Audit Logs (${logs.length})` },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as any)}
            className={`px-4 py-2 text-xs font-semibold rounded-t-xl transition-all border-b-2 ${
              activeTab === tab.key
                ? 'border-amber-500 text-amber-400 bg-slate-900/60'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Panels */}
      {activeTab === 'users' && (
        <Card className="divide-y divide-slate-800">
          {users.map((u) => (
            <div key={u._id} className="py-3 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Avatar name={u.name} url={u.avatarUrl} size="md" />
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-bold text-slate-100">{u.name}</p>
                    {u.isDisabled && <Badge variant="danger">DISABLED</Badge>}
                  </div>
                  <p className="text-[11px] text-slate-400">{u.email}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <select
                  value={u.role}
                  onChange={(e) => handleRoleChange(u._id, e.target.value)}
                  className="bg-slate-950 text-slate-200 border border-slate-800 rounded-lg px-2.5 py-1 text-xs"
                >
                  <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                  <option value="ORG_ADMIN">ORG_ADMIN</option>
                  <option value="MANAGER">MANAGER</option>
                  <option value="MEMBER">MEMBER</option>
                </select>

                <Button
                  variant={u.isDisabled ? 'success' : 'danger'}
                  size="sm"
                  onClick={() => handleToggleDisable(u._id, u.isDisabled)}
                >
                  {u.isDisabled ? 'Enable' : 'Disable'}
                </Button>
              </div>
            </div>
          ))}
        </Card>
      )}

      {activeTab === 'organizations' && (
        <Card className="divide-y divide-slate-800">
          {orgs.map((o) => (
            <div key={o._id} className="py-3 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-slate-100">{o.name}</p>
                {o.description && <p className="text-[11px] text-slate-400">{o.description}</p>}
                <p className="text-[10px] text-slate-500 mt-0.5">Owner: {o.ownerId?.name || o.ownerId?.email}</p>
              </div>
              <Badge variant="info">Active</Badge>
            </div>
          ))}
        </Card>
      )}

      {activeTab === 'logs' && (
        <Card className="divide-y divide-slate-800">
          {logs.map((log) => (
            <div key={log._id} className="py-2.5 flex items-center justify-between text-xs">
              <div className="space-y-0.5">
                <p className="font-semibold text-slate-200">
                  {log.userId?.name || 'User'} <span className="text-brand-400">{log.action}</span> ({log.resource})
                </p>
                <p className="text-[10px] text-slate-500">{new Date(log.createdAt).toLocaleString()}</p>
              </div>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
};
