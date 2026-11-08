import type { RecordKind } from '../shared/types';

export type RuleCategory =
  | 'Contact'
  | 'Links'
  | 'Experience'
  | 'Education'
  | 'Skills'
  | 'Certifications'
  | 'Languages'
  | 'Eligibility'
  | 'Answers';

export type ControlKind = 'text' | 'textarea' | 'select' | 'checkbox' | 'radio' | 'date';

export interface FieldRule {
  key: string;
  label: string;
  category: RuleCategory;
  patterns: RegExp[];
  negative?: RegExp[];
  priority: number;
  kinds?: ControlKind[];
  defaultKind?: RecordKind;
  requiresRecordContext?: boolean;
  contextPattern?: RegExp;
}

const yes = /\b(yes|y|true)\b/;
const no = /\b(no|n|false)\b/;

export const FIELD_RULES: FieldRule[] = [
  // Contact
  {
    key: 'firstName',
    label: 'first name',
    category: 'Contact',
    patterns: [/^(first|given|forename)( name)?$/, /^f ?name$/, /\b(first|given) name\b/],
    negative: [/last name|family name|middle name|company|school/],
    priority: 9,
  },
  {
    key: 'middleName',
    label: 'middle name',
    category: 'Contact',
    patterns: [/^middle( name)?$/, /^m ?name$/, /\bmiddle name\b/],
    priority: 9,
  },
  {
    key: 'lastName',
    label: 'last name',
    category: 'Contact',
    patterns: [/^(last|family|sur|surname)( name)?$/, /^l ?name$/, /\b(last|family|sur) name\b/],
    negative: [/first name|given name|middle name|company|school/],
    priority: 9,
  },
  {
    key: 'fullName',
    label: 'full name',
    category: 'Contact',
    patterns: [/^(full|legal|your)?\s*name$/, /\b(full|legal) name\b/],
    negative: [/company|school|user|file|project|employer|position|address|first|last|middle|domain/],
    priority: 7,
  },
  {
    key: 'preferredName',
    label: 'preferred name',
    category: 'Contact',
    patterns: [/preferred (first )?name/, /nick ?name/],
    priority: 8,
  },
  {
    key: 'pronouns',
    label: 'pronouns',
    category: 'Contact',
    patterns: [/\bpronouns?\b/],
    priority: 5,
  },
  {
    key: 'email',
    label: 'email',
    category: 'Contact',
    patterns: [/\be\s*mail\b/],
    negative: [/email (type|format)/],
    priority: 10,
  },
  {
    key: 'phone',
    label: 'phone number',
    category: 'Contact',
    patterns: [/\b(phone|mobile|cell|telephone|tel)\b/],
    negative: [/country|extension|\bext\b|phone type/],
    priority: 9,
  },
  {
    key: 'phoneCountry',
    label: 'phone country code',
    category: 'Contact',
    patterns: [/phone.*(country|dial)|(country|dial).*(code|prefix)|^country code$/],
    priority: 6,
  },
  {
    key: 'address1',
    label: 'street address',
    category: 'Contact',
    patterns: [
      /^(address|street|address line 1|street address)$/,
      /\baddress line 1\b/,
      /(current|present|mailing|residential) (street )?address/,
      /^current address$/,
    ],
    negative: [
      /line 2|apartment|suite|unit|email|ip address/,
      /hometown|home town|permanent|\bnative\b/,
    ],
    priority: 8,
  },
  {
    key: 'address2',
    label: 'address line 2',
    category: 'Contact',
    patterns: [
      /address line 2|address 2|apt|apartment|suite|unit number/,
      /(current|present|mailing|residential).*(line 2|address 2)/,
    ],
    negative: [/hometown|home town|permanent|\bnative\b/],
    priority: 9,
  },
  {
    key: 'city',
    label: 'city',
    category: 'Contact',
    patterns: [/^(city|town)$/, /\b(city|town)\b/, /(current|present) (city|town)/],
    negative: [/company|job|work|office|hometown|home town|permanent|\bnative\b/],
    priority: 9,
  },
  {
    key: 'state',
    label: 'state or province',
    category: 'Contact',
    patterns: [
      /^(state|province|region|county)$/,
      /\b(state|province)\b/,
      /(current|present) (state|province|region)/,
    ],
    negative: [/statement|status|country|hometown|home town|permanent|\bnative\b/],
    priority: 8,
  },
  {
    key: 'postalCode',
    label: 'postal code',
    category: 'Contact',
    patterns: [/\b(zip|postal|postcode)\b/, /(current|present).*(zip|postal|postcode)/],
    negative: [/hometown|home town|permanent|\bnative\b/],
    priority: 9,
  },
  {
    key: 'country',
    label: 'country',
    category: 'Contact',
    patterns: [/^(country|country of residence|current country)$/, /\bcountry\b/],
    negative: [
      /code|phone|dial|citizenship|nationality|company/,
      /hometown|home town|permanent|\bnative\b/,
    ],
    priority: 8,
  },
  {
    key: 'hometownAddress1',
    label: 'hometown street address',
    category: 'Contact',
    patterns: [
      /hometown (street )?address( line 1)?/,
      /home town (street )?address( line 1)?/,
      /permanent (street )?address( line 1)?/,
      /native address( line 1)?/,
    ],
    negative: [/line 2|address 2|apartment|suite|\bunit\b|\bcity\b|\btown\b|\bstate\b|province|postal|zip|country/],
    priority: 10,
  },
  {
    key: 'hometownAddress2',
    label: 'hometown address line 2',
    category: 'Contact',
    patterns: [
      /hometown.*(line 2|address 2)/,
      /home town.*(line 2|address 2)/,
      /permanent address (line 2|2)/,
      /hometown (apartment|suite|unit)/,
    ],
    priority: 10,
  },
  {
    key: 'hometownCity',
    label: 'hometown city',
    category: 'Contact',
    patterns: [
      /hometown (city|town|location)/,
      /home town (city|town|location)/,
      /permanent (city|town|location)/,
      /native (place|town|city)/,
      /^(hometown|home town|native place|native town|place of birth)$/,
    ],
    negative: [/street|address|postal|zip|\bstate\b|province|country|region/],
    priority: 9,
  },
  {
    key: 'hometownState',
    label: 'hometown state or province',
    category: 'Contact',
    patterns: [
      /hometown (state|province|region)/,
      /home town (state|province|region)/,
      /permanent (state|province|region)/,
    ],
    priority: 10,
  },
  {
    key: 'hometownPostalCode',
    label: 'hometown postal code',
    category: 'Contact',
    patterns: [/hometown.*(zip|postal|postcode)/, /home town.*(zip|postal|postcode)/, /permanent.*(zip|postal|postcode)/],
    priority: 10,
  },
  {
    key: 'hometownCountry',
    label: 'hometown country',
    category: 'Contact',
    patterns: [/hometown country/, /home town country/, /permanent address country/],
    priority: 10,
  },
  {
    key: 'dateOfBirth',
    label: 'date of birth',
    category: 'Contact',
    patterns: [/date of birth|birth ?date|birthday|\bbday\b|\bdob\b/],
    priority: 7,
  },
  {
    key: 'nationality',
    label: 'nationality',
    category: 'Contact',
    patterns: [/\bnationality\b|\bcitizenship\b/],
    negative: [/dual|country/],
    priority: 6,
  },
  {
    key: 'headline',
    label: 'professional headline',
    category: 'Contact',
    patterns: [/\b(headline|tagline|professional title|personal title)\b/],
    priority: 7,
  },
  {
    key: 'summary',
    label: 'professional summary',
    category: 'Contact',
    patterns: [
      /professional (summary|profile|statement)/,
      /profile summary/,
      /\babout (you|me)\b/,
      /personal (summary|statement)/,
      /career (summary|objective)/,
      /(summary|objective)$/,
      /\bbio\b/,
    ],
    negative: [/job|role|education|academic/],
    priority: 6,
  },
  {
    key: 'location',
    label: 'location',
    category: 'Contact',
    patterns: [/^(location|current location|where are you based)$/, /\blocation\b/],
    negative: [/job|company|office|school|university|hometown|home town|permanent|\bnative\b/],
    priority: 5,
    requiresRecordContext: false,
  },

  // Links
  {
    key: 'linkedin',
    label: 'LinkedIn',
    category: 'Links',
    patterns: [/linked ?in/],
    priority: 10,
  },
  {
    key: 'github',
    label: 'GitHub',
    category: 'Links',
    patterns: [/git ?hub/],
    priority: 10,
  },
  {
    key: 'portfolio',
    label: 'portfolio',
    category: 'Links',
    patterns: [/\bportfolio\b|personal (web ?site|site)|work samples?/],
    priority: 8,
  },
  {
    key: 'website',
    label: 'website',
    category: 'Links',
    patterns: [/^(web ?site|personal url|url)$/, /\bweb ?site\b/],
    negative: [/linkedin|github|portfolio|twitter|company|school/],
    priority: 6,
  },
  {
    key: 'twitter',
    label: 'X / Twitter',
    category: 'Links',
    patterns: [/\btwitter\b|\bx\.com\b|\bx profile\b/],
    priority: 8,
  },
  {
    key: 'otherLink',
    label: 'other link',
    category: 'Links',
    patterns: [/other (link|web ?site|url)|additional (link|url)/],
    priority: 6,
  },

  // Experience
  {
    key: 'company',
    label: 'company',
    category: 'Experience',
    patterns: [/\b(company|employer|organisation|organization)\b/],
    negative: [/school|university|college|email|website|url|domain|address|phone|job board/],
    priority: 8,
    defaultKind: 'experience',
  },
  {
    key: 'jobTitle',
    label: 'job title',
    category: 'Experience',
    patterns: [
      /^(job title|position|role|title|current role|your role|role title)$/,
      /\b(job title|position title|current role)\b/,
    ],
    negative: [/salutation|prefix|mr|mrs|ms|miss|dr|page title|how did|hear about|why|describe|tell us/],
    priority: 8,
    defaultKind: 'experience',
  },
  {
    key: 'currentRole',
    label: 'current role',
    category: 'Experience',
    patterns: [/currently (work|employ)|current(ly)? (role|position)|i currently work|present position/],
    priority: 9,
    kinds: ['checkbox'],
    defaultKind: 'experience',
  },
  {
    key: 'employmentType',
    label: 'employment type',
    category: 'Experience',
    patterns: [/employment type|job type|type of employment|employment status/],
    priority: 8,
    defaultKind: 'experience',
  },
  {
    key: 'workLocation',
    label: 'work location',
    category: 'Experience',
    patterns: [/work location|office location|job location|place of work/],
    priority: 8,
    defaultKind: 'experience',
  },
  {
    key: 'recordDescription',
    label: 'role description',
    category: 'Experience',
    patterns: [/job description|role description|responsibilities|achievements|duties|description/],
    priority: 4,
    contextPattern: /experience|employment|work history|career|job|role|position|education|academic|school|university/,
  },

  // Education
  {
    key: 'school',
    label: 'school',
    category: 'Education',
    patterns: [/\b(school|university|college|institution|alma mater)\b/],
    negative: [/company|employer|high school diploma|location|city|country|website|url/],
    priority: 9,
    defaultKind: 'education',
  },
  {
    key: 'degree',
    label: 'degree',
    category: 'Education',
    patterns: [/\b(degree|qualification|education level|highest education)\b/, /^education$/],
    priority: 9,
    defaultKind: 'education',
  },
  {
    key: 'fieldOfStudy',
    label: 'field of study',
    category: 'Education',
    patterns: [/field of study|\bmajor\b|discipline|speciali[sz]ation|\bsubject\b|concentration/],
    priority: 8,
    defaultKind: 'education',
  },
  {
    key: 'gpa',
    label: 'GPA',
    category: 'Education',
    patterns: [/\bgpa\b|grade point/],
    priority: 9,
    defaultKind: 'education',
  },
  {
    key: 'educationLocation',
    label: 'school location',
    category: 'Education',
    patterns: [/school (location|city)|university (location|city)|college (location|city)/],
    priority: 8,
    defaultKind: 'education',
  },
  {
    key: 'educationDescription',
    label: 'education details',
    category: 'Education',
    patterns: [/education (description|details)|academic (summary|achievements)|coursework/],
    priority: 6,
    defaultKind: 'education',
  },

  // Dates (resolved by the surrounding section)
  {
    key: 'startDate',
    label: 'start date',
    category: 'Experience',
    patterns: [/^(start|from) (date|month|year)$/, /\b(start|from) (date|month|year)\b/, /^(start|from)$/],
    priority: 3,
    kinds: ['text', 'date', 'select'],
  },
  {
    key: 'endDate',
    label: 'end date',
    category: 'Experience',
    patterns: [
      /^(end|to|completion) (date|month|year)$/,
      /\b(end|completion) (date|month|year)\b/,
      /graduation (date|month|year)/,
      /date (completed|finished)/,
      /^(end|to)$/,
    ],
    priority: 3,
    kinds: ['text', 'date', 'select'],
  },

  // Skills and languages
  {
    key: 'skills',
    label: 'skills',
    category: 'Skills',
    patterns: [/\b(skills|competencies|expertise|technologies|technical proficiencies)\b/],
    negative: [/skill level|rate your/],
    priority: 8,
  },
  {
    key: 'languages',
    label: 'languages',
    category: 'Languages',
    patterns: [/\blanguages?\b/],
    negative: [/language (code|level|proficiency)/],
    priority: 7,
  },

  // Certifications
  {
    key: 'certificationName',
    label: 'certification name',
    category: 'Certifications',
    patterns: [/certification name|certificate name|\bcertification\b|\bcredential\b|\blicen[cs]e\b/],
    negative: [/\b(url|link|id|number|issuer|date|expiry|expiration)\b/],
    priority: 7,
    defaultKind: 'certification',
  },
  {
    key: 'certificationIssuer',
    label: 'certification issuer',
    category: 'Certifications',
    patterns: [/issuing (organization|body|authority)|certification issuer|awarded by/],
    priority: 8,
    defaultKind: 'certification',
  },
  {
    key: 'certificationIssueDate',
    label: 'certification issue date',
    category: 'Certifications',
    patterns: [/(issue|issued|earned|obtained) (date|on)/, /date (issued|earned|obtained)/],
    priority: 7,
    defaultKind: 'certification',
  },
  {
    key: 'certificationExpiryDate',
    label: 'certification expiry date',
    category: 'Certifications',
    patterns: [/(expiry|expiration|expires|valid until) date?/],
    priority: 7,
    defaultKind: 'certification',
  },
  {
    key: 'certificationId',
    label: 'credential ID',
    category: 'Certifications',
    patterns: [/credential id|license number|certification number|credential number/],
    priority: 7,
    defaultKind: 'certification',
  },
  {
    key: 'certificationUrl',
    label: 'credential URL',
    category: 'Certifications',
    patterns: [/credential (url|link)|verification url|certification url/],
    priority: 7,
    defaultKind: 'certification',
  },

  // Eligibility and work preferences
  {
    key: 'authorizedToWork',
    label: 'work authorization',
    category: 'Eligibility',
    patterns: [
      /authori[sz]ed to work/,
      /eligible to work/,
      /right to work/,
      /legally (allowed|able|authori[sz]ed) to work/,
      /work authori[sz]ation/,
    ],
    priority: 10,
    kinds: ['select', 'radio', 'checkbox', 'text'],
  },
  {
    key: 'sponsorshipRequired',
    label: 'visa sponsorship',
    category: 'Eligibility',
    patterns: [/sponsor(ship)?|visa support/],
    priority: 10,
    kinds: ['select', 'radio', 'checkbox', 'text'],
  },
  {
    key: 'willingToRelocate',
    label: 'relocation',
    category: 'Eligibility',
    patterns: [/\brelocat(e|ion)\b|willing to move/],
    priority: 9,
    kinds: ['select', 'radio', 'checkbox', 'text'],
  },
  {
    key: 'remotePreference',
    label: 'work arrangement',
    category: 'Eligibility',
    patterns: [/remote (work|preference)|work (arrangement|setting|mode)|on ?site|hybrid/],
    priority: 7,
    kinds: ['select', 'radio', 'text'],
  },
  {
    key: 'noticePeriod',
    label: 'notice period',
    category: 'Eligibility',
    patterns: [/notice period|how much notice|availability to start/],
    priority: 6,
  },
  {
    key: 'availableDate',
    label: 'available start date',
    category: 'Eligibility',
    patterns: [
      /available (start )?date/,
      /earliest (start|availability)/,
      /when can you start/,
      /date available/,
      /availability date/,
    ],
    priority: 10,
    kinds: ['text', 'date', 'select'],
  },
  {
    key: 'desiredSalary',
    label: 'desired salary',
    category: 'Eligibility',
    patterns: [
      /(desired|expected|target).*(salary|compensation|pay)/,
      /salary (expectation|requirement)/,
      /compensation (expectation|requirement)/,
    ],
    priority: 9,
  },
  {
    key: 'totalYearsExperience',
    label: 'years of experience',
    category: 'Eligibility',
    patterns: [/years? of experience|total experience|experience \(years\)/],
    priority: 8,
  },
  {
    key: 'salaryCurrency',
    label: 'salary currency',
    category: 'Eligibility',
    patterns: [/salary currency|compensation currency|preferred currency/],
    priority: 7,
  },
];

