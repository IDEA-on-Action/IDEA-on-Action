/**
 * Version Control TypeScript Type Definitions
 * CMS Phase 5: Version Control System
 *
 * Provides type definitions for content versioning system.
 */

// =====================================================
// ENUMS
// =====================================================

/**
 * Content types that support versioning
 */
export type ContentVersionType = 'blog' | 'notice' | 'page';

/**
 * Auto-save status indicators
 */
export type AutoSaveStatus = 'idle' | 'saving' | 'saved' | 'error' | 'offline';

// =====================================================
// INTERFACES - Database Tables
// =====================================================

/**
 * Content version record
 * Table: public.content_versions
 */
export interface ContentVersion {
  id: string;
  content_type: ContentVersionType;
  content_id: string;
  version_number: number;
  content_snapshot: Record<string, unknown>;
  change_summary: string | null;
  is_auto_save: boolean;
  created_by: string | null;
  created_at: string;
}

/**
 * Content version with creator information
 */
export interface ContentVersionWithCreator extends ContentVersion {
  creator_email?: string | null;
}

// =====================================================
// INSERT & UPDATE TYPES
// =====================================================

/**
 * Content version insert type
 */
export interface ContentVersionInsert {
  content_type: ContentVersionType;
  content_id: string;
  content_snapshot: Record<string, unknown>;
  change_summary?: string | null;
  is_auto_save?: boolean;
}

// =====================================================
// QUERY & FILTER TYPES
// =====================================================

/**
 * Parameters for fetching version history
 */
export interface VersionHistoryParams {
  content_type: ContentVersionType;
  content_id: string;
  limit?: number;
  offset?: number;
  include_auto_saves?: boolean;
}

// =====================================================
// DIFF TYPES
// =====================================================

/**
 * Represents a change between two versions
 */
export interface VersionChange {
  field: string;
  old_value: unknown;
  new_value: unknown;
  type: 'added' | 'removed' | 'modified';
}

/**
 * Diff result between two versions
 */
export interface VersionDiff {
  from_version: number;
  to_version: number;
  changes: VersionChange[];
  summary: string;
}

// =====================================================
// AUTO-SAVE TYPES
// =====================================================

/**
 * Auto-save configuration
 */
export interface AutoSaveConfig {
  enabled: boolean;
  interval_ms: number;
  debounce_ms: number;
  max_auto_saves: number;
}

/**
 * Result of a restore operation
 */
export interface RestoreResult {
  success: boolean;
  restored_version: number;
  new_version_created: number;
  restored_content: Record<string, unknown>;
}

// =====================================================
// UTILITY TYPES
// =====================================================

/**
 * Content snapshot for blog posts
 */
export interface BlogPostSnapshot {
  title: string;
  slug: string;
  excerpt?: string;
  content: string;
  featured_image?: string;
  category_id?: string;
  tag_ids?: string[];
  status: 'draft' | 'published' | 'archived';
  meta_title?: string;
  meta_description?: string;
}

/**
 * Content snapshot for notices
 */
export interface NoticeSnapshot {
  title: string;
  content: string;
  type: 'info' | 'warning' | 'urgent' | 'maintenance';
  status: 'draft' | 'published' | 'archived';
  is_pinned: boolean;
  expires_at?: string;
}

// =====================================================
// HELPER FUNCTIONS - Utilities
// =====================================================

/**
 * Format version number for display
 */
export function formatVersionNumber(version: number): string {
  return `v${version}`;
}

/**
 * Get relative time string for version timestamp
 */
export function getVersionTimeAgo(createdAt: string): string {
  const now = new Date();
  const created = new Date(createdAt);
  const diffMs = now.getTime() - created.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;

  return created.toLocaleDateString();
}

/**
 * Get auto-save status display text
 */
export function getAutoSaveStatusText(status: AutoSaveStatus): string {
  switch (status) {
    case 'idle':
      return '';
    case 'saving':
      return 'Saving...';
    case 'saved':
      return 'Saved';
    case 'error':
      return 'Save failed';
    case 'offline':
      return 'Offline';
    default:
      return '';
  }
}
