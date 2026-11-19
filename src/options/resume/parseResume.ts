import { emptyProfile, makeId, newProject, normalizeProfile } from '../../shared/defaults';
import type {
  Certification,
  Education,
  Experience,
  LanguageSkill,
  Profile,
  Project,
} from '../../shared/types';

type SectionKey =
  | 'summary'
  | 'experience'
  | 'education'
  | 'projects'
  | 'skills'
  | 'keywords'
  | 'languages'
  | 'certifications';

export interface ResumeParseResult {
  profile: Profile;
  warnings: string[];
  textLength: number;
}

const SECTION_PATTERNS: Array<{ key: SectionKey; pattern: RegExp }> = [
  {
    key: 'summary',
    pattern:
      /^(professional |career |executive )?(summary|profile|objective|about me|about|personal statement)$/,
  },
  {
    key: 'experience',
    pattern:
      /^(work |professional |employment |career )?(experience|history|employment history|work history)$/,
  },
  {
    key: 'education',
    pattern: /^(education|academic background|academics|qualifications|academic qualifications)$/,
  },
  {
    key: 'projects',
    pattern: /^(selected |personal |key |featured )?(projects|project experience|portfolio|case studies)$/,
  },
  {
    key: 'skills',
    pattern:
      /^(technical |core |key |professional )?(skills|competencies|expertise|technologies|tech stack|tools|technical proficiencies)$/,
  },
  {
    key: 'keywords',
    pattern: /^(keywords|tags|specialties|specialisations|specializations|areas of expertise)$/,
  },
  { key: 'languages', pattern: /^(languages|languages spoken|language proficiency)$/ },
  {
    key: 'certifications',
    pattern: /^(certifications|certificates|licenses|licences|credentials|certifications & licenses)$/,
  },
];

const ROLE_WORDS =
  /\b(engineer|developer|designer|manager|analyst|scientist|consultant|specialist|architect|lead|director|intern|associate|officer|founder|owner|head|principal|staff|administrator|programmer|researcher|strategist|editor|producer|marketer)\b/i;

const COMPANY_WORDS =
  /\b(inc|ltd|llc|corp|corporation|company|co\.|labs?|technologies|technology|solutions|systems|studio|agency|group|bank|consulting|services|foundation|university|college|institute)\b/i;

const TECH_WORDS =
  /\b(kotlin|java|python|javascript|typescript|react|android|ios|swift|flutter|ml|machine learning|sql|aws|azure|gcp|docker|kubernetes|figma|node|spring|django|tensorflow|pytorch)\b/i;

const MONTH_NUMBER: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

const COUNTRY_NAMES = new Set([
  'india',
  'united states',
  'united states of america',
  'usa',
  'us',
  'united kingdom',
  'uk',
  'canada',
  'australia',
  'germany',
  'france',
  'netherlands',
  'singapore',
  'united arab emirates',
  'uae',
  'ireland',
  'new zealand',
  'south africa',
  'brazil',
  'mexico',
  'spain',
  'italy',
  'sweden',
  'switzerland',
  'japan',
  'china',
  'south korea',
  'poland',
  'portugal',
  'denmark',
  'norway',
  'finland',
  'austria',
  'belgium',
  'israel',
  'saudi arabia',
  'qatar',
  'indonesia',
  'malaysia',
  'philippines',
  'vietnam',
  'nigeria',
  'kenya',
  'argentina',
  'chile',
  'colombia',
  'pakistan',
  'bangladesh',
  'sri lanka',
  'nepal',
]);

function cleanLine(value: string): string {
  return value
    .replace(/\u00a0/g, ' ')
    .replace(/\t/g, ' ')
    .replace(/[ ]{2,}/g, ' ')
    .trim();
}

function normalizeLines(text: string): string[] {
  const raw = text
    .replace(/\r\n?/g, '\n')
    .replace(/\u00a0/g, ' ')
    .replace(/[\u2010-\u2015]/g, '-')
    .replace(/[•●▪◦]/g, '•')
    .split('\n')
    .map(cleanLine);

  const lines: string[] = [];
  for (const line of raw) {
    if (!line) {
      if (lines[lines.length - 1] !== '') lines.push('');
      continue;
    }
    if (/^(page\s*)?\d+(\s*(of|\/)\s*\d+)?$/i.test(line)) continue;
    if (/^(resume|curriculum vitae|cv)$/i.test(line)) continue;
    lines.push(line);
  }
  while (lines[0] === '') lines.shift();
  while (lines[lines.length - 1] === '') lines.pop();
  return lines;
}

