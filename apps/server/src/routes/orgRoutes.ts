import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendResponse } from '../utils/response.js';
import { auth } from '../middleware/auth.js';
import * as orgService from '../services/orgService.js';
import { User } from '../models/index.js';

const router = Router();

const getRouteParamValue = (value: string | string[] | undefined): string => Array.isArray(value) ? value[0] ?? '' : value ?? '';

router.get(
  '/invitations/:token',
  asyncHandler(async (req, res) => {
    const invitationToken = getRouteParamValue(req.params.token);
    const invitation = await orgService.getInvitationDetails(invitationToken);
    sendResponse(res, 200, invitation, 'Invitation details');
  }),
);

router.post(
  '/invitations/:token/accept',
  auth,
  asyncHandler(async (req, res) => {
    const invitationToken = getRouteParamValue(req.params.token);
    const user = await User.findById(req.user!.id);
    const result = await orgService.acceptInvitation(req.user!.id, user!.email, invitationToken);
    sendResponse(res, 200, result, 'Invitation accepted');
  }),
);

router.post(
  '/invitations/:token/reject',
  asyncHandler(async (req, res) => {
    const invitationToken = getRouteParamValue(req.params.token);
    const result = await orgService.rejectInvitation(invitationToken);
    sendResponse(res, 200, result, 'Invitation rejected');
  }),
);

router.use(auth);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const org = await orgService.createOrganization(req.user!.id, req.body);
    sendResponse(res, 201, org, 'Organization created');
  }),
);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const orgs = await orgService.listOrganizations(req.user!.id);
    sendResponse(res, 200, orgs, 'Organizations retrieved');
  }),
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const organizationId = getRouteParamValue(req.params.id);
    const org = await orgService.getOrganization(organizationId, req.user!.id);
    sendResponse(res, 200, org, 'Organization details');
  }),
);

router.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const organizationId = getRouteParamValue(req.params.id);
    const org = await orgService.updateOrganization(organizationId, req.user!.id, req.body);
    sendResponse(res, 200, org, 'Organization updated');
  }),
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const organizationId = getRouteParamValue(req.params.id);
    await orgService.deleteOrganization(organizationId, req.user!.id);
    sendResponse(res, 200, null, 'Organization deleted');
  }),
);

router.get(
  '/:id/members',
  asyncHandler(async (req, res) => {
    const organizationId = getRouteParamValue(req.params.id);
    const members = await orgService.listMembers(organizationId, req.user!.id);
    sendResponse(res, 200, members, 'Members list');
  }),
);

router.post(
  '/:id/invitations',
  asyncHandler(async (req, res) => {
    const organizationId = getRouteParamValue(req.params.id);
    const invitation = await orgService.inviteMember(organizationId, req.user!.id, req.body);
    sendResponse(res, 201, invitation, 'Invitation sent');
  }),
);

router.patch(
  '/:id/members/:memberId',
  asyncHandler(async (req, res) => {
    const organizationId = getRouteParamValue(req.params.id);
    const memberId = getRouteParamValue(req.params.memberId);
    const member = await orgService.updateMemberRole(organizationId, memberId, req.user!.id, req.body);
    sendResponse(res, 200, member, 'Member role updated');
  }),
);

router.delete(
  '/:id/members/:memberId',
  asyncHandler(async (req, res) => {
    const organizationId = getRouteParamValue(req.params.id);
    const memberId = getRouteParamValue(req.params.memberId);
    await orgService.removeMember(organizationId, memberId, req.user!.id);
    sendResponse(res, 200, null, 'Member removed');
  }),
);

router.post(
  '/:id/teams',
  asyncHandler(async (req, res) => {
    const organizationId = getRouteParamValue(req.params.id);
    const team = await orgService.createTeam(organizationId, req.user!.id, req.body);
    sendResponse(res, 201, team, 'Team created');
  }),
);

router.get(
  '/:id/teams',
  asyncHandler(async (req, res) => {
    const organizationId = getRouteParamValue(req.params.id);
    const teams = await orgService.listTeams(organizationId, req.user!.id);
    sendResponse(res, 200, teams, 'Teams list');
  }),
);

export default router;
