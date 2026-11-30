export type DemoSubmissionStatus = 'pending' | 'under_review' | 'approved' | 'rejected';

export interface DemoSubmissionMember {
  fullName: string;
  fullNameNe: string | null;
  generationNo: number;
  dateOfBirth: string | null;
}

export interface DemoSubmission {
  id: string;
  submitterName: string;
  submitterEmail: string;
  targetBranchLabel: string;
  targetParentName: string;
  status: DemoSubmissionStatus;
  submittedAt: string;
  notes: string;
  members: DemoSubmissionMember[];
}

/**
 * Demonstration-only submissions for the Admin UI preview.
 */
export const DEMO_SUBMISSIONS: DemoSubmission[] = [
  {
    id: 'SUB-2026-001',
    submitterName: 'Demo Submitter A',
    submitterEmail: 'submitter.a@example.org',
    targetBranchLabel: 'Branch I (Son A)',
    targetParentName: 'Demo Member 24-02',
    status: 'pending',
    submittedAt: '2026-11-20',
    notes: 'Adding two Generation 25 descendants for Branch I.',
    members: [
      {
        fullName: 'Demo Candidate 25-04',
        fullNameNe: 'नमुना आवेदक २५-०४',
        generationNo: 25,
        dateOfBirth: '2003 (AD)',
      },
      {
        fullName: 'Demo Candidate 25-05',
        fullNameNe: 'नमुना आवेदक २५-०५',
        generationNo: 25,
        dateOfBirth: null,
      },
    ],
  },
  {
    id: 'SUB-2026-002',
    submitterName: 'Demo Submitter B',
    submitterEmail: 'submitter.b@example.org',
    targetBranchLabel: 'Branch III (Son C)',
    targetParentName: 'Demo Member 23-04',
    status: 'under_review',
    submittedAt: '2026-11-18',
    notes: 'Attaching Generation 24 record with birth year reference.',
    members: [
      {
        fullName: 'Demo Candidate 24-04',
        fullNameNe: 'नमुना आवेदक २४-०४',
        generationNo: 24,
        dateOfBirth: '1984 (AD)',
      },
    ],
  },
  {
    id: 'SUB-2026-003',
    submitterName: 'Demo Submitter C',
    submitterEmail: 'submitter.c@example.org',
    targetBranchLabel: 'Branch II (Son B)',
    targetParentName: 'Demo Member 25-03',
    status: 'approved',
    submittedAt: '2026-11-12',
    notes: 'Verified and approved in demonstration workflow.',
    members: [
      {
        fullName: 'Demo Candidate 26-02',
        fullNameNe: 'नमुना आवेदक २६-०२',
        generationNo: 26,
        dateOfBirth: '2025 (AD)',
      },
    ],
  },
];