function detectHeading(line: string): { key: SectionKey; remainder: string } | null {
  const cleaned = cleanLine(line).replace(/^[•\-–—]\s*/, '').replace(/:$/, '');
  const inline = /^([^:]{2,48}):\s*(.+)$/.exec(cleaned);
  const headingCandidate = inline ? inline[1] : cleaned;
  const normalized = headingCandidate.toLowerCase().trim();
  if (normalized.length > 55) return null;

  for (const { key, pattern } of SECTION_PATTERNS) {
    if (pattern.test(normalized)) {
      return { key, remainder: inline ? inline[2].trim() : '' };
    }
  }
  return null;
}

function splitSections(lines: string[]): {
  header: string[];
  sections: Partial<Record<SectionKey, string[]>>;
} {
  const header: string[] = [];
  const sections: Partial<Record<SectionKey, string[]>> = {};
  let current: SectionKey | null = null;

  for (const line of lines) {
    const heading = detectHeading(line);
    if (heading) {
      current = heading.key;
      if (!sections[current]) sections[current] = [];
      if (heading.remainder) sections[current]?.push(heading.remainder);
      continue;
    }
    if (current) sections[current]?.push(line);
    else header.push(line);
  }

  return { header, sections };
}

function cleanSection(lines: string[] | undefined): string[] {
  if (!lines) return [];
  return lines.map(cleanLine).filter(Boolean);
}

function joinParagraphs(lines: string[]): string {
  const paragraphs: string[] = [];
  let current: string[] = [];
  for (const line of lines) {
    if (!line) {
      if (current.length) {
        paragraphs.push(current.join(' '));
        current = [];
      }
      continue;
    }
    current.push(line);
  }
  if (current.length) paragraphs.push(current.join(' '));
  return paragraphs.join('\n\n');
}

function toTitleCase(value: string): string {
  if (value === value.toUpperCase() || value === value.toLowerCase()) {
    return value
      .toLowerCase()
      .split(/\s+/)
      .map((word) => (word ? word[0].toUpperCase() + word.slice(1) : word))
      .join(' ');
  }
  return value;
}

