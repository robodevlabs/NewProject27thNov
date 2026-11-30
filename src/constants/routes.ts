export const PUBLIC_ROUTES = {
  home: '/',
  history: '/history',
  familyTree: '/family-tree',
  familyMember: (id: string) => `/family-tree/${encodeURIComponent(id)}`,
  contribute: '/contribute',
} as const;

export const ADMIN_ROUTES = {
  overview: '/admin',
  signIn: '/admin/sign-in',
  submissions: '/admin/submissions',
  members: '/admin/members',
  familyTree: '/admin/family-tree',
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
  { label: 'Family Tree', href: ADMIN_ROUTES.familyTree },
];
