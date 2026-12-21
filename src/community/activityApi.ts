import { api } from '../api/authApi'
import type { Community } from './communityApi'

export interface ActivityItem {
  id: string
  communitySlug: string
  communityName: string
  actorUsername: string
  eventType: string
  entityType: string
  entityId: string
  createdAt: string
}

export interface DashboardData {
  recentActivity: ActivityItem[]
  recentResources: Array<{ id: string; title: string; communitySlug: string; communityName: string; resourceType: string; resourceUrl: string | null; createdAt: string; score: number }>
  popularResources: Array<{ id: string; title: string; communitySlug: string; communityName: string; resourceType: string; resourceUrl: string | null; createdAt: string; score: number }>
  recommendedCommunities: Community[]
}

export interface UserNotification {
  id: string
  actorUsername: string | null
  type: string
  referenceId: string | null
  read: boolean
  createdAt: string
}

export const activityApi = {
  async dashboard() {
    return (await api.get<DashboardData>('/dashboard')).data
  },
  async community(slug: string) {
    return (await api.get<ActivityItem[]>(`/communities/${slug}/activity`)).data
  },
  async notifications(unreadOnly = false) {
    return (await api.get<UserNotification[]>('/users/me/notifications', { params: { unreadOnly } })).data
  },
  async unreadCount() {
    return (await api.get<number>('/users/me/notifications/unread-count')).data
  },
  async markRead(id: string) {
    await api.patch(`/users/me/notifications/${id}/read`)
  },
  async markAllRead() {
    await api.patch('/users/me/notifications/read-all')
  },
}