function nameFromHeader(header: string[]): string {
  for (const line of header.slice(0, 14)) {
    if (!line || /@|https?:\/\/|www\.|linkedin|github|\d{3,}/i.test(line)) continue;
    if (/,|\||\/|·/.test(line)) continue;
    if (ROLE_WORDS.test(line) || TECH_WORDS.test(line)) continue;
    if (/resume|curriculum|profile|summary|contact|phone|email/i.test(line)) continue;
    const words = line.replace(/[^A-Za-z' -]/g, '').trim().split(/\s+/).filter(Boolean);
    if (words.length < 2 || words.length > 4) continue;
    if (words[0].length < 2 || words[words.length - 1].length < 2) continue;
    return toTitleCase(words.join(' '));
  }
  return '';
}

function findEmail(text: string): string {
  return /[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/.exec(text)?.[0] ?? '';
}

function findPhone(headerText: string): string {
  const candidates = headerText.match(/(?:\+?\d[\d\s().-]{6,}\d)/g) ?? [];
  const scored = candidates
    .map((candidate) => {
      const value = candidate.trim();
      const digits = value.replace(/\D/g, '');
      let score = 0;
      if (value.startsWith('+')) score += 4;
      if (value.includes('(') || value.includes(')')) score += 2;
      if (/\d[\s.-]\d/.test(value)) score += 1;
      if (digits.length >= 10 && digits.length <= 13) score += 3;
      if (/^(19|20)\d{2}\s*[-–]\s*(19|20)\d{2}$/.test(value)) score -= 8;
      if (digits.length < 7 || digits.length > 15) score -= 10;
      return { value, score };
    })
    .filter((candidate) => candidate.score > 0)
    .sort((left, right) => right.score - left.score);
  return scored[0]?.value ?? '';
}

function normalizeUrl(value: string): string {
  const cleaned = value.replace(/[),.;]+$/g, '');
  return /^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`;
}

function findLinks(text: string): Profile['links'] {
  const links: Profile['links'] = {
    linkedin: '',
    github: '',
    portfolio: '',
    website: '',
    twitter: '',
    other: '',
  };
  const matches = text.match(
    /(?:https?:\/\/)?(?:www\.)?(?:linkedin\.com|github\.com|twitter\.com|x\.com|behance\.net|dribbble\.com|medium\.com|[a-z0-9-]+\.[a-z]{2,})(?:\/[^\s)<>]*)?/gi,
  ) ?? [];

  for (const match of matches) {
    if (!match || /@/.test(match)) continue;
    const lower = match.toLowerCase();
    if (/\.(png|jpg|jpeg|gif|pdf)$/i.test(lower)) continue;
    const url = normalizeUrl(match);
    if (lower.includes('linkedin.com')) {
      links.linkedin ||= url;
    } else if (lower.includes('github.com')) {
      links.github ||= url;
    } else if (lower.includes('twitter.com') || lower.includes('x.com')) {
      links.twitter ||= url;
    } else if (!links.portfolio) {
      links.portfolio = url;
    } else if (!links.website) {
      links.website = url;
    } else if (!links.other) {
      links.other = url;
    }
  }
  return links;
}

function findAddress(header: string[]): Profile['basics']['address'] {
  const empty = { line1: '', line2: '', city: '', state: '', postalCode: '', country: '' };
  for (const line of header.slice(0, 14)) {
    const segments = line.split(/\s*[|·•]\s*/);
    for (const segment of segments) {
      const value = segment.trim();
      if (!value || /@|https?:\/\/|linkedin|github/i.test(value)) continue;
      if (ROLE_WORDS.test(value) || TECH_WORDS.test(value)) continue;
      if (/\d[\d\s().-]{6,}\d/.test(value)) continue;
      if (value.length > 70 || !value.includes(',')) continue;
      const parts = value.split(',').map((part) => part.trim()).filter(Boolean);
      if (parts.length < 2 || parts.length > 4) continue;
      if (parts.some((part) => /\d{4,}/.test(part))) continue;
      const last = parts[parts.length - 1].toLowerCase();
      if (COUNTRY_NAMES.has(last)) {
        return {
          ...empty,
          city: parts[0],
          state: parts.length === 3 ? parts[1] : '',
          country: parts[parts.length - 1],
        };
      }
      if (parts.length === 2 && /^[A-Z]{2}$/.test(parts[1])) {
        return { ...empty, city: parts[0], state: parts[1], country: '' };
      }
    }
  }
  return empty;
}

function findHeadline(header: string[], name: string): string {
  for (const line of header.slice(0, 14)) {
    if (!line || line === name) continue;
    if (/@|https?:\/\/|www\.|linkedin|github|\+\d[\d\s().-]{6,}/i.test(line)) continue;
    if (line.length > 120) continue;
    if (!ROLE_WORDS.test(line) && !TECH_WORDS.test(line)) continue;
    return line.replace(/^[•\-–—]\s*/, '').trim();
  }
  return '';
}

function dateParts(token: string, end: boolean): { date: string; current: boolean } {
  const value = token.trim().replace(/\./g, '');
  if (/^(present|current|now|ongoing)$/i.test(value)) {
    return { date: '', current: true };
  }
  const monthYear = /^([A-Za-z]+)\s+(\d{4})$/.exec(value);
  if (monthYear) {
    const month = MONTH_NUMBER[monthYear[1].toLowerCase()];
    if (month) return { date: `${monthYear[2]}-${String(month).padStart(2, '0')}`, current: false };
  }
  const numeric = /^(\d{1,2})\/(\d{4})$/.exec(value);
  if (numeric) {
    const month = Number(numeric[1]);
    if (month >= 1 && month <= 12) {
      return { date: `${numeric[2]}-${String(month).padStart(2, '0')}`, current: false };
    }
  }
  const year = /^(\d{4})$/.exec(value);
  if (year) return { date: `${year[1]}-${end ? '12' : '01'}`, current: false };
  return { date: '', current: false };
}

function parseDateRange(value: string): { startDate: string; endDate: string; current: boolean } | null {
  const text = value
    .replace(/\b(19|20)\d{2}\s*[-–]\s*(19|20)\d{2}\b/g, (match) => match.replace(/\s*[-–]\s*/, ' – '))
    .replace(/\b(present|current|now|ongoing)\b/gi, 'Present');
  const match =
    /((?:[A-Za-z]{3,9}\.?\s*)?\d{4}|\d{1,2}\/\d{4})\s*[-–—]\s*((?:[A-Za-z]{3,9}\.?\s*)?\d{4}|\d{1,2}\/\d{4}|Present)/i.exec(
      text,
    );
  if (!match) return null;
  const start = dateParts(match[1], false);
  const end = dateParts(match[2], true);
  return { startDate: start.date, endDate: end.date, current: end.current };
}

function stripDate(value: string): string {
  return value
    .replace(
      /((?:[A-Za-z]{3,9}\.?\s*)?\d{4}|\d{1,2}\/\d{4})\s*[-–—]\s*((?:[A-Za-z]{3,9}\.?\s*)?\d{4}|\d{1,2}\/\d{4}|present|current|now|ongoing)/gi,
      '',
    )
    .replace(/\b(?:present|current|now|ongoing)\b/gi, '')
    .replace(/[·|,;–—-]\s*$/g, '')
    .replace(/^\s*[·|,;–—-]/g, '')
    .trim();
}

function splitHeadingSegments(values: string[]): string[] {
  return values
    .flatMap((value) => value.split(/\s*[|·•—]\s*/))
    .map((value) => value.trim())
    .filter(Boolean);
}

function classifyTitleCompany(headerLines: string[], dateLine: string): { title: string; company: string } {
  const segments = splitHeadingSegments([...headerLines, stripDate(dateLine)])
    .map((segment) => segment.replace(/^[•\-–—]\s*/, '').trim())
    .filter(Boolean);

  if (segments.length === 0) return { title: '', company: '' };
  if (segments.length === 1) {
    const atSplit = /^(.+?)\s+(?:at|@)\s+(.+)$/i.exec(segments[0]);
    if (atSplit) return { title: atSplit[1].trim(), company: atSplit[2].trim() };
    return { title: segments[0], company: '' };
  }

  const role = segments.find((segment) => ROLE_WORDS.test(segment));
  const company = segments.find((segment) => segment !== role && COMPANY_WORDS.test(segment));
  if (role && company) return { title: role, company };
  if (role) {
    const other = segments.find((segment) => segment !== role);
    return { title: role, company: other ?? '' };
  }
  if (company) {
    const other = segments.find((segment) => segment !== company);
    return { title: other ?? '', company };
  }
  return { title: segments[0], company: segments[1] ?? '' };
}

function stripBullet(value: string): string {
  return value.replace(/^[•\-*–—]\s*/, '').replace(/\s+/g, ' ').trim();
}

function parseExperience(lines: string[]): Experience[] {
  const section = lines.map(cleanLine);
  const dateIndices: number[] = [];
  section.forEach((line, index) => {
    if (parseDateRange(line)) dateIndices.push(index);
  });

  const entries: Experience[] = [];
  if (dateIndices.length > 0) {
    for (let index = 0; index < dateIndices.length; index += 1) {
      const dateIndex = dateIndices[index];
      const nextDateIndex = dateIndices[index + 1] ?? section.length;
      const date = parseDateRange(section[dateIndex]);
      if (!date) continue;

      const headerLines: string[] = [];
      for (let cursor = dateIndex - 1; cursor >= 0 && headerLines.length < 2; cursor -= 1) {
        const candidate = section[cursor];
        if (!candidate || /^[•\-*–—]/.test(candidate)) break;
        if (parseDateRange(candidate)) break;
        headerLines.unshift(candidate);
      }

      const descriptionLines: string[] = [];
      for (let cursor = dateIndex + 1; cursor < nextDateIndex; cursor += 1) {
        const candidate = section[cursor];
        if (!candidate) continue;
        if (!/^[•\-*–—]/.test(candidate) && descriptionLines.length === 0) continue;
        if (!/^[•\-*–—]/.test(candidate) && descriptionLines.length > 0) break;
        descriptionLines.push(stripBullet(candidate));
      }

      const { title, company } = classifyTitleCompany(headerLines, section[dateIndex]);
      entries.push({
        id: makeId(),
        company: company || '',
        title: title || '',
        employmentType: '',
        location: '',
        workMode: '',
        startDate: date.startDate,
        endDate: date.endDate,
        current: date.current,
        description: descriptionLines.join('\n'),
      });
    }
  }

  if (entries.length === 0) {
    const blocks = splitBlocks(section);
    for (const block of blocks.slice(0, 20)) {
      const header = block.filter((line) => line && !/^[•\-*–—]/.test(line));
      if (header.length === 0) continue;
      const titleIndex = header.findIndex((line) => ROLE_WORDS.test(line));
      const title = titleIndex >= 0 ? header[titleIndex] : header[0];
      const company =
        header.find((line, index) => index !== titleIndex && COMPANY_WORDS.test(line)) ??
        header.find((line, index) => index !== titleIndex && line !== title) ??
        '';
      const description = block
        .filter((line) => /^[•\-*–—]/.test(line))
        .map(stripBullet)
        .join('\n');
      entries.push({
        id: makeId(),
        company,
        title,
        employmentType: '',
        location: '',
        workMode: '',
        startDate: '',
        endDate: '',
        current: false,
        description,
      });
    }
  }

  return entries
    .filter((entry) => entry.title || entry.company)
    .slice(0, 15);
}

function splitBlocks(lines: string[]): string[][] {
  const cleaned: string[][] = [];
  let current: string[] = [];
  for (const line of lines) {
    if (!line) {
      if (current.length) {
        cleaned.push(current);
        current = [];
      }
      continue;
    }
    current.push(line);
  }
  if (current.length) cleaned.push(current);
  return cleaned;
}

function parseEducation(lines: string[]): Education[] {
  const blocks = splitBlocks(lines);
  const entries: Education[] = [];
  for (const block of blocks.slice(0, 15)) {
    const degreeLine =
      block.find((line) =>
        /\b(bachelor|master|b\.?tech|b\.?e\.?\b|b\.?sc|b\.?a\.?\b|m\.?sc|m\.?a\.?\b|mba|ph\.?d|doctor|diploma|high school|associate)\b/i.test(
          line,
        ),
      ) ?? block.find((line) => !ROLE_WORDS.test(line) && line.length > 3);
    const schoolLine =
      block.find((line) =>
        /\b(university|college|institute|school|academy|polytechnic|iit|iim|mit|nit|bits|isb)\b/i.test(
          line,
        ),
      ) ??
      block.find(
        (line) =>
          line !== degreeLine &&
          !/\b(gpa|cgpa|grade|percentage|coursework)\b/i.test(line) &&
          !/\b(bachelor|master|b\.?tech|b\.?e\.?|b\.?sc|b\.?a\.?|m\.?sc|m\.?a\.?|mba|ph\.?d|doctor|diploma|high school|associate)\b/i.test(
            line,
          ),
      ) ??
      '';
    if (!degreeLine && !schoolLine) continue;

    const source = degreeLine ?? schoolLine;
    const date = parseDateRange(block.join(' '));
    const gpaMatch = /\b(?:gpa|cgpa|grade|percentage)\s*[:\-]?\s*([\d.]+\s*(?:\/\s*[\d.]+)?%?)/i.exec(
      block.join(' '),
    );
    let degree = stripDate(source).replace(/^[•\-–—]\s*/, '').trim();
    let fieldOfStudy = '';
    const inMatch = /^(.+?)\s+in\s+(.+)$/i.exec(degree);
    if (inMatch) {
      degree = inMatch[1].trim();
      fieldOfStudy = inMatch[2].replace(/[,;].*$/, '').trim();
    } else {
      const parenMatch = /^(.+?)\s*\((.+)\)$/.exec(degree);
      if (parenMatch) {
        degree = parenMatch[1].trim();
        fieldOfStudy = parenMatch[2].trim();
      }
    }

    let school = stripDate(schoolLine).replace(/^[•\-–—]\s*/, '').trim();
    if (!school && source !== schoolLine) {
      const parts = splitHeadingSegments([source]);
      school = parts.find((part) => /\b(university|college|institute|school|academy|iit|iim|mit|nit|bits|isb)\b/i.test(part)) ?? '';
    }
    if (school && school === degree) school = '';

    if (degree.toLowerCase() === school.toLowerCase()) degree = '';

    entries.push({
      id: makeId(),
      school,
      level: inferEducationLevel(degree),
      degree,
      fieldOfStudy,
      location: '',
      startDate: date?.startDate ?? '',
      endDate: date?.endDate ?? '',
      gpa: gpaMatch?.[1]?.trim() ?? '',
      description: '',
    });
  }
  return entries.filter((entry) => entry.school || entry.degree).slice(0, 10);
}

function inferEducationLevel(degree: string): string {
  const text = degree.toLowerCase();
  if (/\b(phd|ph\.d|doctorate|doctoral|dphil)\b/.test(text)) return 'Doctorate';
  if (/\b(post[\s-]?grad|master|m\.?tech|m\.?sc|m\.?s\.?\b|m\.?a\.?\b|mba|m\.?des|m\.?com)\b/.test(text)) {
    return 'Postgraduate';
  }
  if (/\b(bachelor|b\.?tech|b\.?e\.?\b|b\.?sc|b\.?s\.?\b|b\.?a\.?\b|b\.?des|b\.?com|under[\s-]?grad|graduate)\b/.test(text)) {
    return 'Graduate';
  }
  if (/\b(associate)\b/.test(text)) return 'Associate';
  if (/\b(diploma|vocational|polytechnic)\b/.test(text)) return 'Diploma';
  if (/\b(higher secondary|intermediate|12th|hsc|puc|a[\s-]?levels?)\b/.test(text)) {
    return 'Higher Secondary';
  }
  if (/\b(high school|secondary|10th|ssc|gcse)\b/.test(text)) return 'High School';
  if (/\b(certificate|certification)\b/.test(text)) return 'Professional Certificate';
  return '';
}

function splitProjectBlocks(lines: string[]): string[][] {
  const blocks: string[][] = [];
  let current: string[] = [];
  let hasBullet = false;
  const flush = () => {
    if (current.length) blocks.push(current);
    current = [];
    hasBullet = false;
  };
  for (const line of lines) {
    if (!line) {
      flush();
      continue;
    }
    const bullet = /^[•\-*–—]/.test(line);
    if (!bullet && current.length > 0 && hasBullet) flush();
    current.push(line);
    if (bullet) hasBullet = true;
  }
  flush();
  return blocks;
}

function parseProjects(lines: string[]): Project[] {
  const blocks = splitProjectBlocks(lines);
  const entries: Project[] = [];
  for (const block of blocks.slice(0, 15)) {
    const first = block.find((line) => line && !/^[•\-*–—]/.test(line));
    if (!first) continue;
    const rawTitle = stripDate(first)
      .replace(/[\s|·–—-]*(19|20)\d{2}\s*$/, '')
      .trim();
    const titleParts = splitHeadingSegments([rawTitle]);
    const title = titleParts[0] ?? '';
    if (!title) continue;
    const roles =
      titleParts.find((part, index) => index > 0 && ROLE_WORDS.test(part)) ??
      block.find((line, index) => index > 0 && ROLE_WORDS.test(line)) ??
      '';
    const clientMatch = /\bclient\s*[:\-]\s*([^|\n]+)/i.exec(block.join('\n'));
    const yearMatch = /\b(19|20)\d{2}\b/.exec(block.join(' '));
    const url = /(?:https?:\/\/|www\.)[^\s)]+/i.exec(block.join(' '))?.[0] ?? '';
    const descriptionLines = block
      .filter((line) => line !== first)
      .map(stripBullet)
      .filter(Boolean);
    const subtitleParts = titleParts.slice(1).filter((part) => {
      if (/\b(19|20)\d{2}\b/.test(part)) return false;
      if (part === roles || ROLE_WORDS.test(part)) return false;
      if (/^client\s*[:\-]/i.test(part)) return false;
      return true;
    });
    entries.push({
      ...newProject(),
      id: makeId(),
      title,
      roles: roles === title ? '' : roles,
      client: clientMatch?.[1]?.trim().replace(/[.,;]$/, '') ?? '',
      year: yearMatch?.[0] ?? '',
      url,
      description: [...subtitleParts, ...descriptionLines].filter(Boolean).join('\n'),
    });
  }
  return entries.filter((entry) => entry.title).slice(0, 12);
}

function parseCertifications(lines: string[]): Certification[] {
  const entries: Certification[] = [];
  for (const line of lines) {
    const clean = stripBullet(line);
    if (!clean || clean.length < 3) continue;
    const dateMatch = /\b(19|20)\d{2}\b/.exec(clean);
    const url = /(?:https?:\/\/|www\.)[^\s)]+/i.exec(clean)?.[0] ?? '';
    const split = clean.split(/\s*[|–—]\s*|\s+by\s+/i);
    let name = (split[0] ?? clean)
      .replace(/\((?:19|20)\d{2}\)?/g, '')
      .replace(/\b(19|20)\d{2}\b/g, '')
      .replace(/[,;]\s*$/, '')
      .trim();
    const issuer = split.length > 1 ? split[1].replace(/\((?:19|20)\d{2}\)?/g, '').trim() : '';
    if (!name) continue;
    entries.push({
      id: makeId(),
      name,
      issuer,
      issueDate: dateMatch ? `${dateMatch[0]}-01` : '',
      expiryDate: '',
      credentialId: '',
      url,
    });
  }
  return entries.slice(0, 12);
}

function splitTags(lines: string[]): string[] {
  const result: string[] = [];
  const seen = new Set<string>();
  for (const line of lines) {
    const clean = stripBullet(line);
    if (!clean) continue;
    const withoutLabel = clean.includes(':') ? clean.slice(clean.indexOf(':') + 1) : clean;
    for (const raw of withoutLabel.split(/\s*[,;|•]\s*/)) {
      const value = raw.replace(/^[\s/]+|[\s/.]+$/g, '').trim();
      const key = value.toLowerCase();
      if (!value || value.length < 2 || value.length > 60) continue;
      if (value.split(/\s+/).length > 6) continue;
      if (seen.has(key)) continue;
      seen.add(key);
      result.push(value);
    }
  }
  return result;
}

function uniqueStrings(values: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const value of values) {
    const clean = value.trim();
    const key = clean.toLowerCase();
    if (!clean || seen.has(key)) continue;
    seen.add(key);
    result.push(clean);
  }
  return result;
}

function buildKeywords(
  headline: string,
  experience: Experience[],
  projects: Project[],
  skills: string[],
  explicit: string[],
): string[] {
  const headlineParts = headline.split(/\s*[|·/]\s*|\s+-\s+/);
  const titles = experience.map((role) => role.title).filter(Boolean);
  const projectRoles = projects
    .flatMap((project) => project.roles.split(','))
    .map((role) => role.trim())
    .filter(Boolean);
  return uniqueStrings([...explicit, ...headlineParts, ...titles, ...projectRoles, ...skills]).slice(0, 40);
}

export function parseResumeText(text: string): ResumeParseResult {
  const lines = normalizeLines(text);
  const { header, sections } = splitSections(lines);
  const summaryLines = sections.summary ?? [];
  const experienceLines = cleanSection(sections.experience);
  const educationLines = cleanSection(sections.education);
  const projectLines = cleanSection(sections.projects);
  const skillLines = cleanSection(sections.skills);
  const keywordLines = cleanSection(sections.keywords);
  const languageLines = cleanSection(sections.languages);
  const certificationLines = cleanSection(sections.certifications);

  const headerText = header.join('\n');
  const fullText = lines.join('\n');
  const email = findEmail(fullText);
  const phone = findPhone(headerText || fullText);
  const name = nameFromHeader(header);
  const nameParts = name.split(/\s+/).filter(Boolean);
  const links = findLinks(fullText);
  const address = findAddress(header);
  const headline = findHeadline(header, name);
  const experience = parseExperience(experienceLines);
  const education = parseEducation(educationLines);
  const projects = parseProjects(projectLines);
  const certifications = parseCertifications(certificationLines);
  const skills = splitTags(skillLines).slice(0, 40);
  const explicitKeywords = splitTags(keywordLines).slice(0, 40);
  const keywords = buildKeywords(headline, experience, projects, skills, explicitKeywords);
  const languages = normalizeProfile({
    languages: splitTags(languageLines).slice(0, 15),
  }).languages;
  const summary = joinParagraphs(summaryLines).slice(0, 3000);

  const profile = emptyProfile();
  profile.basics.firstName = nameParts[0] ?? '';
  profile.basics.middleName = nameParts.slice(1, -1).join(' ');
  profile.basics.lastName = nameParts.length > 1 ? nameParts[nameParts.length - 1] : '';
  profile.basics.email = email;
  profile.basics.phone = phone;
  profile.basics.headline = headline;
  profile.basics.summary = summary;
  profile.basics.address = address;
  profile.links = links;
  profile.experience = experience;
  profile.education = education;
  profile.projects = projects;
  profile.skills = skills;
  profile.keywords = keywords;
  profile.languages = languages;
  profile.certifications = certifications;

  const currentRole = experience.find((role) => role.current) ?? experience[0];
  if (currentRole) {
    profile.work.currentCompany = currentRole.company;
    profile.work.currentTitle = currentRole.title;
  }

  const warnings: string[] = [];
  if (!name) warnings.push('We could not identify a name. Add it manually.');
  if (!email) warnings.push('No email address was found.');
  if (!phone) warnings.push('No phone number was found.');
  if (experience.length === 0) warnings.push('No work-experience entries were detected.');
  if (skills.length === 0) warnings.push('No skills section was detected.');
  if (lineCount(text) < 8) warnings.push('Very little text was extracted. Scanned PDFs may need a text-based resume.');

  return {
    profile,
    warnings,
    textLength: text.length,
  };
}

function lineCount(text: string): number {
  return text.split(/\n+/).filter(Boolean).length;
}

function mergeRecords<T>(
  base: T[],
  incoming: T[],
  replace: boolean,
  key: (item: T) => string,
): T[] {
  if (incoming.length === 0) return base;
  if (replace) return incoming;
  const existing = new Set(base.map(key));
  return [...base, ...incoming.filter((item) => !existing.has(key(item)))];
}

function chooseScalar(base: string, incoming: string, replace: boolean): string {
  if (!incoming) return base;
  return replace || !base ? incoming : base;
}

function mergeTags(base: string[], incoming: string[], replace: boolean): string[] {
  if (incoming.length === 0) return base;
  if (replace) return uniqueStrings(incoming);
  return uniqueStrings([...base, ...incoming]);
}

function mergeLanguages(
  base: LanguageSkill[],
  incoming: LanguageSkill[],
  replace: boolean,
): LanguageSkill[] {
  if (incoming.length === 0) return base;
  if (replace) return incoming;
  const existing = new Set(base.map((entry) => entry.language.trim().toLowerCase()));
  return [
    ...base,
    ...incoming.filter((entry) => {
      const key = entry.language.trim().toLowerCase();
      if (!key || existing.has(key)) return false;
      existing.add(key);
      return true;
    }),
  ];
}

export function mergeResumeProfile(base: Profile, parsed: Profile, replace: boolean): Profile {
  return {
    ...base,
    basics: {
      ...base.basics,
      firstName: chooseScalar(base.basics.firstName, parsed.basics.firstName, replace),
      middleName: chooseScalar(base.basics.middleName, parsed.basics.middleName, replace),
      lastName: chooseScalar(base.basics.lastName, parsed.basics.lastName, replace),
      email: chooseScalar(base.basics.email, parsed.basics.email, replace),
      phone: chooseScalar(base.basics.phone, parsed.basics.phone, replace),
      headline: chooseScalar(base.basics.headline, parsed.basics.headline, replace),
      summary: chooseScalar(base.basics.summary, parsed.basics.summary, replace),
      address: {
        ...base.basics.address,
        line1: chooseScalar(base.basics.address.line1, parsed.basics.address.line1, replace),
        line2: chooseScalar(base.basics.address.line2, parsed.basics.address.line2, replace),
        city: chooseScalar(base.basics.address.city, parsed.basics.address.city, replace),
        state: chooseScalar(base.basics.address.state, parsed.basics.address.state, replace),
        postalCode: chooseScalar(
          base.basics.address.postalCode,
          parsed.basics.address.postalCode,
          replace,
        ),
        country: chooseScalar(base.basics.address.country, parsed.basics.address.country, replace),
      },
    },
    links: {
      linkedin: chooseScalar(base.links.linkedin, parsed.links.linkedin, replace),
      github: chooseScalar(base.links.github, parsed.links.github, replace),
      portfolio: chooseScalar(base.links.portfolio, parsed.links.portfolio, replace),
      website: chooseScalar(base.links.website, parsed.links.website, replace),
      twitter: chooseScalar(base.links.twitter, parsed.links.twitter, replace),
      other: chooseScalar(base.links.other, parsed.links.other, replace),
    },
    work: {
      ...base.work,
      currentCompany: chooseScalar(
        base.work.currentCompany,
        parsed.work.currentCompany,
        replace,
      ),
      currentTitle: chooseScalar(base.work.currentTitle, parsed.work.currentTitle, replace),
    },
    experience: mergeRecords(
      base.experience,
      parsed.experience,
      replace,
      (role) => `${role.company}|${role.title}|${role.startDate}`.toLowerCase(),
    ),
    education: mergeRecords(
      base.education,
      parsed.education,
      replace,
      (entry) => `${entry.school}|${entry.degree}`.toLowerCase(),
    ),
    projects: mergeRecords(
      base.projects,
      parsed.projects,
      replace,
      (project) => `${project.title}|${project.client}`.toLowerCase(),
    ),
    certifications: mergeRecords(
      base.certifications,
      parsed.certifications,
      replace,
      (entry) => `${entry.name}|${entry.issuer}`.toLowerCase(),
    ),
    skills: mergeTags(base.skills, parsed.skills, replace),
    keywords: mergeTags(base.keywords, parsed.keywords, replace),
    languages: mergeLanguages(base.languages, parsed.languages, replace),
  };
}

export function resumePreviewLines(profile: Profile): string[] {
  const lines: string[] = [];
  if (profile.basics.headline) lines.push(profile.basics.headline);
  if (profile.basics.email) lines.push(profile.basics.email);
  if (profile.basics.phone) lines.push(profile.basics.phone);
  if (profile.experience.length) {
    lines.push(
      `${profile.experience.length} role${profile.experience.length === 1 ? '' : 's'}: ${profile.experience
        .slice(0, 3)
        .map((role) => role.title || role.company)
        .join(' · ')}`,
    );
  }
  if (profile.education.length) {
    lines.push(
      `${profile.education.length} education entr${profile.education.length === 1 ? 'y' : 'ies'}: ${profile.education
        .slice(0, 2)
        .map((entry) => entry.degree || entry.school)
        .join(' · ')}`,
    );
  }
  if (profile.projects.length) {
    lines.push(`${profile.projects.length} project${profile.projects.length === 1 ? '' : 's'}`);
  }
  if (profile.skills.length) lines.push(`${profile.skills.length} skills`);
  if (profile.keywords.length) lines.push(`${profile.keywords.length} keywords`);
  if (profile.languages.length) lines.push(`${profile.languages.length} languages`);
  if (profile.certifications.length) {
    lines.push(
      `${profile.certifications.length} certification${profile.certifications.length === 1 ? '' : 's'}`,
    );
  }
  return lines;
}
