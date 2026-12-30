export type Role = 'owner' | 'client' | 'pending';

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  role: Role;
  client_id: string | null;
}

export interface Client {
  id: string;
  name: string;
  tagline: string | null;
  primary_color: string;
  dark_color: string;
  accent_color: string;
  heading_font: string;
  body_font: string;
  logo_path: string | null;
  voice: string | null;
  audience: string | null;
  traits: string[];
  instagram: string | null;
  facebook: string | null;
  website: string | null;
  created_at: string;
}

export const FORMATS = ['Post', 'Carousel', 'Reel', 'Story'] as const;
export type Format = (typeof FORMATS)[number];

export const GOALS = ['Brand awareness', 'Educational', 'Promotion', 'Community', 'Reviews', 'Seasonal'] as const;
export type Goal = (typeof GOALS)[number];

export const GOAL_COLORS: Record<Goal, string> = {
  Educational: '#0369a1',
  'Brand awareness': '#4f46e5',
  Promotion: '#b45309',
  Community: '#047857',
  Reviews: '#be185d',
  Seasonal: '#b91c1c',
};

export const GOAL_HELP: Record<Goal, string> = {
  'Brand awareness': 'Helps new people notice you and remember your name.',
  Educational: 'Teaches something useful, so people trust you as the expert.',
  Promotion: 'Gives a reason to visit now: a deal, a service, an offer.',
  Community: 'Shows the people and places around you. Builds local love.',
  Reviews: 'Lets happy customers do the talking for you.',
  Seasonal: 'Ties you to a holiday, the weather, or what is happening this month.',
};

export interface Design {
  id: string;
  client_id: string;
  title: string;
  format: Format;
  goal: Goal;
  month: string;
  image_path: string | null;
  story_path: string | null;
  captions: string[];
  tip: string | null;
  created_at: string;
}

export type PostStatus = 'draft' | 'needs_approval' | 'approved' | 'changes_requested' | 'posted';

export const STATUS_LABEL: Record<PostStatus, string> = {
  draft: 'Draft',
  needs_approval: 'Needs approval',
  approved: 'Approved',
  changes_requested: 'Changes asked for',
  posted: 'Posted',
};

export const STATUS_COLOR: Record<PostStatus, string> = {
  draft: '#52525b',
  needs_approval: '#c2410c',
  approved: '#15803d',
  changes_requested: '#b91c1c',
  posted: '#1d4ed8',
};

export const PLATFORMS = ['Instagram', 'Facebook', 'TikTok', 'Google profile'] as const;

export interface Post {
  id: string;
  client_id: string;
  design_id: string;
  post_on: string;
  status: PostStatus;
  platforms: string[];
  caption: string | null;
  change_request: string | null;
  created_at: string;
  design?: Design;
}

export interface Note {
  id: string;
  client_id: string;
  note_on: string;
  author_id: string;
  author_name: string | null;
  body: string;
  created_at: string;
}

export const PHOTO_FOLDERS = ['New uploads', 'Storefront', 'Machines and space', 'People', 'Behind the scenes', 'Seasonal', 'Logos and graphics'] as const;

export interface Photo {
  id: string;
  client_id: string;
  folder: string;
  path: string;
  file_name: string | null;
  mime: string | null;
  is_favorite: boolean;
  uploaded_by: string | null;
  created_at: string;
}
