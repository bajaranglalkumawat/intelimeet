import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendResponse } from '../utils/response.js';
import { auth } from '../middleware/auth.js';
import * as taskService from '../services/taskService.js';

const router = Router();

const getSingleQueryValue = (value: unknown): string | undefined => {
  if (Array.isArray(value)) return typeof value[0] === 'string' ? value[0] : undefined;
  return typeof value === 'string' ? value : undefined;
};

const getRouteParamValue = (value: string | string[] | undefined): string => Array.isArray(value) ? value[0] ?? '' : value ?? '';

router.use(auth);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const task = await taskService.createTask(req.user!.id, req.body);
    sendResponse(res, 201, task, 'Task created');
  }),
);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const organizationId = getSingleQueryValue(req.query.organizationId);
    const meetingId = getSingleQueryValue(req.query.meetingId);
    const assigneeId = getSingleQueryValue(req.query.assigneeId);
    const status = getSingleQueryValue(req.query.status);
    const tasks = await taskService.listTasks(req.user!.id, organizationId, meetingId, assigneeId, status);
    sendResponse(res, 200, tasks, 'Tasks list');
  }),
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const taskId = getRouteParamValue(req.params.id);
    const task = await taskService.getTask(taskId, req.user!.id);
    sendResponse(res, 200, task, 'Task details');
  }),
);

router.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const taskId = getRouteParamValue(req.params.id);
    const task = await taskService.updateTask(taskId, req.user!.id, req.body);
    sendResponse(res, 200, task, 'Task updated');
  }),
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const taskId = getRouteParamValue(req.params.id);
    await taskService.deleteTask(taskId, req.user!.id);
    sendResponse(res, 200, null, 'Task deleted');
  }),
);

router.post(
  '/:id/comments',
  asyncHandler(async (req, res) => {
    const taskId = getRouteParamValue(req.params.id);
    const comment = await taskService.addTaskComment(taskId, req.user!.id, req.body);
    sendResponse(res, 201, comment, 'Comment added');
  }),
);

router.get(
  '/:id/comments',
  asyncHandler(async (req, res) => {
    const taskId = getRouteParamValue(req.params.id);
    const comments = await taskService.listTaskComments(taskId, req.user!.id);
    sendResponse(res, 200, comments, 'Comments list');
  }),
);

export default router;
