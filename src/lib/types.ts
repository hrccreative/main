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
  // Extra carousel slides after the cover (image_path), in order.
  slides?: string[];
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

export interface Shot {
  id: string;
  client_id: string;
  month: string;
  section: string;
  title: string;
  how: string | null;
  sort: number;
  done: boolean;
  done_at: string | null;
  photo_id: string | null;
  created_at: string;
}

export const SHOT_SECTIONS: { name: string; intro: string }[] = [
  { name: 'Photos to capture', intro: 'Still photos for your posts, your Google profile and your link page.' },
  { name: 'Short video clips', intro: 'Quick 5 to 10 second clips. Rachel cuts them into reels and stories.' },
  { name: 'This month', intro: 'Seasonal shots that match this month’s plan.' },
  { name: 'People and community', intro: 'Faces build trust faster than anything else.' },
];

// A starting point Rachel can edit. Written to fit most local businesses.
export const STARTER_SHOTS: { section: string; title: string; how: string }[] = [
  { section: 'Photos to capture', title: 'Your storefront in daylight', how: 'Straight on, sign readable, nothing blocking it.' },
  { section: 'Photos to capture', title: 'Inside, wide and tidy', how: 'Stand in a corner and fit the whole room in. Lights on, clutter off.' },
  { section: 'Photos to capture', title: 'Close-up details', how: 'Signs, hours on the door, payment screen, the little things that make it yours.' },
  { section: 'Photos to capture', title: 'Your product or service in action', how: 'Show the moment a customer gets what they came for.' },
  { section: 'Short video clips', title: 'Walking in the front door', how: 'Point-of-view clip from outside to inside. Hold the phone upright.' },
  { section: 'Short video clips', title: 'Something moving', how: 'A machine running, hands working, a door opening. Hold steady for 5 seconds.' },
  { section: 'Short video clips', title: 'Before and after', how: 'Same spot, same angle, before and after the work is done.' },
  { section: 'People and community', title: 'A team member at work', how: 'Helping someone or busy with a task. Smiles, not posed.' },
  { section: 'People and community', title: 'A happy customer (ask first)', how: 'Only with their OK. A quick thumbs up is perfect.' },
  { section: 'People and community', title: 'Your neighborhood', how: 'A street or landmark nearby, for local posts.' },
];

export const PHOTO_TIPS: { title: string; body: string }[] = [
  { title: 'Use window light', body: 'Natural light from the side looks best. Turn off the flash.' },
  { title: 'Wipe the lens', body: 'A quick wipe on your shirt fixes most blurry photos.' },
  { title: 'Upright for video', body: 'Reels and stories are tall, so hold the phone upright.' },
  { title: 'Hold still for 3 seconds', body: 'Start recording, wait, then move. It gives Rachel clean clips to cut.' },
  { title: 'Take three of everything', body: 'Wide, medium and close up. More choices make better designs.' },
  { title: 'Tidy the background', body: 'Move bags, cords and clutter out of the frame first.' },
];

export interface OwnerTask {
  id: string;
  client_id: string;
  month: string;
  section: string;
  title: string;
  details: string | null;
  due_on: string | null;
  sort: number;
  done: boolean;
  done_at: string | null;
  created_at: string;
}

export const TASK_SECTIONS = ['Plan next month', 'Design and load', 'Approvals', 'Weekly check-ins', 'Other'];

// Rachel's monthly routine. `day` is the day of the month it's due (0 = last day).
export const STARTER_TASKS: { section: string; title: string; details?: string; day: number }[] = [
  { section: 'Plan next month', title: 'Read calendar notes and change requests', details: 'Open their Calendar and look at every note from this month.', day: 20 },
  { section: 'Plan next month', title: 'Look through their new photos', details: 'Star the best ones as brand favorites so they are easy to find in Canva.', day: 20 },
  { section: 'Plan next month', title: "Get next month's ideas, captions and shot list from Claude", details: 'Ask in the project chat, then edit to taste.', day: 20 },
  { section: 'Plan next month', title: "Set up next month's shot list in the portal", details: 'Shot list › next month › copy this month or use the starter, then add seasonal shots.', day: 21 },
  { section: 'Design and load', title: 'Design posts and stories in Canva', details: 'A 4:5 post (1080×1350) and a 9:16 story (1080×1920) of each. Name files like 2027-02 Clientname Topic post.', day: 25 },
  { section: 'Design and load', title: 'Upload the finals to Designs', details: 'PNG downloads, with captions, the goal and next month selected.', day: 25 },
  { section: 'Design and load', title: 'Put each design on the Calendar as Needs approval', details: 'Only upload what you are happy for them to see.', day: 25 },
  { section: 'Approvals', title: 'Tell the client their month is ready', details: 'A quick text or email with the portal link. The portal does not send reminders yet.', day: 26 },
  { section: 'Approvals', title: 'Make requested changes in Canva and re-upload', details: 'Check “Changes asked for” on your owner home.', day: 0 },
  { section: 'Approvals', title: 'Make sure everything for next month is approved', day: 0 },
  { section: 'Weekly check-ins', title: 'Week 1 check-in', details: 'Send approved posts to Meta, mark live ones Posted, check notes, change requests and photos.', day: 7 },
  { section: 'Weekly check-ins', title: 'Week 2 check-in', details: 'Send approved posts to Meta, mark live ones Posted, check notes, change requests and photos.', day: 14 },
  { section: 'Weekly check-ins', title: 'Week 3 check-in', details: 'Send approved posts to Meta, mark live ones Posted, check notes, change requests and photos.', day: 21 },
  { section: 'Weekly check-ins', title: 'Week 4 check-in', details: 'Send approved posts to Meta, mark live ones Posted, check notes, change requests and photos.', day: 28 },
];

export function slidesOf(d: Design): string[] {
  return [d.image_path, ...(d.slides || [])].filter((p): p is string => !!p);
}
