export const PUBLIC_ROUTES = {
  home: '/',
  history: '/history',
  familyTree: '/family-tree',
  familyMember: (id: string) => `/family-tree/detail?id=${encodeURIComponent(id)}`,
  contribute: '/contribute',
} as const;

export const ADMIN_ROUTES = {
  overview: '/admin',
  signIn: '/admin/sign-in',
  submissions: '/admin/submissions',
  submissionDetail: (id: string) => `/admin/submissions/detail?id=${encodeURIComponent(id)}`,
  members: '/admin/members',
  memberNew: '/admin/members/new',
  memberDetail: (id: string) => `/admin/members/detail?id=${encodeURIComponent(id)}`,
  familyTree: '/admin/family-tree',
  activity: '/admin/activity',
  settings: '/admin/settings',
} as const;

export interface NavItem {
  label: string;
  href: string;
}

export const PUBLIC_NAV_ITEMS: readonly NavItem[] = [
  { label: 'Home', href: PUBLIC_ROUTES.home },
  { label: 'History', href: PUBLIC_ROUTES.history },
  { label: 'Family Tree', href: PUBLIC_ROUTES.familyTree },
  { label: 'Contribute', href: PUBLIC_ROUTES.contribute },
];

export const ADMIN_NAV_ITEMS: readonly NavItem[] = [
  { label: 'Overview', href: ADMIN_ROUTES.overview },
  { label: 'Submissions', href: ADMIN_ROUTES.submissions },
  { label: 'Members', href: ADMIN_ROUTES.members },
  { label: 'Add Family Member', href: ADMIN_ROUTES.memberNew },
  { label: 'Family Tree', href: ADMIN_ROUTES.familyTree },
  { label: 'Activity', href: ADMIN_ROUTES.activity },
  { label: 'Settings', href: ADMIN_ROUTES.settings },
];
