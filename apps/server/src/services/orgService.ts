import crypto from 'node:crypto';
import { createOrganizationSchema, inviteMemberSchema, updateOrganizationSchema, updateMemberRoleSchema, createTeamSchema } from '@intellmeet/shared';
import { Invitation, Organization, OrganizationMember, Team } from '../models/index.js';
import { ForbiddenError, NotFoundError, ValidationAppError } from '../utils/errors.js';
import { sendMail } from './email/index.js';
import { env } from '../config/env.js';
import { audit } from './auditService.js';

export async function requireMembership(orgId: string, userId: string) {
  const member = await OrganizationMember.findOne({ organizationId: orgId, userId });
  if (!member) throw new ForbiddenError('Not a member of this organization');
  return member;
}

export async function createOrganization(userId: string, input: unknown) {
  const data = createOrganizationSchema.parse(input);
  const org = await Organization.create({ name: data.name, description: data.description, ownerId: userId });
  await OrganizationMember.create({ organizationId: org._id, userId, role: 'ORG_ADMIN' });
  await audit({ userId, organizationId: String(org._id), action: 'ORGANIZATION_CREATED', resource: 'Organization', resourceId: String(org._id) });
  return org;
}

export async function getOrganization(orgId: string, userId: string) {
  await requireMembership(orgId, userId);
  const org = await Organization.findById(orgId);
  if (!org) throw new NotFoundError('Organization not found');
  return org;
}

export async function updateOrganization(orgId: string, userId: string, input: unknown) {
  const member = await requireMembership(orgId, userId);
  if (!['ORG_ADMIN', 'SUPER_ADMIN'].includes(member.role)) {
    throw new ForbiddenError('Only organization admins can update settings');
  }
  const data = updateOrganizationSchema.parse(input);
  const org = await Organization.findByIdAndUpdate(orgId, { $set: data }, { new: true });
  if (!org) throw new NotFoundError('Organization not found');
  await audit({ userId, organizationId: orgId, action: 'ORGANIZATION_UPDATED', resource: 'Organization', resourceId: orgId });
  return org;
}

export async function deleteOrganization(orgId: string, userId: string) {
  const member = await requireMembership(orgId, userId);
  if (!['ORG_ADMIN', 'SUPER_ADMIN'].includes(member.role)) {
    throw new ForbiddenError('Only organization admins can delete organization');
  }
  await Organization.findByIdAndDelete(orgId);
  await OrganizationMember.deleteMany({ organizationId: orgId });
  await audit({ userId, organizationId: orgId, action: 'ORGANIZATION_DELETED', resource: 'Organization', resourceId: orgId });
}

export async function listOrganizations(userId: string) {
  const memberships = await OrganizationMember.find({ userId });
  const ids = memberships.map((m) => m.organizationId);
  return Organization.find({ _id: { $in: ids } });
}

export async function inviteMember(orgId: string, actorId: string, input: unknown) {
  const actor = await requireMembership(orgId, actorId);
  if (!['ORG_ADMIN', 'SUPER_ADMIN', 'MANAGER'].includes(actor.role)) {
    throw new ForbiddenError('Permission denied');
  }
  const data = inviteMemberSchema.parse(input);
  const token = crypto.randomBytes(20).toString('hex');
  const invitation = await Invitation.create({
    organizationId: orgId,
    email: data.email.toLowerCase(),
    role: data.role,
    token,
    invitedById: actorId,
    expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 72),
  });
  await sendMail({
    to: data.email,
    subject: 'IntellMeet organization invitation',
    html: `<p>Join organization: ${env.FRONTEND_URL}/invitations/${token}</p>`,
  });
  await audit({ userId: actorId, organizationId: orgId, action: 'MEMBER_INVITED', resource: 'Invitation', resourceId: String(invitation._id) });
  return invitation;
}

export async function getInvitationDetails(token: string) {
  const invitation = await Invitation.findOne({ token }).populate('organizationId', 'name description');
  if (!invitation) throw new NotFoundError('Invitation not found');
  return invitation;
}

export async function acceptInvitation(userId: string, _email: string, token: string) {
  const invitation = await Invitation.findOne({ token, status: 'PENDING' });
  if (!invitation || invitation.expiresAt < new Date()) {
    if (invitation) {
      invitation.status = 'EXPIRED';
      await invitation.save();
    }
    throw new ValidationAppError('Invitation expired or invalid');
  }
  const existing = await OrganizationMember.findOne({ organizationId: invitation.organizationId, userId });
  if (!existing) {
    await OrganizationMember.create({
      organizationId: invitation.organizationId,
      userId,
      role: invitation.role,
    });
  }
  invitation.status = 'ACCEPTED';
  await invitation.save();
  await audit({ userId, organizationId: String(invitation.organizationId), action: 'INVITATION_ACCEPTED', resource: 'Invitation', resourceId: String(invitation._id) });
  return invitation;
}

export async function rejectInvitation(token: string) {
  const invitation = await Invitation.findOne({ token });
  if (!invitation) throw new NotFoundError('Invitation not found');
  invitation.status = 'REJECTED';
  await invitation.save();
  return invitation;
}

export async function listMembers(orgId: string, userId: string) {
  await requireMembership(orgId, userId);
  return OrganizationMember.find({ organizationId: orgId }).populate('userId', 'name email jobTitle bio role avatarUrl');
}

export async function updateMemberRole(orgId: string, memberId: string, actorId: string, input: unknown) {
  const actor = await requireMembership(orgId, actorId);
  if (!['ORG_ADMIN', 'SUPER_ADMIN'].includes(actor.role)) {
    throw new ForbiddenError('Only organization admins can change member roles');
  }
  const { role } = updateMemberRoleSchema.parse(input);
  const member = await OrganizationMember.findOneAndUpdate(
    { _id: memberId, organizationId: orgId },
    { role },
    { new: true },
  );
  if (!member) throw new NotFoundError('Member not found');
  await audit({ userId: actorId, organizationId: orgId, action: 'MEMBER_ROLE_CHANGED', resource: 'OrganizationMember', resourceId: memberId });
  return member;
}

export async function removeMember(orgId: string, memberId: string, actorId: string) {
  const actor = await requireMembership(orgId, actorId);
  if (!['ORG_ADMIN', 'SUPER_ADMIN'].includes(actor.role)) {
    throw new ForbiddenError('Only organization admins can remove members');
  }
  const member = await OrganizationMember.findOneAndDelete({ _id: memberId, organizationId: orgId });
  if (!member) throw new NotFoundError('Member not found');
  await audit({ userId: actorId, organizationId: orgId, action: 'MEMBER_REMOVED', resource: 'OrganizationMember', resourceId: memberId });
}

export async function createTeam(orgId: string, userId: string, input: unknown) {
  await requireMembership(orgId, userId);
  const data = createTeamSchema.parse({ ... (input as object), organizationId: orgId });
  const team = await Team.create({
    organizationId: orgId,
    name: data.name,
    description: data.description,
    memberIds: Array.from(new Set([userId, ...data.memberIds])),
  });
  return team;
}

export async function listTeams(orgId: string, userId: string) {
  await requireMembership(orgId, userId);
  return Team.find({ organizationId: orgId }).populate('memberIds', 'name email');
}
