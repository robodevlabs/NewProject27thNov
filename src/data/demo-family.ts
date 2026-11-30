import type { Language } from '@/hooks/use-language';

export type VisibilityLevel = 'public' | 'family' | 'admin';

export interface FamilyMemberContact {
  phone?: string;
  secondaryPhone?: string;
  email?: string;
  currentAddress?: string;
  permanentAddress?: string;
}

export interface FamilyMemberVisibility {
  contact: VisibilityLevel;
  address: VisibilityLevel;
}

export interface FamilyMember {
  id: string;
  fullName: string;
  fullNameNe?: string;
  generationNo: number;
  bangshaNumber?: string;
  parentId: string | null;
  dateOfBirth?: string;
  dateOfDeath?: string;
  gender?: string;
  photo?: string;
  biography?: string;
  motherName?: string;
  spouseName?: string;
  occupation?: string;
  historicalNotes?: string;
  galleryPlaceholders?: number;
  contact?: FamilyMemberContact;
  visibility?: FamilyMemberVisibility;
  /** Internal derived/helper fields */
  sortYear: number | null;
  children: string[];
  branchIndex?: number;
  isDemoPlaceholder: boolean;
}

export type DemoFamilyMember = FamilyMember;

type RawMember = Omit<FamilyMember, 'children'>;

const DEMO_PHOTO = '/images/oldman.png';

/**
 * Demonstration-only dataset for Generations 19–26.
 * Root ancestor: Sirapati Rishi (Generation 19) with six Generation 20 children.
 * All Generation 20–26 records use clearly marked placeholder names and /images/oldman.png.
 */
