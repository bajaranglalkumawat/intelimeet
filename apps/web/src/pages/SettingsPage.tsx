import React, { useState } from 'react';
import { useAuthStore } from '../store/authStore';
import { api } from '../lib/axios';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Building2, Cpu, HardDrive, Bell } from 'lucide-react';

export const SettingsPage: React.FC = () => {
  const { currentOrg, fetchOrganizations } = useAuthStore();
  const [name, setName] = useState(currentOrg?.name || '');
  const [description, setDescription] = useState(currentOrg?.description || '');
  const [isUpdating, setIsUpdating] = useState(false);

  const handleUpdateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentOrg) return;
    setIsUpdating(true);
    try {
      await api.patch(`/organizations/${currentOrg._id}`, { name, description });
      await fetchOrganizations();
      alert('Organization settings updated!');
    } catch (err: any) {
      alert(err.message || 'Failed to update organization');
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-100">Organization Settings & AI Providers</h1>
        <p className="text-xs text-slate-400">Configure organization profile, integrations, and storage options</p>
      </div>

      <Card className="space-y-4">
        <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
          <Building2 className="w-4 h-4 text-brand-400" /> Organization Details
        </h3>

        <form onSubmit={handleUpdateOrg} className="space-y-4">
          <Input label="Organization Name" value={name} onChange={(e) => setName(e.target.value)} required />
          <Input label="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
          <Button type="submit" isLoading={isUpdating}>
            Save Organization
          </Button>
        </form>
      </Card>

      <Card className="space-y-4">
        <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
          <Cpu className="w-4 h-4 text-purple-400" /> AI Abstraction Provider Status
        </h3>

        <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-300">Active Provider:</span>
            <span className="px-2.5 py-0.5 rounded-full bg-brand-950 text-brand-400 border border-brand-800 font-bold">OpenAI API (GPT-4o-mini / Whisper)</span>
          </div>
          <p className="text-slate-400 leading-relaxed">
            AI requests are processed through the backend AIService abstraction layer. Custom LLM providers (Anthropic, Azure OpenAI, Ollama) can be added without changing frontend logic.
          </p>
        </div>
      </Card>
    </div>
  );
};
