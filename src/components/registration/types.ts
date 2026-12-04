import type { BirthDatePrecision } from '@/types/database';

export type RegistrationStep = 1 | 2 | 3 | 4 | 5;

export type LivingStatus = 'living' | 'deceased' | 'unknown';

export interface DraftGenerationMember {
  /** Local client key for React list rendering */
  clientId: string;
  generationNo: number;
  fullName: string;
  fullNameNe: string;
  birthDate: string;
  birthDatePrecision: BirthDatePrecision;
  livingStatus: LivingStatus;
  photoFile?: File | null;
  photoPreviewUrl?: string | null;
}

export interface ApplicantContact {
  phone: string;
  email: string;
  address: string;
}