const RAW_DEMO_MEMBERS: RawMember[] = [
  // Generation 19 (Root)
  {
    id: 'gen19-sirapati',
    fullName: 'Sirapati Rishi',
    fullNameNe: 'सिरपति ऋषि',
    generationNo: 19,
    parentId: null,
    gender: 'Male',
    photo: DEMO_PHOTO,
    biography:
      'Foundational patriarch of the Basistra Rishi Banshawali digital archive (19th Generation). Verified historical details are preserved in the archival records.',
    historicalNotes:
      'Six primary ancestral branches descend from Sirapati Rishi in the 20th generation.',
    sortYear: null,
    isDemoPlaceholder: false,
  },

  // Generation 20 (Six Children / Branches)
  {
    id: 'gen20-son-a',
    fullName: 'Ramesh (Demo)',
    fullNameNe: 'रमेश (नमुना)',
    generationNo: 20,
    parentId: 'gen19-sirapati',
    gender: 'Male',
    photo: DEMO_PHOTO,
    biography: 'First ancestral branch placeholder in the 20th generation.',
    sortYear: 1,
    branchIndex: 1,
    isDemoPlaceholder: true,
  },
  {
    id: 'gen20-son-b',
    fullName: 'Suresh (Demo)',
    fullNameNe: 'सुरेश (नमुना)',
    generationNo: 20,
    parentId: 'gen19-sirapati',
    gender: 'Male',
    photo: DEMO_PHOTO,
    biography: 'Second ancestral branch placeholder in the 20th generation.',
    sortYear: 2,
    branchIndex: 2,
    isDemoPlaceholder: true,
  },
  {
    id: 'gen20-son-c',
    fullName: 'Mahesh (Demo)',
    fullNameNe: 'महेश (नमुना)',
    generationNo: 20,
    parentId: 'gen19-sirapati',
    gender: 'Male',
    photo: DEMO_PHOTO,
    biography: 'Third ancestral branch placeholder in the 20th generation.',
    sortYear: 3,
    branchIndex: 3,
    isDemoPlaceholder: true,
  },
  {
    id: 'gen20-son-d',
    fullName: 'Ganesh (Demo)',
    fullNameNe: 'गणेश (नमुना)',
    generationNo: 20,
    parentId: 'gen19-sirapati',
    gender: 'Male',
    photo: DEMO_PHOTO,
    biography: 'Fourth ancestral branch placeholder in the 20th generation.',
    sortYear: 4,
    branchIndex: 4,
    isDemoPlaceholder: true,
  },
  {
    id: 'gen20-son-e',
    fullName: 'Dinesh (Demo)',
    fullNameNe: 'दिनेश (नमुना)',
    generationNo: 20,
    parentId: 'gen19-sirapati',
    gender: 'Male',
    photo: DEMO_PHOTO,
    biography: 'Fifth ancestral branch placeholder in the 20th generation.',
    sortYear: 5,
    branchIndex: 5,
    isDemoPlaceholder: true,
  },
  {
    id: 'gen20-son-f',
    fullName: 'Naresh (Demo)',
    fullNameNe: 'नरेश (नमुना)',
    generationNo: 20,
    parentId: 'gen19-sirapati',
    gender: 'Male',
    photo: DEMO_PHOTO,
    biography: 'Sixth ancestral branch placeholder in the 20th generation.',
    sortYear: 6,
    branchIndex: 6,
    isDemoPlaceholder: true,
  },

  // Generation 21
  {
    id: 'gen21-101',
    fullName: 'Keshav (Demo)',
    fullNameNe: 'केशव (नमुना)',
    generationNo: 21,
    parentId: 'gen20-son-a',
    dateOfBirth: '1888 (AD)',
    dateOfDeath: '1954 (AD)',
    gender: 'Male',
    photo: DEMO_PHOTO,
    biography: 'Demonstration descendant in the 21st generation.',
    sortYear: 1888,
    isDemoPlaceholder: true,
  },
  {
    id: 'gen21-102',
    fullName: 'Madhav (Demo)',
    fullNameNe: 'माधव (नमुना)',
    generationNo: 21,
    parentId: 'gen20-son-a',
    dateOfBirth: '1892 (AD)',
    dateOfDeath: '1961 (AD)',
    gender: 'Male',
    photo: DEMO_PHOTO,
    sortYear: 1892,
    isDemoPlaceholder: true,
  },
  {
    id: 'gen21-201',
    fullName: 'Raghav (Demo)',
    fullNameNe: 'राघव (नमुना)',
    generationNo: 21,
    parentId: 'gen20-son-b',
    dateOfBirth: '1895 (AD)',
    dateOfDeath: '1968 (AD)',
    gender: 'Male',
    photo: DEMO_PHOTO,
    sortYear: 1895,
    isDemoPlaceholder: true,
  },
  {
    id: 'gen21-202',
    fullName: 'Govinda (Demo)',
    fullNameNe: 'गोविन्द (नमुना)',
    generationNo: 21,
    parentId: 'gen20-son-b',
    gender: 'Male',
    photo: DEMO_PHOTO,
    sortYear: null,
    isDemoPlaceholder: true,
  },
  {
    id: 'gen21-301',
    fullName: 'Narayan (Demo)',
    fullNameNe: 'नारायण (नमुना)',
    generationNo: 21,
    parentId: 'gen20-son-c',
    dateOfBirth: '1898 (AD)',
    gender: 'Male',
    photo: DEMO_PHOTO,
    sortYear: 1898,
    isDemoPlaceholder: true,
  },
  {
    id: 'gen21-401',
    fullName: 'Hari Prasad (Demo)',
    fullNameNe: 'हरिप्रसाद (नमुना)',
    generationNo: 21,
    parentId: 'gen20-son-d',
    dateOfBirth: '1901 (AD)',
    gender: 'Male',
    photo: DEMO_PHOTO,
    sortYear: 1901,
    isDemoPlaceholder: true,
  },
  {
    id: 'gen21-501',
    fullName: 'Bishnu (Demo)',
    fullNameNe: 'विष्णु (नमुना)',
    generationNo: 21,
    parentId: 'gen20-son-e',
    gender: 'Male',
    photo: DEMO_PHOTO,
    sortYear: null,
    isDemoPlaceholder: true,
  },
  {
    id: 'gen21-601',
    fullName: 'Shiva (Demo)',
    fullNameNe: 'शिव (नमुना)',
    generationNo: 21,
    parentId: 'gen20-son-f',
    gender: 'Male',
    photo: DEMO_PHOTO,
    sortYear: null,
    isDemoPlaceholder: true,
  },

  // Generation 22
  {
    id: 'gen22-101',
    fullName: 'Prakash (Demo)',
    fullNameNe: 'प्रकाश (नमुना)',
    generationNo: 22,
    parentId: 'gen21-101',
    dateOfBirth: '1918 (AD)',
    dateOfDeath: '1991 (AD)',
    gender: 'Male',
    photo: DEMO_PHOTO,
    occupation: 'Educator (Demo)',
    sortYear: 1918,
    isDemoPlaceholder: true,
  },
  {
    id: 'gen22-102',
    fullName: 'Subhash (Demo)',
    fullNameNe: 'सुभाष (नमुना)',
    generationNo: 22,
    parentId: 'gen21-101',
    dateOfBirth: '1922 (AD)',
    gender: 'Male',
    photo: DEMO_PHOTO,
    sortYear: 1922,
    isDemoPlaceholder: true,
  },
  {
    id: 'gen22-103',
    fullName: 'Bimal (Demo)',
    fullNameNe: 'विमल (नमुना)',
    generationNo: 22,
    parentId: 'gen21-102',
    dateOfBirth: '1925 (AD)',
    gender: 'Male',
    photo: DEMO_PHOTO,
    sortYear: 1925,
    isDemoPlaceholder: true,
  },
  {
    id: 'gen22-201',
    fullName: 'Kamal (Demo)',
    fullNameNe: 'कमल (नमुना)',
    generationNo: 22,
    parentId: 'gen21-201',
    dateOfBirth: '1924 (AD)',
    gender: 'Male',
    photo: DEMO_PHOTO,
    sortYear: 1924,
    isDemoPlaceholder: true,
  },
  {
    id: 'gen22-301',
    fullName: 'Mohan (Demo)',
    fullNameNe: 'मोहन (नमुना)',
    generationNo: 22,
    parentId: 'gen21-301',
    dateOfBirth: '1928 (AD)',
    gender: 'Male',
    photo: DEMO_PHOTO,
    sortYear: 1928,
    isDemoPlaceholder: true,
  },
  {
    id: 'gen22-401',
    fullName: 'Suman (Demo)',
    fullNameNe: 'सुमन (नमुना)',
    generationNo: 22,
    parentId: 'gen21-401',
    dateOfBirth: '1930 (AD)',
    gender: 'Male',
    photo: DEMO_PHOTO,
    sortYear: 1930,
    isDemoPlaceholder: true,
  },
  {
    id: 'gen22-501',
    fullName: 'Deepak (Demo)',
    fullNameNe: 'दीपक (नमुना)',
    generationNo: 22,
    parentId: 'gen21-501',
    gender: 'Male',
    photo: DEMO_PHOTO,
    sortYear: null,
    isDemoPlaceholder: true,
  },
  {
    id: 'gen22-601',
    fullName: 'Ashok (Demo)',
    fullNameNe: 'अशोक (नमुना)',
    generationNo: 22,
    parentId: 'gen21-601',
    gender: 'Male',
    photo: DEMO_PHOTO,
    sortYear: null,
    isDemoPlaceholder: true,
  },

  // Generation 23
  {
    id: 'gen23-101',
    fullName: 'Rajesh (Demo)',
    fullNameNe: 'राजेश (नमुना)',
    generationNo: 23,
    parentId: 'gen22-101',
    dateOfBirth: '1948 (AD)',
    gender: 'Male',
    photo: DEMO_PHOTO,
    motherName: 'Sita Devi (Demo)',
    spouseName: 'Radha (Demo)',
    occupation: 'Civil Engineer (Demo)',
    biography: 'Demonstration member in the 23rd generation with sample contact visibility controls.',
    galleryPlaceholders: 2,
    contact: {
      phone: '+977-9800000001 (Demo)',
      email: 'rajesh.demo@example.org',
      currentAddress: 'Kathmandu, Nepal (Demo)',
      permanentAddress: 'Ancestral Village, Nepal (Demo)',
    },
    visibility: {
      contact: 'family',
      address: 'admin',
    },
    sortYear: 1948,
    isDemoPlaceholder: true,
  },
  {
    id: 'gen23-102',
    fullName: 'Laxmi (Demo)',
    fullNameNe: 'लक्ष्मी (नमुना)',
    generationNo: 23,
    parentId: 'gen22-101',
    dateOfBirth: '1951 (AD)',
    gender: 'Female',
    photo: DEMO_PHOTO,
    contact: {
      email: 'laxmi.demo@example.org',
      currentAddress: 'Pokhara, Nepal (Demo)',
    },
    visibility: {
      contact: 'public',
      address: 'family',
    },
    sortYear: 1951,
    isDemoPlaceholder: true,
  },
  {
    id: 'gen23-201',
    fullName: 'Nabin (Demo)',
    fullNameNe: 'नविन (नमुना)',
    generationNo: 23,
    parentId: 'gen22-201',
    dateOfBirth: '1953 (AD)',
    gender: 'Male',
    photo: DEMO_PHOTO,
    sortYear: 1953,
    isDemoPlaceholder: true,
  },
  {
    id: 'gen23-301',
    fullName: 'Santosh (Demo)',
    fullNameNe: 'सन्तोष (नमुना)',
    generationNo: 23,
    parentId: 'gen22-301',
    dateOfBirth: '1956 (AD)',
    gender: 'Male',
    photo: DEMO_PHOTO,
    sortYear: 1956,
    isDemoPlaceholder: true,
  },
  {
    id: 'gen23-501',
    fullName: 'Pawan (Demo)',
    fullNameNe: 'पवन (नमुना)',
    generationNo: 23,
    parentId: 'gen22-501',
    dateOfBirth: '1958 (AD)',
    gender: 'Male',
    photo: DEMO_PHOTO,
    sortYear: 1958,
    isDemoPlaceholder: true,
  },

  // Generation 24
  {
    id: 'gen24-101',
    fullName: 'Bikram (Demo)',
    fullNameNe: 'विक्रम (नमुना)',
    generationNo: 24,
    parentId: 'gen23-101',
    dateOfBirth: '1974 (AD)',
    gender: 'Male',
    photo: DEMO_PHOTO,
    spouseName: 'Meera (Demo)',
    occupation: 'Software Architect (Demo)',
    contact: {
      phone: '+977-9800000024 (Demo)',
      secondaryPhone: '+977-01-5550101 (Demo)',
      email: 'bikram.demo@example.org',
      currentAddress: 'Lalitpur, Nepal (Demo)',
      permanentAddress: 'Ancestral Village, Nepal (Demo)',
    },
    visibility: {
      contact: 'family',
      address: 'family',
    },
    sortYear: 1974,
    isDemoPlaceholder: true,
  },
  {
    id: 'gen24-102',
    fullName: 'Sunita (Demo)',
    fullNameNe: 'सुनिता (नमुना)',
    generationNo: 24,
    parentId: 'gen23-101',
    dateOfBirth: '1978 (AD)',
    gender: 'Female',
    photo: DEMO_PHOTO,
    sortYear: 1978,
    isDemoPlaceholder: true,
  },
  {
    id: 'gen24-201',
    fullName: 'Anil (Demo)',
    fullNameNe: 'अनिल (नमुना)',
    generationNo: 24,
    parentId: 'gen23-201',
    dateOfBirth: '1980 (AD)',
    gender: 'Male',
    photo: DEMO_PHOTO,
    sortYear: 1980,
    isDemoPlaceholder: true,
  },
  {
    id: 'gen24-301',
    fullName: 'Prabin (Demo)',
    fullNameNe: 'प्रविन (नमुना)',
    generationNo: 24,
    parentId: 'gen23-301',
    dateOfBirth: '1984 (AD)',
    gender: 'Male',
    photo: DEMO_PHOTO,
    sortYear: 1984,
    isDemoPlaceholder: true,
  },

  // Generation 25
  {
    id: 'gen25-101',
    fullName: 'Rohan (Demo)',
    fullNameNe: 'रोहन (नमुना)',
    generationNo: 25,
    parentId: 'gen24-101',
    dateOfBirth: '2001 (AD)',
    gender: 'Male',
    photo: DEMO_PHOTO,
    contact: {
      email: 'rohan.demo@example.org',
      currentAddress: 'Lalitpur, Nepal (Demo)',
    },
    visibility: {
      contact: 'admin',
      address: 'admin',
    },
    sortYear: 2001,
    isDemoPlaceholder: true,
  },
  {
    id: 'gen25-102',
    fullName: 'Ananya (Demo)',
    fullNameNe: 'अनन्या (नमुना)',
    generationNo: 25,
    parentId: 'gen24-101',
    dateOfBirth: '2004 (AD)',
    gender: 'Female',
    photo: DEMO_PHOTO,
    sortYear: 2004,
    isDemoPlaceholder: true,
  },
  {
    id: 'gen25-201',
    fullName: 'Sagar (Demo)',
    fullNameNe: 'सागर (नमुना)',
    generationNo: 25,
    parentId: 'gen24-201',
    dateOfBirth: '2006 (AD)',
    gender: 'Male',
    photo: DEMO_PHOTO,
    sortYear: 2006,
    isDemoPlaceholder: true,
  },

  // Generation 26
  {
    id: 'gen26-101',
    fullName: 'Aarav (Demo)',
    fullNameNe: 'आरव (नमुना)',
    generationNo: 26,
    parentId: 'gen25-101',
    dateOfBirth: '2024 (AD)',
    gender: 'Male',
    photo: DEMO_PHOTO,
    biography: 'Youngest demonstration generation (26th Generation) in Branch I.',
    sortYear: 2024,
    isDemoPlaceholder: true,
  },
  {
    id: 'gen26-201',
    fullName: 'Kavya (Demo)',
    fullNameNe: 'काव्या (नमुना)',
    generationNo: 26,
    parentId: 'gen25-201',
    dateOfBirth: '2025 (AD)',
    gender: 'Female',
    photo: DEMO_PHOTO,
    sortYear: 2025,
    isDemoPlaceholder: true,
  },
];

