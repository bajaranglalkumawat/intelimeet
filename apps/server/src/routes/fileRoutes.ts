import { Router } from 'express';
import multer from 'multer';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendResponse } from '../utils/response.js';
import { auth } from '../middleware/auth.js';
import { FileObject } from '../models/index.js';
import { getStorage, assertSafeFile } from '../services/storage/index.js';
import { requireMembership } from '../services/orgService.js';
import { ForbiddenError, NotFoundError, ValidationAppError } from '../utils/errors.js';
import { audit } from '../services/auditService.js';

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 25 * 1024 * 1024 } });
const router = Router();

const getSingleBodyValue = (value: unknown): string | undefined => {
  if (Array.isArray(value)) return typeof value[0] === 'string' ? value[0] : undefined;
  return typeof value === 'string' ? value : undefined;
};

const getRouteParamValue = (value: string | string[] | undefined): string => Array.isArray(value) ? value[0] ?? '' : value ?? '';

router.use(auth);

router.post(
  '/upload',
  upload.single('file'),
  asyncHandler(async (req, res) => {
    if (!req.file) throw new ValidationAppError('No file uploaded');
    assertSafeFile(req.file);

    const organizationId = getSingleBodyValue(req.body.organizationId);
    const meetingId = getSingleBodyValue(req.body.meetingId);
    if (!organizationId) throw new ValidationAppError('Organization ID is required');
    await requireMembership(organizationId, req.user!.id);

    const storage = getStorage();
    const stored = await storage.upload({
      buffer: req.file.buffer,
      originalname: req.file.originalname,
      mimetype: req.file.mimetype,
    });

    const fileDoc = await FileObject.create({
      organizationId,
      meetingId: meetingId || undefined,
      ownerId: req.user!.id,
      filename: req.file.originalname,
      mimeType: req.file.mimetype,
      size: req.file.size,
      url: stored.url,
      storageKey: stored.key,
      provider: stored.provider,
    });

    await audit({
      userId: req.user!.id,
      organizationId,
      action: 'FILE_UPLOADED',
      resource: 'File',
      resourceId: String(fileDoc._id),
    });

    sendResponse(res, 201, fileDoc, 'File uploaded successfully');
  }),
);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const organizationId = getSingleBodyValue(req.query.organizationId);
    const meetingId = getSingleBodyValue(req.query.meetingId);
    const q: Record<string, unknown> = {};
    if (organizationId) {
      await requireMembership(organizationId, req.user!.id);
      q.organizationId = organizationId;
    }
    if (meetingId) q.meetingId = meetingId;
    const files = await FileObject.find(q).populate('ownerId', 'name email').sort({ createdAt: -1 });
    sendResponse(res, 200, files, 'Files list');
  }),
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const fileId = getRouteParamValue(req.params.id);
    const file = await FileObject.findById(fileId).populate('ownerId', 'name email');
    if (!file) throw new NotFoundError('File not found');
    await requireMembership(String(file.organizationId), req.user!.id);
    sendResponse(res, 200, file, 'File details');
  }),
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const fileId = getRouteParamValue(req.params.id);
    const file = await FileObject.findById(fileId);
    if (!file) throw new NotFoundError('File not found');
    await requireMembership(String(file.organizationId), req.user!.id);
    if (String(file.ownerId) !== req.user!.id && !['ORG_ADMIN', 'SUPER_ADMIN'].includes(req.user!.role)) {
      throw new ForbiddenError('Only file owner or admin can delete file');
    }
    const storage = getStorage();
    if (file.storageKey) {
      await storage.delete(file.storageKey);
    }
    await FileObject.findByIdAndDelete(fileId);
    await audit({
      userId: req.user!.id,
      organizationId: String(file.organizationId),
      action: 'FILE_DELETED',
      resource: 'File',
      resourceId: fileId,
    });
    sendResponse(res, 200, null, 'File deleted');
  }),
);

export default router;
