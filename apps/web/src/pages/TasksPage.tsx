import React, { useEffect, useState } from 'react';
import { api } from '../lib/axios';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Avatar } from '../components/ui/Avatar';
import { Modal } from '../components/ui/Modal';
import { Input } from '../components/ui/Input';
import {
  CheckSquare,
  Plus,
  Filter,
  Sparkles,
  LayoutGrid,
  List as ListIcon,
  Trash2,
  Calendar,
  MessageSquare,
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';

export const TasksPage: React.FC = () => {
  const [tasks, setTasks] = useState<any[]>([]);
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [comments, setComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState('');

  const { currentOrg } = useAuthStore();

  // Create task form
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('MEDIUM');
  const [dueDate, setDueDate] = useState('');

  useEffect(() => {
    fetchTasks();
  }, [currentOrg]);

  async function fetchTasks() {
    setIsLoading(true);
    try {
      const url = currentOrg ? `/tasks?organizationId=${currentOrg._id}` : '/tasks';
      const res: any = await api.get(url);
      setTasks(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentOrg) return alert('Select an organization first.');
    try {
      await api.post('/tasks', {
        title,
        description,
        organizationId: currentOrg._id,
        priority,
        dueDate: dueDate ? new Date(dueDate).toISOString() : undefined,
      });
      setIsModalOpen(false);
      setTitle('');
      setDescription('');
      fetchTasks();
    } catch (err: any) {
      alert(err.message || 'Failed to create task');
    }
  };

  const handleStatusChange = async (taskId: string, newStatus: string) => {
    try {
      await api.patch(`/tasks/${taskId}`, { status: newStatus });
      fetchTasks();
    } catch (err: any) {
      alert(err.message || 'Failed to update task');
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!confirm('Delete this action item?')) return;
    try {
      await api.delete(`/tasks/${taskId}`);
      fetchTasks();
    } catch (err: any) {
      alert(err.message || 'Failed to delete task');
    }
  };

  const openCommentsModal = async (task: any) => {
    setSelectedTask(task);
    try {
      const res: any = await api.get(`/tasks/${task._id}/comments`);
      setComments(res.data || []);
    } catch {
      setComments([]);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || !selectedTask) return;
    try {
      const res: any = await api.post(`/tasks/${selectedTask._id}/comments`, { body: newComment.trim() });
      setComments([...comments, res.data]);
      setNewComment('');
    } catch (err: any) {
      alert(err.message || 'Failed to add comment');
    }
  };

  const columns = [
    { key: 'TODO', title: 'To Do', color: 'border-slate-700' },
    { key: 'IN_PROGRESS', title: 'In Progress', color: 'border-brand-500' },
    { key: 'COMPLETED', title: 'Completed', color: 'border-emerald-500' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-100">Tasks & AI Action Items</h1>
          <p className="text-xs text-slate-400">Track and assign meeting action items and deliverables</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center bg-slate-900 border border-slate-800 rounded-xl p-1 text-xs">
            <button
              onClick={() => setViewMode('kanban')}
              className={`px-3 py-1 rounded-lg font-semibold flex items-center gap-1.5 ${
                viewMode === 'kanban' ? 'bg-brand-600 text-white' : 'text-slate-400'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" /> Board
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`px-3 py-1 rounded-lg font-semibold flex items-center gap-1.5 ${
                viewMode === 'list' ? 'bg-brand-600 text-white' : 'text-slate-400'
              }`}
            >
              <ListIcon className="w-3.5 h-3.5" /> List
            </button>
          </div>
          <Button onClick={() => setIsModalOpen(true)} icon={<Plus className="w-4 h-4" />}>
            New Task
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : viewMode === 'kanban' ? (
        /* Kanban Board View */
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {columns.map((col) => {
            const colTasks = tasks.filter((t) => t.status === col.key);
            return (
              <div key={col.key} className="space-y-4">
                <div className={`flex items-center justify-between pb-2 border-b-2 ${col.color}`}>
                  <h3 className="text-sm font-bold text-slate-200">{col.title}</h3>
                  <Badge variant="default">{colTasks.length}</Badge>
                </div>

                <div className="space-y-3">
                  {colTasks.map((task) => (
                    <Card key={task._id} className="space-y-3 hover:border-slate-700 transition-all">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Badge variant={task.source === 'AI' ? 'purple' : 'default'}>
                            {task.source === 'AI' ? <Sparkles className="w-3 h-3 inline mr-1" /> : null}
                            {task.source}
                          </Badge>
                          <Badge variant={task.priority === 'URGENT' ? 'danger' : task.priority === 'HIGH' ? 'warning' : 'info'}>
                            {task.priority}
                          </Badge>
                        </div>
                        <button onClick={() => handleDeleteTask(task._id)} className="text-slate-500 hover:text-rose-400 p-1">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div>
                        <h4 className="text-xs font-bold text-slate-100">{task.title}</h4>
                        {task.description && <p className="text-xs text-slate-400 mt-1 line-clamp-2">{task.description}</p>}
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-[11px] text-slate-400">
                        <select
                          value={task.status}
                          onChange={(e) => handleStatusChange(task._id, e.target.value)}
                          className="bg-slate-950 text-slate-300 border border-slate-800 rounded px-2 py-1 text-[11px] focus:outline-none"
                        >
                          <option value="TODO">To Do</option>
                          <option value="IN_PROGRESS">In Progress</option>
                          <option value="COMPLETED">Completed</option>
                        </select>

                        <button
                          onClick={() => openCommentsModal(task)}
                          className="flex items-center gap-1 hover:text-slate-200"
                        >
                          <MessageSquare className="w-3 h-3" /> Comments
                        </button>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* List View */
        <Card className="divide-y divide-slate-800">
          {tasks.map((task) => (
            <div key={task._id} className="py-3 flex items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-100">{task.title}</span>
                  <Badge variant={task.source === 'AI' ? 'purple' : 'default'}>{task.source}</Badge>
                  <Badge variant={task.priority === 'URGENT' ? 'danger' : 'warning'}>{task.priority}</Badge>
                </div>
                {task.description && <p className="text-xs text-slate-400">{task.description}</p>}
              </div>

              <div className="flex items-center gap-3">
                <select
                  value={task.status}
                  onChange={(e) => handleStatusChange(task._id, e.target.value)}
                  className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1 text-xs text-slate-200"
                >
                  <option value="TODO">To Do</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="COMPLETED">Completed</option>
                </select>

                <button onClick={() => handleDeleteTask(task._id)} className="text-slate-500 hover:text-rose-400 p-1">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </Card>
      )}

      {/* Create Task Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Create New Task">
        <form onSubmit={handleCreateTask} className="space-y-4">
          <Input label="Task Title" placeholder="e.g. Optimize WebRTC TURN server configuration" value={title} onChange={(e) => setTitle(e.target.value)} required />
          <Input label="Description" placeholder="Detailed requirements" value={description} onChange={(e) => setDescription(e.target.value)} />
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">Priority</label>
            <select value={priority} onChange={(e) => setPriority(e.target.value)} className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-100">
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="URGENT">Urgent</option>
            </select>
          </div>
          <Input label="Due Date" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
            <Button variant="ghost" type="button" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button type="submit">Save Task</Button>
          </div>
        </form>
      </Modal>

      {/* Task Comments Modal */}
      {selectedTask && (
        <Modal isOpen={Boolean(selectedTask)} onClose={() => setSelectedTask(null)} title={`Comments: ${selectedTask.title}`}>
          <div className="space-y-4">
            <div className="space-y-3 max-h-60 overflow-y-auto">
              {comments.length === 0 ? (
                <p className="text-xs text-slate-500 italic">No comments yet.</p>
              ) : (
                comments.map((c) => (
                  <div key={c._id} className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-brand-400">{c.userId?.name || 'User'}</span>
                      <span className="text-[10px] text-slate-500">{new Date(c.createdAt).toLocaleTimeString()}</span>
                    </div>
                    <p className="text-slate-200">{c.body}</p>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleAddComment} className="flex gap-2">
              <Input placeholder="Write a comment..." value={newComment} onChange={(e) => setNewComment(e.target.value)} />
              <Button type="submit" size="sm">Post</Button>
            </form>
          </div>
        </Modal>
      )}
    </div>
  );
};