function buildFamilyDataset(): FamilyMember[] {
  const childrenMap = new Map<string, RawMember[]>();

  for (const member of RAW_DEMO_MEMBERS) {
    if (member.parentId) {
      const siblings = childrenMap.get(member.parentId) ?? [];
      siblings.push(member);
      childrenMap.set(member.parentId, siblings);
    }
  }

  for (const siblings of childrenMap.values()) {
    siblings.sort((a, b) => {
      if (a.sortYear !== null && b.sortYear !== null) {
        return a.sortYear - b.sortYear;
      }
      if (a.sortYear !== null) return -1;
      if (b.sortYear !== null) return 1;
      return a.fullName.localeCompare(b.fullName);
    });
  }

  return RAW_DEMO_MEMBERS.map((member) => ({
    ...member,
    children: (childrenMap.get(member.id) ?? []).map((child) => child.id),
  }));
}

export const DEMO_FAMILY_MEMBERS: FamilyMember[] = buildFamilyDataset();

const MEMBER_MAP = new Map<string, FamilyMember>(
  DEMO_FAMILY_MEMBERS.map((member) => [member.id, member])
);

export const ROOT_ANCESTOR_ID = 'gen19-sirapati';

export function getDemoMemberById(id: string): FamilyMember | undefined {
  return MEMBER_MAP.get(id);
}

