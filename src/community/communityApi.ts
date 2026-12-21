import { api } from '../api/authApi'

export interface Community {
  id: string
  name: string
  slug: string
  description: string | null
  imageUrl: string | null
  visibility: 'PUBLIC' | 'PRIVATE'
  ownerName: string | null
  ownerUsername: string
  memberCount: number
  myRole: 'OWNER' | 'MODERATOR' | 'MEMBER' | null
  createdAt: string
}

export interface CreateCommunityPayload {
  name: string
  description: string
  imageUrl: string
  visibility: 'PUBLIC' | 'PRIVATE'
}

export const communityApi = {
  async browse(search = '') {
    const response = await api.get<Community[]>('/communities', {
      params: search ? { search } : undefined,
    })
    return response.data
  },
  async mine() {
    const response = await api.get<Community[]>('/communities/me')
    return response.data
  },
  async get(slug: string) {
    const response = await api.get<Community>(`/communities/${slug}`)
    return response.data
  },
  async create(payload: CreateCommunityPayload) {
    const response = await api.post<Community>('/communities', payload)
    return response.data
  },
  async update(slug: string, payload: CreateCommunityPayload) {
    const response = await api.put<Community>(`/communities/${slug}`, payload)
    return response.data
  },
  async delete(slug: string) {
    await api.delete(`/communities/${slug}`)
  },
  async join(slug: string) {
    const response = await api.post<Community>(`/communities/${slug}/join`)
    return response.data
  },
  async leave(slug: string) {
    await api.delete(`/communities/${slug}/leave`)
  },
}
