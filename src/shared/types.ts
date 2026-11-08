export const PROFILE_SCHEMA_VERSION = 1;

export interface Address {
  line1: string;
  line2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface Basics {
  firstName: string;
  middleName: string;
  lastName: string;
  preferredName: string;
  pronouns: string;
  email: string;
  phone: string;
  phoneCountry: string;
  dateOfBirth: string;
  nationality: string;
  headline: string;
  summary: string;
  address: Address;
  hometown: Address;
}

export interface Links {
  linkedin: string;
  github: string;
  portfolio: string;
  website: string;
  twitter: string;
  other: string;
}

export type YesNo = '' | 'yes' | 'no';

export interface WorkPreferences {
  currentCompany: string;
  currentTitle: string;
  totalYearsExperience: string;
  authorizedToWork: YesNo;
  sponsorshipRequired: YesNo;
  willingToRelocate: YesNo;
  remotePreference: string;
  noticePeriod: string;
  availableDate: string;
  desiredSalary: string;
  salaryCurrency: string;
}

export interface Experience {
  id: string;
  company: string;
  title: string;
  employmentType: string;
  location: string;
  workMode: string;
  startDate: string;
  endDate: string;
  current: boolean;
  description: string;
}

export interface Education {
  id: string;
  school: string;
  degree: string;
  fieldOfStudy: string;
  location: string;
  startDate: string;
  endDate: string;
  gpa: string;
  description: string;
}

export interface Certification {
  id: string;
  name: string;
  issuer: string;
  issueDate: string;
  expiryDate: string;
  credentialId: string;
  url: string;
}

export interface ApplicationAnswer {
  id: string;
  keywords: string;
  answer: string;
}

export interface Profile {
  schemaVersion: number;
  basics: Basics;
  links: Links;
  work: WorkPreferences;
  experience: Experience[];
  education: Education[];
  skills: string[];
  languages: string[];
  certifications: Certification[];
  answers: ApplicationAnswer[];
}

export interface Settings {
  overwriteExisting: boolean;
}

export interface StoredProfile {
  profile: Profile;
  updatedAt: number | null;
}

export interface ProfileStats {
  completeness: number;
  roles: number;
  degrees: number;
  skills: number;
  certifications: number;
  missing: string[];
}

export type FillOutcome = {
  filled: number;
  skipped: number;
  fields: string[];
  categories: string[];
};

export type FillOptions = {
  overwriteExisting: boolean;
  showToast?: boolean;
};

export type RecordKind = 'experience' | 'education' | 'certification' | 'unknown';