export function getDemoChildren(parentId: string): FamilyMember[] {
  const parent = MEMBER_MAP.get(parentId);
  if (!parent) return [];
  return parent.children
    .map((childId) => MEMBER_MAP.get(childId))
    .filter((child): child is FamilyMember => Boolean(child));
}

export function getDemoAncestryPath(memberId: string): FamilyMember[] {
  const path: FamilyMember[] = [];
  let current = MEMBER_MAP.get(memberId);
  const visited = new Set<string>();

  while (current && !visited.has(current.id)) {
    visited.add(current.id);
    path.unshift(current);
    current = current.parentId ? MEMBER_MAP.get(current.parentId) : undefined;
  }

  return path;
}

export function getDemoDescendantCount(memberId: string): number {
  const visited = new Set<string>();
  const stack = [...getDemoChildren(memberId)];

  while (stack.length > 0) {
    const node = stack.pop();
    if (!node || visited.has(node.id)) continue;
    visited.add(node.id);
    stack.push(...getDemoChildren(node.id));
  }

  return visited.size;
}

export function getMemberBranchIndex(memberId: string): number | null {
  const path = getDemoAncestryPath(memberId);
  const gen20 = path.find((node) => node.generationNo === 20);
  return gen20?.branchIndex ?? null;
}

export function getMemberDisplayName(member: FamilyMember, lang: Language): string {
  if (lang === 'ne' && member.fullNameNe) {
    return member.fullNameNe;
  }
  return member.fullName;
}

export function getMemberInitials(name: string): string {
  const parts = name
    .replace(/\(.*?\)/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return (parts[0] ?? '?').slice(0, 2).toUpperCase();
  const first = parts[0]?.[0] ?? '';
  const last = parts[parts.length - 1]?.[0] ?? '';
  return `${first}${last}`.toUpperCase();
}
