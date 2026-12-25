

/**
 * Portfolio project types (CMS-003)
 */
export type PortfolioProjectType = 'mvp' | 'fullstack' | 'design' | 'operations';

/**
 * Portfolio case studies with detailed project information (CMS-003)
 * Table: public.portfolio_items
 */
export interface PortfolioItem {
  id: string; // UUID
  slug: string; // unique
  title: string;
  summary: string;
  description: string | null;
  clientName: string | null;
  clientLogo: string | null;
  projectType: PortfolioProjectType;
  thumbnail: string | null;
  images: string[];
  techStack: string[];
  projectUrl: string | null;
  githubUrl: string | null;
  duration: string | null;
  teamSize: number | null;
  startDate: string | null; // YYYY-MM-DD
  endDate: string | null; // YYYY-MM-DD
  challenges: string | null;
  solutions: string | null;
  outcomes: string | null;
  testimonial: PortfolioTestimonial;
  featured: boolean;
  published: boolean;
  createdBy: string | null; // UUID (FK to admins.user_id)
  createdAt: string; // ISO 8601
  updatedAt: string; // ISO 8601
}

/**
 * Portfolio testimonial structure (JSONB field)
 */
export interface PortfolioTestimonial {
  author?: string;
  role?: string;
  company?: string;
  content?: string;
  avatar?: string;
}

/**
 * Blog post categories with color and icon (CMS-007)
 * Table: public.blog_categories
 */
export interface BlogCategory {
  id: string; // UUID
  name: string;
  slug: string; // unique
  description: string | null;
  color: string; // hex color code (default: #3b82f6)
  icon: string; // icon name (default: folder)
  postCount: number; // cached count
  createdAt: string; // ISO 8601
  updatedAt: string; // ISO 8601
}
