/**
 * Notice System TypeScript Types
 * Phase 11 Week 2
 */

export interface Notice {
  id: string
  title: string
  content: string
  type: 'info' | 'warning' | 'urgent' | 'maintenance'
  status: 'draft' | 'published' | 'archived'
  author_id: string
  published_at: string | null
  expires_at: string | null
  is_pinned: boolean
  view_count: number
  created_at: string
  updated_at: string
}

export interface NoticeWithAuthor extends Notice {
  author?: {
    id: string
    email?: string
    user_metadata?: {
      full_name?: string
    }
  }
}

export interface NoticeInsert {
  title: string
  content: string
  type?: 'info' | 'warning' | 'urgent' | 'maintenance'
  status?: 'draft' | 'published' | 'archived'
  author_id: string
  published_at?: string | null
  expires_at?: string | null
  is_pinned?: boolean
}

export interface NoticeUpdate {
  title?: string
  content?: string
  type?: 'info' | 'warning' | 'urgent' | 'maintenance'
  status?: 'draft' | 'published' | 'archived'
  published_at?: string | null
  expires_at?: string | null
  is_pinned?: boolean
}

export interface NoticeFilters {
  status?: 'draft' | 'published' | 'archived'
  type?: 'info' | 'warning' | 'urgent' | 'maintenance'
  author_id?: string
  is_pinned?: boolean
  include_expired?: boolean
}

export type NoticeSortBy = 'published_at' | 'created_at' | 'updated_at' | 'view_count'
export type NoticeSortOrder = 'asc' | 'desc'
