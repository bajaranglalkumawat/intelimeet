import { createTaskSchema, updateTaskSchema, createTaskCommentSchema } from '@intellmeet/shared';
import { ActionItem, TaskComment } from '../models/index.js';
import { NotFoundError } from '../utils/errors.js';
import { requireMembership } from './orgService.js';
import { audit } from './auditService.js';

export async function createTask(userId: string, input: unknown) {
  const data = createTaskSchema.parse(input);
  await requireMembership(data.organizationId, userId);
  const task = await ActionItem.create({
    ...data,
    createdById: userId,
    dueDate: data.dueDate ? new Date(data.dueDate) : undefined,
    source: 'MANUAL',
  });
  await audit({
    userId,
    organizationId: data.organizationId,
    action: 'TASK_CREATED',
    resource: 'ActionItem',
    resourceId: String(task._id),
  });
  return task;
}

export async function listTasks(userId: string, organizationId?: string, meetingId?: string, assigneeId?: string, status?: string) {
  const q: Record<string, unknown> = {};
  if (organizationId) {
    await requireMembership(organizationId, userId);
    q.organizationId = organizationId;
  }
  if (meetingId) q.meetingId = meetingId;
  if (assigneeId) q.assigneeId = assigneeId;
  if (status) q.status = status;

  return ActionItem.find(q)
    .populate('assigneeId', 'name email avatarUrl')
    .populate('createdById', 'name email avatarUrl')
    .populate('meetingId', 'title')
    .sort({ createdAt: -1 });
}

export async function getTask(id: string, userId: string) {
  const task = await ActionItem.findById(id)
    .populate('assigneeId', 'name email avatarUrl')
    .populate('createdById', 'name email avatarUrl')
    .populate('meetingId', 'title');
  if (!task) throw new NotFoundError('Task not found');
  await requireMembership(String(task.organizationId), userId);
  return task;
}

export async function updateTask(id: string, userId: string, input: unknown) {
  const task = await getTask(id, userId);
  const data = updateTaskSchema.parse(input);
  const updated = await ActionItem.findByIdAndUpdate(
    id,
    {
      ...data,
      dueDate: data.dueDate === null ? null : data.dueDate ? new Date(data.dueDate) : task.dueDate,
    },
    { new: true },
  )
    .populate('assigneeId', 'name email avatarUrl')
    .populate('createdById', 'name email avatarUrl');
  await audit({ userId, organizationId: String(task.organizationId), action: 'TASK_UPDATED', resource: 'ActionItem', resourceId: id });
  return updated;
}

export async function deleteTask(id: string, userId: string) {
  const task = await getTask(id, userId);
  await ActionItem.findByIdAndDelete(id);
  await audit({ userId, organizationId: String(task.organizationId), action: 'TASK_DELETED', resource: 'ActionItem', resourceId: id });
}

export async function addTaskComment(taskId: string, userId: string, input: unknown) {
  await getTask(taskId, userId);
  const { body } = createTaskCommentSchema.parse(input);
  const comment = await TaskComment.create({
    taskId,
    userId,
    body,
  });
  return comment.populate('userId', 'name email avatarUrl');
}

export async function listTaskComments(taskId: string, userId: string) {
  await getTask(taskId, userId);
  return TaskComment.find({ taskId }).populate('userId', 'name email avatarUrl').sort({ createdAt: 1 });
}
