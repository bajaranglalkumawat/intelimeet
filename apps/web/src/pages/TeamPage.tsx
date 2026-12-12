import React, { useEffect, useState } from 'react';
import { api } from '../lib/axios';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Avatar } from '../components/ui/Avatar';
import { Modal } from '../components/ui/Modal';
import { Input } from '../components/ui/Input';
import { Users, UserPlus, Shield, Trash2, Mail, Plus } from 'lucide-react';
import { useAuthStore } from '../store/authStore';

export const TeamPage: React.FC = () => {
  const { currentOrg, user } = useAuthStore();
  const [members, setMembers] = useState<any[]>([]);
  const [teams, setTeams] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Invite modal
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('MEMBER');

  // Create team modal
  const [isTeamOpen, setIsTeamOpen] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [teamDesc, setTeamDesc] = useState('');

  useEffect(() => {
    if (currentOrg) loadData();
  }, [currentOrg]);

  async function loadData() {
    setIsLoading(true);
    try {
      const [mRes, tRes]: any[] = await Promise.all([
        api.get(`/organizations/${currentOrg?._id}/members`),
        api.get(`/organizations/${currentOrg?._id}/teams`),
      ]);
      setMembers(mRes.data || []);
      setTeams(tRes.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentOrg) return;
    try {
      await api.post(`/organizations/${currentOrg._id}/invitations`, {
        email: inviteEmail,
        role: inviteRole,
      });
      alert(`Invitation sent to ${inviteEmail}!`);
      setIsInviteOpen(false);
      setInviteEmail('');
    } catch (err: any) {
      alert(err.message || 'Failed to send invitation');
    }
  };

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentOrg) return;
    try {
      await api.post(`/organizations/${currentOrg._id}/teams`, {
        name: teamName,
        description: teamDesc,
      });
      setIsTeamOpen(false);
      setTeamName('');
      setTeamDesc('');
      loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to create team');
    }
  };

  const handleRoleChange = async (memberId: string, role: string) => {
    if (!currentOrg) return;
    try {
      await api.patch(`/organizations/${currentOrg._id}/members/${memberId}`, { role });
      loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to change role');
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    if (!currentOrg || !confirm('Remove member from organization?')) return;
    try {
      await api.delete(`/organizations/${currentOrg._id}/members/${memberId}`);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to remove member');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-100">Team Workspace & Members</h1>
          <p className="text-xs text-slate-400">Manage role-based access, teams, and invitations</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={() => setIsTeamOpen(true)} icon={<Plus className="w-4 h-4" />}>
            Create Team
          </Button>
          <Button onClick={() => setIsInviteOpen(true)} icon={<UserPlus className="w-4 h-4" />}>
            Invite Member
          </Button>
        </div>
      </div>

      {/* Teams Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {teams.map((t) => (
          <Card key={t._id} className="space-y-2">
            <h3 className="text-sm font-bold text-slate-100">{t.name}</h3>
            {t.description && <p className="text-xs text-slate-400">{t.description}</p>}
            <p className="text-[11px] text-slate-500 pt-2 border-t border-slate-800">{t.memberIds?.length || 0} Members assigned</p>
          </Card>
        ))}
      </div>

      {/* Organization Members Table */}
      <Card className="space-y-4">
        <h3 className="text-sm font-bold text-slate-100">Organization Members ({members.length})</h3>

        {isLoading ? (
          <div className="flex justify-center py-8">
            <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : (
          <div className="divide-y divide-slate-800">
            {members.map((m) => {
              const memberUser = m.userId;
              return (
                <div key={m._id} className="py-3 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <Avatar name={memberUser?.name || 'User'} url={memberUser?.avatarUrl} size="md" />
                    <div>
                      <p className="text-xs font-bold text-slate-100">{memberUser?.name}</p>
                      <p className="text-[11px] text-slate-400">{memberUser?.email}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <select
                      value={m.role}
                      onChange={(e) => handleRoleChange(m._id, e.target.value)}
                      className="bg-slate-950 text-slate-200 border border-slate-800 rounded-lg px-2.5 py-1 text-xs"
                    >
                      <option value="ORG_ADMIN">ORG_ADMIN</option>
                      <option value="MANAGER">MANAGER</option>
                      <option value="MEMBER">MEMBER</option>
                    </select>

                    <button
                      onClick={() => handleRemoveMember(m._id)}
                      className="p-1.5 text-slate-500 hover:text-rose-400 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Invite Member Modal */}
      <Modal isOpen={isInviteOpen} onClose={() => setIsInviteOpen(false)} title="Invite Team Member">
        <form onSubmit={handleInvite} className="space-y-4">
          <Input label="Email Address" type="email" placeholder="colleague@company.com" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} icon={<Mail className="w-4 h-4" />} required />
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">Role</label>
            <select value={inviteRole} onChange={(e) => setInviteRole(e.target.value)} className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-100">
              <option value="MEMBER">Member</option>
              <option value="MANAGER">Manager</option>
              <option value="ORG_ADMIN">Org Admin</option>
            </select>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
            <Button variant="ghost" type="button" onClick={() => setIsInviteOpen(false)}>Cancel</Button>
            <Button type="submit">Send Invitation</Button>
          </div>
        </form>
      </Modal>

      {/* Create Team Modal */}
      <Modal isOpen={isTeamOpen} onClose={() => setIsTeamOpen(false)} title="Create New Team">
        <form onSubmit={handleCreateTeam} className="space-y-4">
          <Input label="Team Name" placeholder="e.g. Frontend Engineering" value={teamName} onChange={(e) => setTeamName(e.target.value)} required />
          <Input label="Description" placeholder="Team scope" value={teamDesc} onChange={(e) => setTeamDesc(e.target.value)} />
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
            <Button variant="ghost" type="button" onClick={() => setIsTeamOpen(false)}>Cancel</Button>
            <Button type="submit">Create Team</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
