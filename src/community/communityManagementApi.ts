import { api } from '../api/authApi'

export interface CommunityMember {
  userId: string
  username: string
  fullName: string | null
  role: 'OWNER' | 'MODERATOR' | 'MEMBER'
  joinedAt: string
}

export interface JoinRequest {
  id: string
  communitySlug: string
  userId: string
  username: string
  fullName: string | null
  status: string
  createdAt: string
}

export interface CommunityInvitation {
  id: string
  token: string
  communitySlug: string
  expiresAt: string | null
  maxUses: number | null
}

export interface InvitationMetadata {
  id: string
  communitySlug: string
  expiresAt: string | null
  maxUses: number | null
  usageCount: number
  active: boolean
}

export const communityManagementApi = {
  async members(slug: string) {
    return (await api.get<CommunityMember[]>(`/communities/${slug}/members`)).data
  },
  async updateRole(slug: string, userId: string, role: 'MEMBER' | 'MODERATOR') {
    return (await api.patch<CommunityMember>(`/communities/${slug}/members/${userId}`, { role })).data
  },
  async removeMember(slug: string, userId: string) {
    await api.delete(`/communities/${slug}/members/${userId}`)
  },
  async requestJoin(slug: string) {
    return (await api.post<{ status: string; communitySlug: string; message: string }>(`/communities/${slug}/join-request`)).data
  },
  async pendingRequests(slug: string) {
    return (await api.get<JoinRequest[]>(`/communities/${slug}/join-requests`)).data
  },
  async reviewRequest(id: string, action: 'APPROVE' | 'REJECT') {
    return (await api.patch<JoinRequest>(`/join-requests/${id}`, { action })).data
  },
  async createInvitation(slug: string, inviteeEmail: string, expiresInDays: number | null, maxUses: number | null) {
    return (await api.post<CommunityInvitation>(`/communities/${slug}/invitations`, {
      inviteeEmail: inviteeEmail || null,
      expiresInDays,
      maxUses,
    })).data
  },
  async invitations(slug: string) {
    return (await api.get<InvitationMetadata[]>(`/communities/${slug}/invitations`)).data
  },
  async revokeInvitation(id: string) {
    await api.delete(`/invitations/${id}`)
  },
  async acceptInvitation(token: string) {
    return api.post(`/invitations/${token}/accept`)
  },
  async acceptTargetedInvitation(id: string) {
    return api.post(`/invitations/${id}/accept-targeted`)
  },
}
