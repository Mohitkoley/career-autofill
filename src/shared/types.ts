export const PROFILE_SCHEMA_VERSION = 2;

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

export type SalaryPeriod = '' | 'Annual' | 'Monthly' | 'Daily' | 'Hourly';
export type SalaryBasis = '' | 'Gross' | 'Net';
export type WorkAuthorizationStatus =
  | ''
  | 'citizen'
  | 'authorized'
  | 'requires_sponsorship'
  | 'not_authorized';

export interface WorkAuthorization {
  id: string;
  country: string;
  status: WorkAuthorizationStatus;
  roleType: string;
  visaType: string;
  visaStatus: string;
  expiry: string;
  notes: string;
}

export interface SalaryExpectation {
  id: string;
  country: string;
  amount: string;
  currency: string;
  period: SalaryPeriod;
  basis: SalaryBasis;
}

export interface LanguageSkill {
  id: string;
  language: string;
  cefr: string;
  testType: string;
  testScore: string;
}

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
  salaryPeriod: SalaryPeriod;
  salaryBasis: SalaryBasis;
  currentRate: string;
  willingToNegotiate: YesNo;
  currencyPreference: string;
  minimumProjectSize: string;
  hourlyRate: string;
  hourlyCurrency: string;
  paymentTerms: string;
  timeZone: string;
  hoursPerWeek: string;
  overlapHours: string;
  responseTime: string;
  travelWillingness: YesNo;
  relocationTimeline: string;
  equipmentNotes: string;
  relocationCountries: string[];
  workAuthorizations: WorkAuthorization[];
  salaryExpectations: SalaryExpectation[];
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
  /** Career-site category: Graduate, Postgraduate, Diploma, etc. */
  level: string;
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

export interface Project {
  id: string;
  title: string;
  roles: string;
  client: string;
  industry: string;
  year: string;
  url: string;
  description: string;
  problem: string;
  outcome: string;
  deliverables: string;
  tools: string;
  testimonial: string;
  sharePermission: string;
}

export interface ProfessionalProfile {
  id: string;
  label: string;
  headline: string;
  summary: string;
  pitchShort: string;
  pitchMedium: string;
  pitchLong: string;
  targetRoles: string;
}

export interface Service {
  id: string;
  name: string;
  description: string;
  deliverables: string;
  turnaround: string;
  revisions: string;
  price: string;
  currency: string;
  addOns: string;
  idealClient: string;
  tools: string;
  portfolioUrl: string;
}

export type ApplicationStatus =
  | 'Saved'
  | 'Applied'
  | 'Interviewing'
  | 'Offer'
  | 'Rejected'
  | 'Withdrawn';

export interface Application {
  id: string;
  company: string;
  role: string;
  platform: string;
  url: string;
  appliedDate: string;
  status: ApplicationStatus;
  followUpDate: string;
  notes: string;
}

export type AnswerCategory = 'Application answer' | 'Proposal' | 'Message';

export interface ApplicationAnswer {
  id: string;
  keywords: string;
  category: AnswerCategory;
  shortAnswer: string;
  answer: string;
  detailedAnswer: string;
}

export interface Profile {
  schemaVersion: number;
  basics: Basics;
  links: Links;
  work: WorkPreferences;
  experience: Experience[];
  education: Education[];
  projects: Project[];
  skills: string[];
  keywords: string[];
  languages: LanguageSkill[];
  certifications: Certification[];
  answers: ApplicationAnswer[];
  professionalProfiles: ProfessionalProfile[];
  activeProfileId: string;
  services: Service[];
  applications: Application[];
}

export interface Settings {
  overwriteExisting: boolean;
  /** When true and an AI provider is configured, fill leftover empty fields via AI. */
  useAiAssist: boolean;
}

export interface StoredProfile {
  profile: Profile;
  updatedAt: number | null;
}

export interface ProfileStats {
  completeness: number;
  roles: number;
  degrees: number;
  projects: number;
  skills: number;
  keywords: number;
  certifications: number;
  services: number;
  applications: number;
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

export type RecordKind = 'experience' | 'education' | 'certification' | 'project' | 'unknown';