export const RULE_BY_KEY = new Map(FIELD_RULES.map((rule) => [rule.key, rule]));

export const AUTOCOMPLETE_KEYS: Record<string, string> = {
  name: 'fullName',
  'given-name': 'firstName',
  'additional-name': 'middleName',
  'family-name': 'lastName',
  nickname: 'preferredName',
  email: 'email',
  tel: 'phone',
  'tel-country-code': 'phoneCountry',
  organization: 'company',
  'organization-title': 'jobTitle',
  'street-address': 'address1',
  'address-line1': 'address1',
  'address-line2': 'address2',
  'address-level2': 'city',
  'address-level1': 'state',
  'postal-code': 'postalCode',
  country: 'country',
  'country-name': 'country',
  url: 'website',
  bday: 'dateOfBirth',
  language: 'languages',
};

export function parseAutocomplete(value: string): string | null {
  const tokens = value.toLowerCase().split(/\s+/).filter(Boolean);
  for (let index = tokens.length - 1; index >= 0; index -= 1) {
    const key = AUTOCOMPLETE_KEYS[tokens[index]];
    if (key) return key;
  }
  return null;
}

export function detectBooleanChoice(value: string): boolean | null {
  const normalized = value.toLowerCase().trim();
  if (yes.test(normalized)) return true;
  if (no.test(normalized)) return false;
  return null;
}
