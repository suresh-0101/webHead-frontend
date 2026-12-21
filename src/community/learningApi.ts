import { api } from '../api/authApi'

export interface LearningModule {
  id: string
  communitySlug: string
  title: string
  description: string | null
  createdBy: string
  myRole: 'OWNER' | 'MODERATOR' | 'MEMBER' | null
  position: number
  resourceCount: number
}

export interface LearningResource {
  id: string
  moduleId: string
  title: string
  description: string | null
  resourceType: 'VIDEO' | 'BLOG' | 'PDF' | 'DOCUMENTATION'
  resourceUrl: string
  status: string
  createdBy: string
  createdByUsername: string
  myRole: 'OWNER' | 'MODERATOR' | 'MEMBER' | null
  createdAt: string
  upvotes: number
  downvotes: number
  score: number
  myVote: number | null
  commentCount: number
}

export interface ResourceCategoryCount {
  type: 'VIDEO' | 'BLOG' | 'DOCUMENTATION' | 'PDF'
  count: number
}

export interface LearningComment {
  id: string
  resourceId: string
  parentCommentId: string | null
  userId: string
  username: string
  fullName: string | null
  content: string
  createdAt: string
  updatedAt: string
  replies: LearningComment[]
}

export interface ContentReport {
  id: string
  resourceId: string
  reporterUsername: string
  reason: string
  description: string | null
  status: string
  createdAt: string
}

export const learningApi = {
  async modules(slug: string) {
    return (await api.get<LearningModule[]>(`/communities/${slug}/modules`)).data
  },
  async createModule(slug: string, title: string, description: string) {
    return (await api.post<LearningModule>(`/communities/${slug}/modules`, { title, description })).data
  },
  async getModule(id: string) {
    return (await api.get<LearningModule>(`/modules/${id}`)).data
  },
  async updateModule(id: string, title: string, description: string) {
    return (await api.put<LearningModule>(`/modules/${id}`, { title, description })).data
  },
  async deleteModule(id: string) {
    await api.delete(`/modules/${id}`)
  },
  async reorderModules(slug: string, ids: string[]) {
    await api.put(`/communities/${slug}/modules/order`, { ids })
  },
  async resourceCategories(moduleId: string) {
    return (await api.get<ResourceCategoryCount[]>(`/modules/${moduleId}/resource-categories`)).data
  },
  async resources(moduleId: string, sort: string, category?: string) {
    return (await api.get<LearningResource[]>(`/modules/${moduleId}/resources`, {
      params: { sort, category },
    })).data
  },
  async resource(id: string) {
    return (await api.get<LearningResource>(`/resources/${id}`)).data
  },
  async createResource(moduleId: string, title: string, description: string, resourceType: 'VIDEO' | 'BLOG' | 'DOCUMENTATION', resourceUrl: string) {
    return (await api.post<LearningResource>(`/modules/${moduleId}/resources`, {
      title, description, resourceType, resourceUrl,
    })).data
  },
  async uploadPdf(moduleId: string, title: string, description: string, file: File) {
    const formData = new FormData()
    formData.set('title', title)
    formData.set('description', description)
    formData.set('file', file)
    return (await api.post<LearningResource>(`/modules/${moduleId}/resources/pdf`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })).data
  },
  async updateResource(id: string, title: string, description: string, resourceUrl: string) {
    return (await api.patch<LearningResource>(`/resources/${id}`, { title, description, resourceUrl })).data
  },
  async deleteResource(id: string) {
    await api.delete(`/resources/${id}`)
  },
  async vote(id: string, voteType: 1 | -1) {
    return (await api.post<LearningResource>(`/resources/${id}/vote`, { voteType })).data
  },
  async removeVote(id: string) {
    await api.delete(`/resources/${id}/vote`)
  },
  async comments(resourceId: string) {
    return (await api.get<LearningComment[]>(`/resources/${resourceId}/comments`)).data
  },
  async addComment(resourceId: string, content: string, parentCommentId?: string) {
    return (await api.post<LearningComment>(`/resources/${resourceId}/comments`, { content, parentCommentId })).data
  },
  async editComment(id: string, content: string) {
    return (await api.patch<LearningComment>(`/comments/${id}`, { content })).data
  },
  async deleteComment(id: string) {
    await api.delete(`/comments/${id}`)
  },
  async reportResource(id: string, reason: string, description: string) {
    return api.post(`/resources/${id}/reports`, { reason, description })
  },
  async reports(slug: string, status = 'PENDING') {
    return (await api.get<ContentReport[]>(`/communities/${slug}/reports`, { params: { status } })).data
  },
  async reviewReport(id: string, action: 'HIDDEN' | 'REMOVED' | 'DISMISSED') {
    return (await api.patch<ContentReport>(`/reports/${id}`, { action })).data
  },
}
