import type { AiFieldFill, AiFieldTarget } from '../shared/ai/types';
import {
  teamIsReady,
  teamRosterLine,
} from '../shared/profile';
import type { Education, Experience, FillOptions, FillOutcome, Profile, RecordKind } from '../shared/types';
import {
  activeProfessionalProfile,
  formatLanguages,
  usableCertifications,
  usableEducation,
  usableExperience,
  usableLanguages,
  usableProjects,
  usableServices,
} from '../shared/profile';
import type { ControlKind, FieldRule, RuleCategory } from './rules';
import { detectBooleanChoice, parseAutocomplete, FIELD_RULES } from './rules';

type ControlElement = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

interface FieldDescriptor {
  main: ControlElement;
  elements: ControlElement[];
  kind: ControlKind;
  primary: string;
  attrs: string;
  context: string;
  autocomplete: string;
  optionTexts: string[];
}

interface Match {
  rule: FieldRule;
  score: number;
  kind: RecordKind;
  index: number;
}

interface Change {
  element: ControlElement;
  value: string;
  checked: boolean;
}

const RECORD_KEYS = new Set([
  'company',
  'jobTitle',
  'employmentType',
  'currentRole',
  'workLocation',
  'recordDescription',
  'location',
  'projectTitle',
  'projectRoles',
  'projectClient',
  'projectYear',
  'projectUrl',
  'projectDescription',
  'projectIndustry',
  'projectProblem',
  'projectDeliverables',
  'projectOutcome',
  'projectTools',
  'projectTestimonial',
  'projectSharePermission',
  'school',
  'educationLevel',
  'degree',
  'fieldOfStudy',
  'gpa',
  'educationLocation',
  'educationDescription',
  'startDate',
  'endDate',
  'certificationName',
  'certificationIssuer',
  'certificationIssueDate',
  'certificationExpiryDate',
  'certificationId',
  'certificationUrl',
]);

const DATE_KEYS = new Set([
  'startDate',
  'endDate',
  'dateOfBirth',
  'availableDate',
  'visaExpiry',
  'certificationIssueDate',
  'certificationExpiryDate',
]);

const FIELD_LIMIT = 2500;
const MONTHS = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
];

const SENSITIVE_PATTERN =
  /(password|passcode|social security|\bssn\b|national id|passport|driver'?s? licen[cs]e|tax id|credit card|card number|cvv|cvc|security code|routing number|bank account|iban|one time code|one-time code|\botp\b|captcha|recaptcha|g-recaptcha|gender|race|ethnic|veteran|disability|sexual orientation|religion|marital status)/i;

let lastChanges: Change[] = [];
let lastToast: HTMLElement | null = null;
let currentPageLooksLikeProject = false;
let aiTargetMap = new Map<string, FieldDescriptor>();

function normalize(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[’']/g, '')
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .toLowerCase()
    .replace(/\b(first|last|middle|full|preferred|company|school|job|start|end|birth|phone|email|display)name\b/g, '$1 name')
    .replace(/\b(school|degree)name\b/g, '$1 name')
    .replace(/\b(phone|mobile|contact|zip|postal)number\b/g, '$1 number')
    .replace(/\b(zip|postal|country|area|dial)code\b/g, '$1 code')
    .replace(/\b(start|end|birth|issue|expiry|expiration|graduation)(date|month|year)\b/g, '$1 $2')
    .replace(/\b(job|professional|page)title\b/g, '$1 title')
    .replace(/\b(current)(company|title|role)\b/g, '$1 $2')
    .replace(/\b(address)line([12])\b/g, '$1 line $2')
    .replace(/\b(email|street|home|mailing)address\b/g, '$1 address')
    .replace(/\bdateofbirth\b/g, 'date of birth')
    .replace(/\bfieldofstudy\b/g, 'field of study')
    .replace(/\b(linkedin|github|portfolio|twitter)url\b/g, '$1 url')
    .trim()
    .replace(/\s+/g, ' ');
}

function textOf(node: Element | null | undefined): string {
  if (!node) return '';
  return (node.textContent ?? '').replace(/\s+/g, ' ').trim();
}

function getFormId(form: HTMLFormElement | null, ids: Map<HTMLFormElement, number>): string {
  if (!form) return 'none';
  let id = ids.get(form);
  if (!id) {
    id = ids.size + 1;
    ids.set(form, id);
  }
  return String(id);
}

function collectControls(root: Document | ShadowRoot): ControlElement[] {
  const controls = Array.from(
    root.querySelectorAll<ControlElement>('input, textarea, select'),
  );
  const elements = Array.from(root.querySelectorAll<HTMLElement>('*'));
  for (const element of elements) {
    if (element.shadowRoot) {
      controls.push(...collectControls(element.shadowRoot));
    }
  }
  return controls.slice(0, FIELD_LIMIT);
}

function isVisible(element: ControlElement): boolean {
  if ((element as HTMLElement).hidden) return false;
  if (element.closest('[hidden], [aria-hidden="true"]')) return false;
  const style = window.getComputedStyle(element);
  if (style.display === 'none' || style.visibility === 'hidden') return false;

  const withVisibility = element as ControlElement & {
    checkVisibility?: (options?: { checkOpacity?: boolean; checkVisibilityCSS?: boolean }) => boolean;
  };
  if (typeof withVisibility.checkVisibility === 'function') {
    try {
      if (
        !withVisibility.checkVisibility({
          checkOpacity: false,
          checkVisibilityCSS: true,
        })
      ) {
        return false;
      }
    } catch {
      // Older engines can reject the options object; CSS checks above still apply.
    }
  }
  return true;
}

function shouldSkipElement(element: ControlElement): boolean {
  if (element.disabled) return true;
  if (
    (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) &&
    element.readOnly
  ) {
    return true;
  }
  if (!isVisible(element)) return true;

  if (element instanceof HTMLInputElement) {
    const skippedTypes = new Set([
      'hidden',
      'password',
      'file',
      'submit',
      'button',
      'reset',
      'image',
      'search',
      'color',
      'range',
    ]);
    if (skippedTypes.has(element.type)) return true;
  }

  const autocomplete = (element.getAttribute('autocomplete') ?? '').toLowerCase();
  if (/^(cc-|current-password|new-password|one-time-code)/.test(autocomplete)) return true;

  const identity = normalize(
    [
      element.getAttribute('name'),
      element.id,
      element.getAttribute('data-testid'),
      element.getAttribute('data-field'),
      element.getAttribute('aria-label'),
    ]
      .filter(Boolean)
      .join(' '),
  );
  return SENSITIVE_PATTERN.test(identity);
}

function getTextFromIds(element: Element): string {
  const ids = (element.getAttribute('aria-labelledby') ?? '').split(/\s+/).filter(Boolean);
  return ids
    .map((id) => textOf(document.getElementById(id)))
    .filter(Boolean)
    .join(' ');
}

function previousText(element: Element, levels = 2): string {
  let node: Element | null = element;
  for (let index = 0; index < levels; index += 1) {
    const previous = node.previousElementSibling;
    if (previous) {
      if (previous.matches('input, select, textarea, button')) return '';
      const label = normalize(previous.textContent ?? '');
      if (label && label.length <= 90 && !previous.querySelector('input, select, textarea')) {
        return textOf(previous);
      }
    }
    node = node.parentElement;
    if (!node) break;
  }
  return '';
}

/** Visible copy sitting above/beside a control when no <label for> is wired. */
function nearbyFieldCaption(element: Element): string {
  const fromPrevious = previousText(element, 3);
  if (fromPrevious) return fromPrevious;

  const parent = element.parentElement;
  if (!parent) return '';
  for (const child of Array.from(parent.children)) {
    if (child === element || child.contains(element)) break;
    if (child.matches('input, select, textarea, button')) continue;
    if (child.querySelector('input, select, textarea, button')) continue;
    const candidate = textOf(child);
    if (candidate && candidate.length <= 90) return candidate;
  }
  return '';
}

function looksLikeExamplePlaceholder(value: string): boolean {
  const text = value.trim();
  if (!text) return true;
  if (/^e\.?g\.?\b|^ex\.?\b|^example\b|^sample\b|^you@|^name@|^john@|^jane@/i.test(text)) {
    return true;
  }
  if (/^https?:\/\/(www\.)?example\./i.test(text)) return true;
  return false;
}

function getLabelText(element: ControlElement): string {
  const structural: string[] = [];
  const soft: string[] = [];
  const add = (bucket: string[], value: string) => {
    const clean = value.replace(/\s+/g, ' ').trim();
    if (
      clean &&
      clean.length <= 220 &&
      !bucket.some((item) => item.toLowerCase() === clean.toLowerCase())
    ) {
      bucket.push(clean);
    }
  };

  add(structural, element.getAttribute('aria-label') ?? '');
  add(structural, getTextFromIds(element));

  if (
    element instanceof HTMLInputElement ||
    element instanceof HTMLSelectElement ||
    element instanceof HTMLTextAreaElement
  ) {
    for (const label of Array.from(element.labels ?? [])) add(structural, textOf(label));
  }

  const wrappingLabel = element.closest('label');
  if (wrappingLabel) add(structural, textOf(wrappingLabel));

  add(structural, nearbyFieldCaption(element));

  const placeholder = element.getAttribute('placeholder') ?? '';
  const title = element.getAttribute('title') ?? '';
  if (placeholder && !looksLikeExamplePlaceholder(placeholder)) add(soft, placeholder);
  if (title && !looksLikeExamplePlaceholder(title)) add(soft, title);

  // Prefer real captions over placeholders like "you@example.com" / "e.g. Acme Corp".
  const pieces = structural.length > 0 ? structural : soft;
  return pieces.join(' ');
}

function getGroupQuestion(first: HTMLInputElement, group: HTMLInputElement[]): string {
  const fieldset = first.closest('fieldset');
  const legend = textOf(fieldset?.querySelector(':scope > legend'));
  if (legend) return legend;

  const roleGroup = first.closest('[role="radiogroup"], [role="group"]');
  if (roleGroup) {
    const labelledBy = getTextFromIds(roleGroup);
    if (labelledBy) return labelledBy;
    const aria = roleGroup.getAttribute('aria-label');
    if (aria) return aria;
  }

  let node: HTMLElement | null = first.parentElement;
  for (let depth = 0; depth < 5 && node; depth += 1) {
    const previous = node.previousElementSibling;
    if (previous && !previous.querySelector('input, select, textarea')) {
      const candidate = textOf(previous);
      if (candidate && candidate.length <= 180) return candidate;
    }

    const directText = Array.from(node.children)
      .filter((child) => !child.querySelector('input, select, textarea'))
      .map((child) => textOf(child))
      .filter(Boolean)
      .join(' ');
    if (directText && directText.length <= 180) return directText;

    if (group.every((radio) => node?.contains(radio))) {
      const heading = node.querySelector(':scope > h1, :scope > h2, :scope > h3, :scope > h4');
      if (heading) return textOf(heading);
    }
    node = node.parentElement;
  }

  return getLabelText(first);
}

function getOptionText(element: ControlElement): string {
  const bits = [getLabelText(element), element.getAttribute('value') ?? ''];
  return bits.filter(Boolean).join(' ');
}

function getContext(element: Element): string {
  const pieces: string[] = [];
  let node: Element | null = element.parentElement;

  for (let depth = 0; depth < 6 && node; depth += 1) {
    if (node.matches('fieldset')) {
      const legend = textOf(node.querySelector(':scope > legend'));
      if (legend) pieces.push(legend);
    }

    const aria = node.getAttribute('aria-label');
    if (aria) pieces.push(aria);

    const heading = node.querySelector(
      ':scope > h1, :scope > h2, :scope > h3, :scope > h4, :scope > h5, :scope > h6, :scope > legend',
    );
    if (heading) {
      const value = textOf(heading);
      if (value.length <= 120) pieces.push(value);
    }

    const sectionHint = `${node.className ?? ''} ${node.id ?? ''}`.replace(/\s+/g, ' ');
    if (/education|academic|experience|employment|work history|certification|contact|personal|eligibility|project|portfolio/i.test(sectionHint)) {
      pieces.push(sectionHint.slice(0, 120));
    }
    node = node.parentElement;
  }

  if (currentPageLooksLikeProject) pieces.push('project');

  return normalize(pieces.join(' | ')).slice(0, 400);
}

function getAttrs(element: ControlElement): string {
  return normalize(
    [
      element.getAttribute('name'),
      element.id,
      element.getAttribute('autocomplete'),
      element.getAttribute('data-testid'),
      element.getAttribute('data-field'),
      element.getAttribute('data-name'),
      element.getAttribute('data-automation-id'),
    ]
      .filter(Boolean)
      .join(' '),
  );
}

function makeDescriptor(
  element: ControlElement,
  elements: ControlElement[] = [element],
  optionTexts: string[] = [],
): FieldDescriptor {
  let kind: ControlKind = 'text';
  if (element instanceof HTMLSelectElement) kind = 'select';
  else if (element instanceof HTMLTextAreaElement) kind = 'textarea';
  else if (element instanceof HTMLInputElement) {
    if (element.type === 'radio') kind = 'radio';
    else if (element.type === 'checkbox') kind = 'checkbox';
    else if (element.type === 'date' || element.type === 'month') kind = 'date';
  }

  return {
    main: element,
    elements,
    kind,
    primary: normalize(getLabelText(element)),
    attrs: getAttrs(element),
    context: getContext(element),
    autocomplete: (element.getAttribute('autocomplete') ?? '').toLowerCase(),
    optionTexts,
  };
}

function descriptorsFromDocument(): FieldDescriptor[] {
  const controls = collectControls(document);
  const descriptors: FieldDescriptor[] = [];
  const radioGroups = new Map<string, HTMLInputElement[]>();
  const seenRadios = new Set<string>();
  const formIds = new Map<HTMLFormElement, number>();
  const radioKeys = new WeakMap<HTMLInputElement, string>();

  for (const control of controls) {
    if (control instanceof HTMLInputElement && control.type === 'radio') {
      if (shouldSkipElement(control)) continue;
      const name = control.name || control.id || 'unnamed';
      const key = `${name}::${getFormId(control.form, formIds)}`;
      radioKeys.set(control, key);
      const existing = radioGroups.get(key);
      if (existing) existing.push(control);
      else radioGroups.set(key, [control]);
    }
  }

  for (const control of controls) {
    if (shouldSkipElement(control)) continue;

    if (control instanceof HTMLInputElement && control.type === 'radio') {
      const key = radioKeys.get(control);
      if (!key || seenRadios.has(key)) continue;
      seenRadios.add(key);
      const group = radioGroups.get(key) ?? [control];
      const first = group[0];
      const question = getGroupQuestion(first, group);
      const optionTexts = group.map((radio) => getOptionText(radio));
      const descriptor = makeDescriptor(first, group, optionTexts);
      descriptors.push({
        ...descriptor,
        primary: normalize(`${question} ${optionTexts.join(' ')}`),
        attrs: normalize(`${descriptor.attrs} ${group.map((radio) => radio.name).join(' ')}`),
      });
      continue;
    }

    if (control instanceof HTMLInputElement && control.type === 'checkbox') {
      descriptors.push(makeDescriptor(control));
      continue;
    }

    descriptors.push(makeDescriptor(control));
  }

  return descriptors;
}

function pageLooksLikeProjectForm(): boolean {
  const pageTitle = normalize(document.title);
  const pageHeading = normalize(textOf(document.querySelector('h1')));
  const pageText = `${pageTitle} ${pageHeading}`;
  if (
    /\b(add|new|create|edit|your|portfolio|case study)\b.*\bproject\b|\bproject\b.*\b(title|details|media|roles?|description)\b|\bcase study\b|\bportfolio piece\b/.test(
      pageText,
    ) ||
    pageTitle === 'project' ||
    pageTitle === 'projects' ||
    pageHeading === 'project' ||
    pageHeading === 'projects'
  ) {
    return true;
  }

  const bodyText = normalize(document.body?.textContent ?? '').slice(0, 20000);
  return /\bproject (title|media|roles?|description|details)\b|\b(add|new|create|edit) (a |this |your )?project\b|\bcase study\b|\bportfolio piece\b/.test(
    bodyText,
  );
}

function detectRecordKind(source: string): RecordKind {
  const text = normalize(source);
  const candidates: Array<{ kind: RecordKind; index: number }> = [];
  const patterns: Array<{ kind: RecordKind; pattern: RegExp }> = [
    { kind: 'certification', pattern: /\b(certif\w*|licen[cs]e|credential)\b/ },
    { kind: 'project', pattern: /\b(project|case study|portfolio piece)\b/ },
    { kind: 'education', pattern: /\b(education|academic|school|university|college|degree|qualification)\b/ },
    { kind: 'experience', pattern: /\b(experience|employment|work history|career|job|position|professional)\b/ },
  ];

  for (const { kind, pattern } of patterns) {
    const match = pattern.exec(text);
    if (match) candidates.push({ kind, index: match.index });
  }

  candidates.sort((left, right) => left.index - right.index);
  return candidates[0]?.kind ?? 'unknown';
}

function expectedRuleKind(rule: FieldRule, descriptor: FieldDescriptor): RecordKind {
  if (rule.defaultKind) return rule.defaultKind;
  const detected = detectRecordKind(`${descriptor.context} ${descriptor.attrs}`);
  if (detected !== 'unknown') return detected;
  if (RECORD_KEYS.has(rule.key)) return 'experience';
  return 'unknown';
}

function matchesKind(rule: FieldRule, descriptor: FieldDescriptor): boolean {
  return !rule.kinds || rule.kinds.includes(descriptor.kind);
}

function buildAnswerRules(profile: Profile): FieldRule[] {
  return profile.answers
    .filter((answer) => answer.keywords.trim() && answer.answer.trim())
    .map((answer) => {
      const phrases = answer.keywords
        .split(/[,;\n]/)
        .map((phrase) => normalize(phrase))
        .filter((phrase) => phrase.length > 1)
        .map((phrase) => phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
      if (phrases.length === 0) return null;
      const pattern = new RegExp(`(?:${phrases.join('|')})`, 'i');
      return {
        key: `answer:${answer.id}`,
        label: answer.keywords,
        category: 'Answers' as RuleCategory,
        patterns: [pattern],
        priority: 5,
      } satisfies FieldRule;
    })
    .filter((rule): rule is FieldRule => rule !== null);
}

function scoreRule(descriptor: FieldDescriptor, rule: FieldRule): number {
  if (!matchesKind(rule, descriptor)) return 0;

  if (
    rule.contextPattern &&
    !rule.contextPattern.test(`${descriptor.context} ${descriptor.attrs} ${descriptor.primary}`)
  ) {
    return 0;
  }

  const combined = `${descriptor.primary} ${descriptor.attrs}`;
  if (rule.negative?.some((pattern) => pattern.test(combined))) return 0;

  let score = 0;
  const autocompleteKey = parseAutocomplete(descriptor.autocomplete);
  if (autocompleteKey === rule.key) score = 1100;

  const isAnswer = rule.key.startsWith('answer:');
  const primarySource = isAnswer ? `${descriptor.primary} ${descriptor.context}` : descriptor.primary;

  rule.patterns.forEach((pattern, index) => {
    if (pattern.test(primarySource)) {
      score = Math.max(score, 620 + rule.priority * 10 - index * 2);
    } else if (pattern.test(descriptor.attrs)) {
      score = Math.max(score, 330 + rule.priority * 5 - index);
    }
  });

  return score;
}

function findMatch(
  descriptor: FieldDescriptor,
  rules: FieldRule[],
  counts: Map<string, number>,
): Match | null {
  let best: { rule: FieldRule; score: number; kind: RecordKind } | null = null;

  for (const rule of rules) {
    const score = scoreRule(descriptor, rule);
    if (score <= 0) continue;
    if (!best || score > best.score) {
      best = { rule, score, kind: expectedRuleKind(rule, descriptor) };
    }
  }

  if (!best) return null;

  let index = 0;
  if (RECORD_KEYS.has(best.rule.key) && best.kind !== 'unknown') {
    const key = `${best.kind}:${best.rule.key}`;
    index = counts.get(key) ?? 0;
    counts.set(key, index + 1);
  }

  return { ...best, index };
}

function stringValue(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function atExperience(profile: Profile, index: number): Experience | undefined {
  return usableExperience(profile)[index];
}

function atEducation(profile: Profile, index: number): Education | undefined {
  return usableEducation(profile)[index];
}

function atProject(profile: Profile, index: number) {
  return usableProjects(profile)[index];
}

function countryAliases(country: string): string[] {
  const normalized = normalize(country);
  if (normalized === 'united states' || normalized === 'usa' || normalized === 'us') {
    return ['united states', 'united states of america', 'usa', 'u.s.a', 'us', 'u.s.'];
  }
  if (normalized === 'united kingdom' || normalized === 'uk') {
    return ['united kingdom', 'uk', 'great britain', 'britain'];
  }
  if (normalized === 'united arab emirates' || normalized === 'uae') {
    return ['united arab emirates', 'uae'];
  }
  return [normalized];
}

function findCountryAuthorization(profile: Profile, text: string) {
  const haystack = normalize(text);
  return profile.work.workAuthorizations.find((entry) => {
    if (!entry.country.trim() || !entry.status) return false;
    return countryAliases(entry.country).some((alias) => alias && haystack.includes(alias));
  });
}

function findVisaDetails(profile: Profile, text: string) {
  const countryMatch = findCountryAuthorization(profile, text);
  if (countryMatch) return countryMatch;
  const withVisa = profile.work.workAuthorizations.filter(
    (entry) => entry.visaType.trim() || entry.visaStatus.trim() || entry.expiry.trim(),
  );
  return withVisa.length === 1 ? withVisa[0] : undefined;
}

function findCountrySalary(profile: Profile, text: string) {
  const haystack = normalize(text);
  const countryMatch = profile.work.salaryExpectations.find((entry) => {
    if (!entry.country.trim() || !entry.amount.trim()) return false;
    return countryAliases(entry.country).some((alias) => alias && haystack.includes(alias));
  });
  if (countryMatch) return countryMatch;
  const usable = profile.work.salaryExpectations.filter((entry) => entry.amount.trim());
  return usable.length === 1 ? usable[0] : undefined;
}

function fieldContext(descriptor: FieldDescriptor): string {
  return `${descriptor.primary} ${descriptor.context} ${descriptor.attrs}`;
}

function answerVariant(answer: Profile['answers'][number], descriptor: FieldDescriptor): string | null {
  const short = answer.shortAnswer.trim() || answer.answer.trim() || answer.detailedAnswer.trim();
  const standard = answer.answer.trim() || answer.shortAnswer.trim() || answer.detailedAnswer.trim();
  const detailed =
    answer.detailedAnswer.trim() || answer.answer.trim() || answer.shortAnswer.trim();
  if (!standard) return null;
  const max =
    descriptor.main instanceof HTMLInputElement || descriptor.main instanceof HTMLTextAreaElement
      ? descriptor.main.maxLength
      : -1;
  const options =
    descriptor.main instanceof HTMLTextAreaElement
      ? [detailed, standard, short]
      : [short, standard, detailed];
  if (max > 0) {
    const fitting = options.find((option) => option.length <= max);
    if (fitting) return fitting;
  }
  return options[0] ?? null;
}

function yesNoValue(value: string): string | null {
  if (value === 'yes' || value === 'no') return value;
  return null;
}

function dateValue(value: string): string {
  const match = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(value.trim());
  if (!match) return value.trim();
  return `${match[1]}-${match[2]}`;
}

function resolveValue(
  profile: Profile,
  rule: FieldRule,
  kind: RecordKind,
  index: number,
  descriptor: FieldDescriptor,
): string | boolean | null {
  const exp = atExperience(profile, index);
  const edu = atEducation(profile, index);
  const cert = usableCertifications(profile)[index];
  const project = atProject(profile, index);
  const service = usableServices(profile)[0];
  const variant = activeProfessionalProfile(profile);
  const basics = profile.basics;
  const address = basics.address;
  const hometown = basics.hometown;

  if (rule.key.startsWith('answer:')) {
    const id = rule.key.slice('answer:'.length);
    const answer = profile.answers.find((item) => item.id === id);
    return answer ? answerVariant(answer, descriptor) : null;
  }

  switch (rule.key) {
    case 'firstName':
      return stringValue(basics.firstName) || null;
    case 'middleName':
      return stringValue(basics.middleName) || null;
    case 'lastName':
      return stringValue(basics.lastName) || null;
    case 'fullName': {
      const full = [basics.firstName, basics.middleName, basics.lastName]
        .map((part) => part.trim())
        .filter(Boolean)
        .join(' ');
      return full || null;
    }
    case 'preferredName':
      return stringValue(basics.preferredName) || null;
    case 'pronouns':
      return stringValue(basics.pronouns) || null;
    case 'email':
      return stringValue(basics.email) || null;
    case 'phone':
      return stringValue(basics.phone) || null;
    case 'phoneCountry':
      return stringValue(basics.phoneCountry) || null;
    case 'address1':
      return stringValue(address.line1) || null;
    case 'address2':
      return stringValue(address.line2) || null;
    case 'city':
      return stringValue(address.city) || null;
    case 'state':
      return stringValue(address.state) || null;
    case 'postalCode':
      return stringValue(address.postalCode) || null;
    case 'country':
      return stringValue(address.country) || null;
    case 'hometownAddress1':
      return stringValue(hometown.line1) || null;
    case 'hometownAddress2':
      return stringValue(hometown.line2) || null;
    case 'hometownCity':
      return (
        stringValue(hometown.city) ||
        stringValue(hometown.state) ||
        stringValue(hometown.country) ||
        null
      );
    case 'hometownState':
      return stringValue(hometown.state) || null;
    case 'hometownPostalCode':
      return stringValue(hometown.postalCode) || null;
    case 'hometownCountry':
      return stringValue(hometown.country) || null;
    case 'dateOfBirth':
      return basics.dateOfBirth.trim() || null;
    case 'nationality':
      return stringValue(basics.nationality) || null;
    case 'headline':
      return stringValue(variant?.headline ?? '') || stringValue(basics.headline) || null;
    case 'summary':
      return stringValue(variant?.summary ?? '') || stringValue(basics.summary) || null;
    case 'shortPitch':
      return (
        stringValue(variant?.pitchShort ?? '') ||
        stringValue(variant?.summary ?? '') ||
        stringValue(basics.summary) ||
        null
      );
    case 'pitch':
      return (
        stringValue(variant?.pitchMedium ?? '') ||
        stringValue(variant?.summary ?? '') ||
        stringValue(basics.summary) ||
        null
      );
    case 'longPitch':
      return (
        stringValue(variant?.pitchLong ?? '') ||
        stringValue(variant?.summary ?? '') ||
        stringValue(basics.summary) ||
        null
      );
    case 'location':
      if (kind === 'education') return edu?.location.trim() || null;
      if (kind === 'experience') return exp?.location.trim() || null;
      if (kind === 'project') return null;
      return address.city.trim() || address.country.trim() || null;
    case 'linkedin':
      return stringValue(profile.links.linkedin) || null;
    case 'github':
      return stringValue(profile.links.github) || null;
    case 'portfolio':
      return stringValue(profile.links.portfolio) || null;
    case 'website':
      return stringValue(profile.links.website) || null;
    case 'twitter':
      return stringValue(profile.links.twitter) || null;
    case 'otherLink':
      return stringValue(profile.links.other) || null;
    case 'businessName':
      return (
        stringValue(profile.team?.name ?? '') ||
        stringValue(profile.team?.legalName ?? '') ||
        stringValue(profile.work.currentCompany) ||
        null
      );
    case 'teamSize':
      return (
        stringValue(profile.team?.teamSize ?? '') ||
        (profile.team?.members?.length ? String(profile.team.members.length) : null)
      );
    case 'teamAbout':
      return (
        stringValue(profile.team?.about ?? '') ||
        stringValue(profile.team?.proposalOpener ?? '') ||
        stringValue(variant?.summary ?? '') ||
        stringValue(basics.summary) ||
        null
      );
    case 'teamCapabilities':
      return stringValue(profile.team?.capabilities ?? '') || null;
    case 'teamRoster':
      return profile.team && teamIsReady(profile.team)
        ? teamRosterLine(profile.team) || null
        : null;
    case 'company':
      if (kind !== 'experience' && kind !== 'unknown') return null;
      if (index === 0 || kind === 'unknown') {
        return (
          profile.work.currentCompany.trim() ||
          stringValue(profile.team?.name ?? '') ||
          exp?.company.trim() ||
          null
        );
      }
      return exp?.company.trim() || null;
    case 'jobTitle':
      if (kind !== 'experience') return null;
      if (index === 0) return profile.work.currentTitle.trim() || exp?.title.trim() || null;
      return exp?.title.trim() || null;
    case 'currentRole':
      return exp ? exp.current : null;
    case 'employmentType':
      return exp?.employmentType.trim() || null;
    case 'workLocation':
      return exp?.location.trim() || null;
    case 'recordDescription':
      if (kind === 'education') return edu?.description.trim() || null;
      if (kind === 'project') return project?.description.trim() || null;
      return exp?.description.trim() || null;
    case 'school':
      return edu?.school.trim() || null;
    case 'educationLevel':
      return edu?.level.trim() || edu?.degree.trim() || null;
    case 'degree': {
      const degreeName = edu?.degree.trim() || '';
      if (degreeName) return degreeName;
      // Selects often ask for Bachelor's / Graduate; free-text degree fields should stay empty.
      if (descriptor.main instanceof HTMLSelectElement) {
        return edu?.level.trim() || null;
      }
      return null;
    }
    case 'fieldOfStudy':
      return edu?.fieldOfStudy.trim() || null;
    case 'gpa':
      return edu?.gpa.trim() || null;
    case 'educationLocation':
      return edu?.location.trim() || null;
    case 'educationDescription':
      return edu?.description.trim() || null;
    case 'startDate':
      if (kind === 'education') return dateValue(edu?.startDate ?? '') || null;
      if (kind === 'certification') return dateValue(cert?.issueDate ?? '') || null;
      if (kind === 'project') return null;
      return dateValue(exp?.startDate ?? '') || null;
    case 'endDate':
      if (kind === 'education') return dateValue(edu?.endDate ?? '') || null;
      if (kind === 'certification') return dateValue(cert?.expiryDate ?? '') || null;
      if (kind === 'project') return null;
      return exp?.current ? null : dateValue(exp?.endDate ?? '') || null;
    case 'projectTitle':
      return project?.title.trim() || null;
    case 'projectRoles':
      return project?.roles.trim() || null;
    case 'projectClient':
      return project?.client.trim() || null;
    case 'projectYear':
      return project?.year.trim() || null;
    case 'projectUrl':
      return project?.url.trim() || null;
    case 'projectDescription':
      return project?.description.trim() || null;
    case 'skills':
      return profile.skills.length ? profile.skills.join(', ') : null;
    case 'keywords':
      return profile.keywords.length ? profile.keywords.join(', ') : null;
    case 'skillKeywords': {
      const combined = [...profile.skills, ...profile.keywords];
      const unique = Array.from(new Map(combined.map((value) => [value.toLowerCase(), value])).values());
      return unique.length ? unique.join(', ') : null;
    }
    case 'languages': {
      const languages = usableLanguages(profile);
      return languages.length ? formatLanguages(languages) : null;
    }
    case 'certificationName':
      return cert?.name.trim() || null;
    case 'certificationIssuer':
      return cert?.issuer.trim() || null;
    case 'certificationIssueDate':
      return dateValue(cert?.issueDate ?? '') || null;
    case 'certificationExpiryDate':
      return dateValue(cert?.expiryDate ?? '') || null;
    case 'certificationId':
      return cert?.credentialId.trim() || null;
    case 'certificationUrl':
      return cert?.url.trim() || null;
    case 'authorizedToWork': {
      const countryAuth = findCountryAuthorization(profile, fieldContext(descriptor));
      if (countryAuth) {
        if (countryAuth.status === 'citizen' || countryAuth.status === 'authorized') return 'yes';
        if (countryAuth.status === 'requires_sponsorship' || countryAuth.status === 'not_authorized') {
          return 'no';
        }
      }
      return yesNoValue(profile.work.authorizedToWork);
    }
    case 'sponsorshipRequired': {
      const countryAuth = findCountryAuthorization(profile, fieldContext(descriptor));
      if (countryAuth) {
        if (countryAuth.status === 'requires_sponsorship' || countryAuth.status === 'not_authorized') {
          return 'yes';
        }
        if (countryAuth.status === 'citizen' || countryAuth.status === 'authorized') return 'no';
      }
      return yesNoValue(profile.work.sponsorshipRequired);
    }
    case 'sponsorshipRoleType': {
      const countryAuth = findVisaDetails(profile, fieldContext(descriptor));
      return stringValue(countryAuth?.roleType ?? '') || null;
    }
    case 'visaType': {
      const countryAuth = findVisaDetails(profile, fieldContext(descriptor));
      return stringValue(countryAuth?.visaType ?? '') || null;
    }
    case 'visaStatus': {
      const countryAuth = findVisaDetails(profile, fieldContext(descriptor));
      return stringValue(countryAuth?.visaStatus ?? '') || null;
    }
    case 'visaExpiry': {
      const countryAuth = findVisaDetails(profile, fieldContext(descriptor));
      return dateValue(countryAuth?.expiry ?? '') || null;
    }
    case 'willingToRelocate':
      return yesNoValue(profile.work.willingToRelocate);
    case 'remotePreference':
      return stringValue(profile.work.remotePreference) || null;
    case 'noticePeriod':
      return stringValue(profile.work.noticePeriod) || null;
    case 'availableDate':
      return dateValue(profile.work.availableDate) || null;
    case 'desiredSalary': {
      const countrySalary = findCountrySalary(profile, fieldContext(descriptor));
      return (
        stringValue(countrySalary?.amount ?? '') ||
        stringValue(profile.work.desiredSalary) ||
        null
      );
    }
    case 'totalYearsExperience':
      return stringValue(profile.work.totalYearsExperience) || null;
    case 'salaryCurrency': {
      const countrySalary = findCountrySalary(profile, fieldContext(descriptor));
      return (
        stringValue(countrySalary?.currency ?? '') ||
        stringValue(profile.work.salaryCurrency) ||
        null
      );
    }
    case 'salaryPeriod': {
      const countrySalary = findCountrySalary(profile, fieldContext(descriptor));
      return (
        stringValue(countrySalary?.period ?? '') ||
        stringValue(profile.work.salaryPeriod) ||
        null
      );
    }
    case 'salaryBasis': {
      const countrySalary = findCountrySalary(profile, fieldContext(descriptor));
      return (
        stringValue(countrySalary?.basis ?? '') ||
        stringValue(profile.work.salaryBasis) ||
        null
      );
    }
    case 'currentRate':
      return stringValue(profile.work.currentRate) || null;
    case 'willingToNegotiate':
      return yesNoValue(profile.work.willingToNegotiate);
    case 'currencyPreference':
      return stringValue(profile.work.currencyPreference) || null;
    case 'minimumProjectSize':
      return stringValue(profile.work.minimumProjectSize) || null;
    case 'hourlyRate':
      return stringValue(profile.work.hourlyRate) || null;
    case 'hourlyCurrency':
      return stringValue(profile.work.hourlyCurrency) || null;
    case 'paymentTerms':
      return stringValue(profile.work.paymentTerms) || null;
    case 'timeZone':
      return stringValue(profile.work.timeZone) || null;
    case 'hoursPerWeek':
      return stringValue(profile.work.hoursPerWeek) || null;
    case 'overlapHours':
      return stringValue(profile.work.overlapHours) || null;
    case 'responseTime':
      return stringValue(profile.work.responseTime) || null;
    case 'travelWillingness':
      return yesNoValue(profile.work.travelWillingness);
    case 'relocationTimeline':
      return stringValue(profile.work.relocationTimeline) || null;
    case 'equipmentNotes':
      return stringValue(profile.work.equipmentNotes) || null;
    case 'relocationCountries':
      return profile.work.relocationCountries.length
        ? profile.work.relocationCountries.join(', ')
        : null;
    case 'projectIndustry':
      return project?.industry.trim() || null;
    case 'projectProblem':
      return project?.problem.trim() || null;
    case 'projectDeliverables':
      return project?.deliverables.trim() || null;
    case 'projectOutcome':
      return project?.outcome.trim() || null;
    case 'projectTools':
      return project?.tools.trim() || null;
    case 'projectTestimonial':
      return project?.testimonial.trim() || null;
    case 'projectSharePermission':
      return project?.sharePermission.trim() || null;
    case 'serviceName':
      return service?.name.trim() || null;
    case 'serviceDescription':
      return service?.description.trim() || null;
    case 'serviceDeliverables':
      return service?.deliverables.trim() || null;
    case 'serviceTurnaround':
      return service?.turnaround.trim() || null;
    case 'serviceRevisions':
      return service?.revisions.trim() || null;
    case 'servicePrice':
      return service?.price.trim() || null;
    case 'serviceCurrency':
      return service?.currency.trim() || null;
    case 'serviceAddOns':
      return service?.addOns.trim() || null;
    case 'serviceIdealClient':
      return service?.idealClient.trim() || null;
    case 'serviceTools':
      return service?.tools.trim() || null;
    case 'servicePortfolioUrl':
      return service?.portfolioUrl.trim() || null;
    default:
      return null;
  }
}

function isDateKey(key: string): boolean {
  return DATE_KEYS.has(key);
}

function monthIndex(month: string): number {
  const normalized = normalize(month);
  return MONTHS.findIndex((name) => name === normalized || name.startsWith(normalized));
}

function formattedDate(value: string, mode: 'full' | 'month' | 'year'): string {
  const match = /^(\d{4})-(\d{2})/.exec(value);
  if (!match) return value;
  const year = match[1];
  const month = Number(match[2]);
  if (mode === 'year') return year;
  const monthName = MONTHS[month - 1] ?? '';
  if (mode === 'month') return monthName ? monthName[0].toUpperCase() + monthName.slice(1) : value;
  return monthName ? `${monthName[0].toUpperCase() + monthName.slice(1, 3)} ${year}` : year;
}

function dateMode(descriptor: FieldDescriptor): 'full' | 'month' | 'year' {
  const text = `${descriptor.primary} ${descriptor.attrs}`;
  if (/\bmonth\b/.test(text)) return 'month';
  if (/\byear\b/.test(text)) return 'year';

  const options = descriptor.main instanceof HTMLSelectElement
    ? Array.from(descriptor.main.options).filter((option) => option.value !== '')
    : [];
  if (options.length === 12 && options.every((option) => monthIndex(option.text) >= 0)) return 'month';
  if (options.length > 20 && options.every((option) => /^\d{4}$/.test(option.text.trim()))) return 'year';
  return 'full';
}

function formatForInput(descriptor: FieldDescriptor, raw: string): string {
  if (descriptor.main instanceof HTMLInputElement) {
    if (descriptor.main.type === 'date') return raw.length === 7 ? `${raw}-01` : raw;
    if (descriptor.main.type === 'month') return raw.slice(0, 7);
  }
  return formattedDate(raw, dateMode(descriptor));
}

function selectPlaceholder(option: HTMLOptionElement): boolean {
  const value = option.value.trim().toLowerCase();
  const text = normalize(option.text);
  return (
    option.disabled ||
    value === '' ||
    value === '0' ||
    value === 'none' ||
    value === 'select' ||
    /^(select|choose|please select|please choose|--)/.test(text)
  );
}

function isSelectEmpty(select: HTMLSelectElement): boolean {
  if (select.multiple) return select.selectedOptions.length === 0;
  const option = select.options[select.selectedIndex];
  if (!option) return true;
  return selectPlaceholder(option);
}

function optionCandidates(select: HTMLSelectElement): HTMLOptionElement[] {
  return Array.from(select.options).filter(
    (option) => !option.disabled && !selectPlaceholder(option),
  );
}

function optionScore(target: string, option: HTMLOptionElement): number {
  const normalizedTarget = normalize(target);
  const optionText = normalize(option.text);
  const optionValue = normalize(option.value);
  if (!optionText && !optionValue) return 0;
  if (normalizedTarget === optionText || normalizedTarget === optionValue) return 1000;
  if (optionText.startsWith(normalizedTarget) || normalizedTarget.startsWith(optionText)) return 820;
  if (optionValue.startsWith(normalizedTarget) || normalizedTarget.startsWith(optionValue)) return 780;

  const targetTokens = new Set(normalizedTarget.split(' ').filter(Boolean));
  const optionTokens = new Set(`${optionText} ${optionValue}`.split(' ').filter(Boolean));
  if (targetTokens.size === 0 || optionTokens.size === 0) return 0;

  let shared = 0;
  for (const token of targetTokens) if (optionTokens.has(token)) shared += 1;
  const coverage = shared / targetTokens.size;
  if (coverage === 1 && targetTokens.size > 0) return 700;
  if (coverage >= 0.6) return 520 + Math.round(coverage * 100);

  if (normalizedTarget === 'yes' || normalizedTarget === 'no') {
    const negative = /\b(no|not|never|unable|without|don t|do not|cannot)\b/.test(optionText);
    if ((normalizedTarget === 'no') === negative) return 560;
  }
  return 0;
}

function degreeFamily(value: string): string | null {
  const text = value.toLowerCase();
  if (/\b(phd|doctorate|doctoral)\b/.test(text)) return 'doctorate';
  if (
    /\b(master|mba|m\.?s\.?|m\.?a\.?|m\.?tech|post[\s-]?grad(?:uate)?s?)\b/.test(text)
  ) {
    return 'master';
  }
  if (
    /\b(bachelor|b\.?tech|b\.?e\.?|b\.?s\.?|b\.?a\.?|undergrad(?:uate)?|graduates?)\b/.test(
      text,
    )
  ) {
    return 'bachelor';
  }
  if (/\b(associate|diploma|vocational|foundation)\b/.test(text)) return 'associate';
  if (/\b(professional\s+certificate|certificate|certification)\b/.test(text)) {
    return 'certificate';
  }
  if (/\b(higher secondary|intermediate|12th|hsc|puc)\b/.test(text)) return 'higher_secondary';
  if (/\b(high school|secondary|10th|ssc)\b/.test(text)) return 'school';
  return null;
}

function parseYearsValue(value: string): number | null {
  const text = value.toLowerCase().replace(/,/g, '').trim();
  if (!text) return null;
  if (/\b(fresher|freshers|no experience|entry level|less than 1|under 1|< ?1)\b/.test(text)) {
    return 0;
  }
  const range = /(\d+(?:\.\d+)?)\s*[-–—to]+\s*(\d+(?:\.\d+)?)/.exec(text);
  if (range) return (Number(range[1]) + Number(range[2])) / 2;
  const plus = /(\d+(?:\.\d+)?)\s*\+/.exec(text);
  if (plus) return Number(plus[1]);
  const single = /(\d+(?:\.\d+)?)/.exec(text);
  if (single) return Number(single[1]);
  return null;
}

function optionCoversYears(option: HTMLOptionElement, years: number): boolean {
  const text = `${option.text} ${option.value}`.toLowerCase();
  if (/\b(fresher|freshers|no experience|entry level|less than 1|under 1|< ?1)\b/.test(text)) {
    return years < 1;
  }
  const range = /(\d+(?:\.\d+)?)\s*[-–—to]+\s*(\d+(?:\.\d+)?)/.exec(text);
  if (range) {
    const low = Number(range[1]);
    const high = Number(range[2]);
    return years >= low && years <= high;
  }
  const plus = /(\d+(?:\.\d+)?)\s*\+/.exec(text);
  if (plus) return years >= Number(plus[1]);
  const single = /(\d+(?:\.\d+)?)/.exec(text);
  if (!single) return false;
  return Math.abs(Number(single[1]) - years) < 0.05;
}

function bestOption(select: HTMLSelectElement, raw: string, ruleKey: string): HTMLOptionElement | null {
  const target = raw.trim();
  if (!target) return null;

  if (ruleKey === 'degree' || ruleKey === 'educationLevel') {
    const targetFamily = degreeFamily(target);
    if (targetFamily) {
      const familyMatch = optionCandidates(select).find(
        (option) => degreeFamily(`${option.text} ${option.value}`) === targetFamily,
      );
      if (familyMatch) return familyMatch;
    }
  }

  if (ruleKey === 'totalYearsExperience') {
    const years = parseYearsValue(target);
    if (years !== null) {
      const covering = optionCandidates(select).filter((option) =>
        optionCoversYears(option, years),
      );
      if (covering.length === 1) return covering[0];
      if (covering.length > 1) {
        const startingAt = covering.find((option) => {
          const range = /(\d+(?:\.\d+)?)\s*[-–—to]+\s*(\d+(?:\.\d+)?)/.exec(
            `${option.text} ${option.value}`,
          );
          return range !== null && Number(range[1]) === years;
        });
        if (startingAt) return startingAt;
        const exact = covering.find((option) => {
          const single = /^(\d+(?:\.\d+)?)(?:\s*years?)?$/i.exec(
            normalize(`${option.text} ${option.value}`),
          );
          return single !== null && Number(single[1]) === years;
        });
        if (exact) return exact;
        return covering[0];
      }
    }
  }

  if (ruleKey === 'noticePeriod') {
    const targetNumbers: string[] = target.match(/\d+/g) ?? [];
    if (targetNumbers.length > 0) {
      const numericMatch = optionCandidates(select).find((option) => {
        const optionNumbers: string[] = `${option.text} ${option.value}`.match(/\d+/g) ?? [];
        return targetNumbers.some((number) => optionNumbers.includes(number));
      });
      if (numericMatch) return numericMatch;
    }
    if (/\b(immediate|immediately|serving|already|nil|none|0)\b/i.test(target)) {
      const immediate = optionCandidates(select).find((option) =>
        /\b(immediate|immediately|serving|already|nil|none|0)\b/i.test(
          `${option.text} ${option.value}`,
        ),
      );
      if (immediate) return immediate;
    }
  }

  let best: { option: HTMLOptionElement; score: number } | null = null;
  for (const option of optionCandidates(select)) {
    const score = optionScore(target, option);
    if (score > 0 && (!best || score > best.score)) best = { option, score };
  }
  return best?.option ?? null;
}

function bestDateOption(select: HTMLSelectElement, raw: string, descriptor: FieldDescriptor): HTMLOptionElement | null {
  const match = /^(\d{4})-(\d{2})/.exec(raw);
  if (!match) return bestOption(select, raw, 'date');
  const year = match[1];
  const month = Number(match[2]);
  const monthName = MONTHS[month - 1] ?? '';
  const mode = dateMode(descriptor);

  if (mode === 'year') return bestOption(select, year, 'date');
  if (mode === 'month') {
    const options = optionCandidates(select);
    return (
      options.find((option) => normalize(option.text) === monthName) ??
      options.find((option) => normalize(option.value) === String(month).padStart(2, '0')) ??
      options.find((option) => normalize(option.value) === String(month)) ??
      bestOption(select, monthName, 'date')
    );
  }

  const full = `${monthName} ${year}`;
  return (
    bestOption(select, full, 'date') ??
    bestOption(select, `${monthName.slice(0, 3)} ${year}`, 'date') ??
    bestOption(select, `${String(month).padStart(2, '0')}/${year}`, 'date')
  );
}

function setNativeValue(element: ControlElement, value: string): void {
  const prototype =
    element instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : element instanceof HTMLSelectElement
        ? HTMLSelectElement.prototype
        : HTMLInputElement.prototype;
  const descriptor = Object.getOwnPropertyDescriptor(prototype, 'value');
  descriptor?.set?.call(element, value);
  element.dispatchEvent(new Event('input', { bubbles: true }));
  element.dispatchEvent(new Event('change', { bubbles: true }));
}

function setChecked(element: HTMLInputElement, checked: boolean): void {
  if (element.checked === checked) return;
  const descriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'checked');
  descriptor?.set?.call(element, checked);
  element.dispatchEvent(new Event('input', { bubbles: true }));
  element.dispatchEvent(new Event('change', { bubbles: true }));
}

function checkRadioGroup(descriptor: FieldDescriptor, target: string): HTMLInputElement | null {
  const radios = descriptor.elements.filter(
    (element): element is HTMLInputElement => element instanceof HTMLInputElement,
  );
  const scored = radios
    .map((radio) => ({
      radio,
      score: optionScore(target, {
        text: getOptionText(radio),
        value: radio.value,
      } as HTMLOptionElement),
    }))
    .sort((left, right) => right.score - left.score);

  if (!scored[0] || scored[0].score === 0) return null;
  const chosen = scored[0].radio;
  if (!chosen.checked) chosen.click();
  return chosen;
}

function applyToDescriptor(
  descriptor: FieldDescriptor,
  rule: FieldRule,
  raw: string | boolean,
  overwrite: boolean,
): { changed: boolean; existing: boolean } {
  const element = descriptor.main;

  if (descriptor.kind === 'radio') {
    if (descriptor.elements.some((item) => item instanceof HTMLInputElement && item.checked) && !overwrite) {
      return { changed: false, existing: true };
    }
    const target =
      typeof raw === 'boolean' ? (raw ? 'yes' : 'no') : raw;
    const checked = checkRadioGroup(descriptor, target);
    return { changed: Boolean(checked), existing: false };
  }

  if (descriptor.kind === 'checkbox' && element instanceof HTMLInputElement) {
    let target = typeof raw === 'boolean' ? raw : detectBooleanChoice(raw);
    if (target === null) return { changed: false, existing: false };
    const negativeLabel = /\b(no|not|never|unable|without|don t|do not|cannot)\b/.test(
      descriptor.primary,
    );
    if (negativeLabel) target = !target;
    if (element.checked === target) return { changed: false, existing: element.checked };
    if (!overwrite && element.checked) return { changed: false, existing: true };
    element.click();
    return { changed: element.checked === target, existing: false };
  }

  if (element instanceof HTMLSelectElement) {
    if (isSelectEmpty(element) === false && !overwrite) {
      return { changed: false, existing: true };
    }

    if (
      element.multiple &&
      (rule.key === 'skills' ||
        rule.key === 'keywords' ||
        rule.key === 'skillKeywords' ||
        rule.key === 'languages')
    ) {
      const values = String(raw)
        .split(',')
        .map((value) => value.trim())
        .filter(Boolean);
      let selected = 0;
      if (overwrite) {
        for (const option of Array.from(element.options)) option.selected = false;
      }
      for (const value of values) {
        const match = bestOption(element, value, rule.key);
        if (match) {
          match.selected = true;
          selected += 1;
        }
      }
      if (selected > 0) {
        element.dispatchEvent(new Event('input', { bubbles: true }));
        element.dispatchEvent(new Event('change', { bubbles: true }));
      }
      return { changed: selected > 0, existing: false };
    }

    const option = isDateKey(rule.key)
      ? bestDateOption(element, String(raw), descriptor)
      : bestOption(element, String(raw), rule.key);
    if (!option) return { changed: false, existing: false };
    if (option.selected) return { changed: false, existing: true };
    setNativeValue(element, option.value);
    return { changed: true, existing: false };
  }

  const current = element.value;
  if (current.trim() && !overwrite) return { changed: false, existing: true };

  let value = String(raw);
  if (element instanceof HTMLInputElement) {
    if (element.type === 'number') {
      value = value.replace(/[^0-9.-]/g, '');
      if (!value) return { changed: false, existing: false };
    }
    if (element.type === 'url' && value && !/^[a-z]+:\/\//i.test(value)) {
      value = `https://${value}`;
    }
  }
  if (isDateKey(rule.key)) value = formatForInput(descriptor, value);
  if (element.maxLength > 0 && value.length > element.maxLength) {
    value = value.slice(0, element.maxLength);
  }
  if (current === value) return { changed: false, existing: true };
  setNativeValue(element, value);
  return { changed: true, existing: false };
}

function categoryFor(rule: FieldRule, kind: RecordKind): RuleCategory {
  if (kind === 'education' && (rule.key === 'startDate' || rule.key === 'endDate' || rule.key === 'location')) {
    return 'Education';
  }
  if (kind === 'certification' && (rule.key === 'startDate' || rule.key === 'endDate')) {
    return 'Certifications';
  }
  if (kind === 'experience' && rule.key === 'location') return 'Experience';
  if (kind === 'project' && (rule.key === 'recordDescription' || rule.key === 'projectDescription')) {
    return 'Projects';
  }
  if (rule.key === 'location' && kind === 'unknown') return 'Contact';
  return rule.category;
}

function highlight(element: ControlElement): void {
  let target: HTMLElement = element;
  if (
    element instanceof HTMLInputElement &&
    (element.type === 'radio' || element.type === 'checkbox')
  ) {
    target = element.closest('label') ?? element.parentElement ?? element;
  }
  const previousOutline = target.style.outline;
  const previousOffset = target.style.outlineOffset;
  const previousTransition = target.style.transition;
  target.style.transition = 'outline-color 180ms ease-out';
  target.style.outline = '2px solid #2f6a51';
  target.style.outlineOffset = '2px';
  window.setTimeout(() => {
    target.style.outline = previousOutline;
    target.style.outlineOffset = previousOffset;
    target.style.transition = previousTransition;
  }, 2200);
}

function buildToast(filled: number): void {
  lastToast?.remove();
  const host = document.createElement('div');
  host.id = '__fieldnote_toast__';
  host.style.position = 'fixed';
  host.style.right = '20px';
  host.style.bottom = '20px';
  host.style.zIndex = '2147483647';
  host.style.maxWidth = '380px';
  host.style.fontFamily = 'Instrument Sans, Segoe UI, sans-serif';
  const shadow = host.attachShadow({ mode: 'open' });
  shadow.innerHTML = `
    <style>
      :host { all: initial; }
      .toast {
        box-sizing: border-box;
        display: flex;
        gap: 13px;
        width: 360px;
        max-width: calc(100vw - 32px);
        padding: 16px 16px 14px;
        border-radius: 12px;
        background: #17372d;
        color: #f7f2e8;
        box-shadow: 0 18px 44px rgba(15, 30, 25, 0.32), 0 2px 8px rgba(15, 30, 25, 0.18);
        font-family: Instrument Sans, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        animation: fieldnote-rise 220ms cubic-bezier(0.16, 1, 0.3, 1) both;
      }
      .mark {
        flex: 0 0 auto;
        width: 30px;
        height: 30px;
        display: grid;
        place-items: center;
        border-radius: 8px;
        background: #f7f2e8;
        color: #17372d;
        font-family: Georgia, serif;
        font-size: 18px;
        font-weight: 700;
      }
      .copy { min-width: 0; flex: 1; }
      .title { margin: 0 0 3px; font-size: 14px; line-height: 1.25; font-weight: 650; letter-spacing: -0.01em; }
      .body { margin: 0; font-size: 12px; line-height: 1.45; color: #c7d4ca; }
      .actions { display: flex; align-items: center; gap: 4px; margin-left: auto; }
      button {
        appearance: none;
        border: 0;
        background: transparent;
        color: #f0a68f;
        font: inherit;
        font-size: 12px;
        font-weight: 650;
        padding: 6px 7px;
        border-radius: 6px;
        cursor: pointer;
      }
      button:hover { background: rgba(255,255,255,0.08); }
      button:focus-visible { outline: 2px solid #f0a68f; outline-offset: 2px; }
      .close { color: #9fb0a6; font-size: 18px; line-height: 1; padding: 4px 7px; }
      @keyframes fieldnote-rise {
        from { opacity: 0; transform: translateY(10px); }
        to { opacity: 1; transform: translateY(0); }
      }
      @media (prefers-reduced-motion: reduce) {
        .toast { animation: none; }
      }
    </style>
    <div class="toast" role="status" aria-live="polite">
      <div class="mark" aria-hidden="true">F</div>
      <div class="copy">
        <p class="title">${filled} ${filled === 1 ? 'field' : 'fields'} filled</p>
        <p class="body">Review before submitting. Fieldnote never sends anything.</p>
      </div>
      <div class="actions">
        <button type="button" class="undo">Undo</button>
        <button type="button" class="close" aria-label="Dismiss">×</button>
      </div>
    </div>
  `;
  const remove = () => {
    host.remove();
    if (lastToast === host) lastToast = null;
  };
  shadow.querySelector('.undo')?.addEventListener('click', () => {
    undoLastFill();
    remove();
  });
  shadow.querySelector('.close')?.addEventListener('click', remove);
  document.documentElement.appendChild(host);
  lastToast = host;
  window.setTimeout(() => {
    if (host.isConnected && document.documentElement.contains(host)) remove();
  }, 9000);
}

export function undoLastFill(): boolean {
  if (lastChanges.length === 0) return false;
  for (const change of lastChanges) {
    if (change.element instanceof HTMLInputElement) {
      if (change.element.type === 'checkbox') {
        if (change.element.checked !== change.checked) change.element.click();
      } else if (change.element.type === 'radio') {
        if (change.checked && !change.element.checked) {
          change.element.click();
        } else if (!change.checked && change.element.checked) {
          setChecked(change.element, false);
        }
      } else {
        setNativeValue(change.element, change.value);
      }
    } else if (change.element instanceof HTMLSelectElement) {
      setNativeValue(change.element, change.value);
    } else {
      setNativeValue(change.element, change.value);
    }
  }
  lastChanges = [];
  lastToast?.remove();
  lastToast = null;
  return true;
}

export function runAutofill(profile: Profile, options: FillOptions): FillOutcome {
  currentPageLooksLikeProject = pageLooksLikeProjectForm();
  const descriptors = descriptorsFromDocument();
  const rules = [...FIELD_RULES, ...buildAnswerRules(profile)];
  const counts = new Map<string, number>();
  const outcome: FillOutcome = {
    filled: 0,
    skipped: 0,
    fields: [],
    categories: [],
  };
  const seenFields = new Set<string>();
  const seenCategories = new Set<string>();
  const changes: Change[] = [];

  for (const descriptor of descriptors) {
    const match = findMatch(descriptor, rules, counts);
    if (!match) continue;

    const raw = resolveValue(profile, match.rule, match.kind, match.index, descriptor);
    if (raw === null || raw === '') continue;

    const before = descriptor.elements.map((element) => ({
      element,
      value: element.value,
      checked: element instanceof HTMLInputElement ? element.checked : false,
    }));

    const result = applyToDescriptor(descriptor, match.rule, raw, options.overwriteExisting);
    if (result.changed) {
      outcome.filled += 1;
      const label =
        match.rule.key.startsWith('answer:') ? 'custom answer' : match.rule.label;
      if (!seenFields.has(label)) {
        seenFields.add(label);
        outcome.fields.push(label);
      }
      const category = categoryFor(match.rule, match.kind);
      if (!seenCategories.has(category)) {
        seenCategories.add(category);
        outcome.categories.push(category);
      }
      for (const element of descriptor.elements) highlight(element);
      for (const item of before) {
        changes.push({
          element: item.element,
          value: item.value,
          checked: item.checked,
        });
      }
    } else if (result.existing) {
      outcome.skipped += 1;
    }
  }

  lastChanges = changes;
  if (outcome.filled > 0 && options.showToast !== false) buildToast(outcome.filled);
  return outcome;
}

function descriptorIsEmpty(descriptor: FieldDescriptor): boolean {
  if (descriptor.kind === 'radio') {
    return !descriptor.elements.some(
      (element) => element instanceof HTMLInputElement && element.checked,
    );
  }
  if (descriptor.kind === 'checkbox' && descriptor.main instanceof HTMLInputElement) {
    return !descriptor.main.checked;
  }
  if (descriptor.main instanceof HTMLSelectElement) return isSelectEmpty(descriptor.main);
  return !descriptor.main.value.trim();
}

function isSensitiveDescriptor(descriptor: FieldDescriptor): boolean {
  return SENSITIVE_PATTERN.test(
    `${descriptor.primary} ${descriptor.attrs} ${descriptor.context}`,
  );
}

function applyAiRawValue(
  descriptor: FieldDescriptor,
  raw: string,
  overwrite: boolean,
): { changed: boolean; existing: boolean } {
  const value = raw.trim();
  if (!value) return { changed: false, existing: false };

  if (descriptor.kind === 'radio') {
    if (
      descriptor.elements.some((item) => item instanceof HTMLInputElement && item.checked) &&
      !overwrite
    ) {
      return { changed: false, existing: true };
    }
    const checked = checkRadioGroup(descriptor, value);
    return { changed: Boolean(checked), existing: false };
  }

  if (descriptor.kind === 'checkbox' && descriptor.main instanceof HTMLInputElement) {
    let target = detectBooleanChoice(value);
    if (target === null) return { changed: false, existing: false };
    const negativeLabel = /\b(no|not|never|unable|without|don t|do not|cannot)\b/.test(
      descriptor.primary,
    );
    if (negativeLabel) target = !target;
    if (descriptor.main.checked === target) return { changed: false, existing: descriptor.main.checked };
    if (!overwrite && descriptor.main.checked) return { changed: false, existing: true };
    descriptor.main.click();
    return { changed: descriptor.main.checked === target, existing: false };
  }

  const element = descriptor.main;
  if (element instanceof HTMLSelectElement) {
    if (!isSelectEmpty(element) && !overwrite) return { changed: false, existing: true };
    const option = bestOption(element, value, 'degree');
    if (!option) return { changed: false, existing: false };
    if (option.selected) return { changed: false, existing: true };
    setNativeValue(element, option.value);
    return { changed: true, existing: false };
  }

  const current = element.value;
  if (current.trim() && !overwrite) return { changed: false, existing: true };
  let next = value;
  if (element instanceof HTMLInputElement && element.type === 'url' && next && !/^[a-z]+:\/\//i.test(next)) {
    next = `https://${next}`;
  }
  if (element.maxLength > 0 && next.length > element.maxLength) {
    next = next.slice(0, element.maxLength);
  }
  if (current === next) return { changed: false, existing: true };
  setNativeValue(element, next);
  return { changed: true, existing: false };
}

/** Empty (or all) fields the active AI provider may attempt after rule-based fill. */
export function listAiTargets(overwriteExisting: boolean): AiFieldTarget[] {
  aiTargetMap = new Map();
  const targets: AiFieldTarget[] = [];
  let index = 0;

  for (const descriptor of descriptorsFromDocument()) {
    if (descriptor.kind === 'checkbox') continue;
    if (isSensitiveDescriptor(descriptor)) continue;
    if (!overwriteExisting && !descriptorIsEmpty(descriptor)) continue;

    const id = `ai-${index}`;
    index += 1;
    aiTargetMap.set(id, descriptor);
    const maxLength =
      descriptor.main instanceof HTMLInputElement ||
      descriptor.main instanceof HTMLTextAreaElement
        ? descriptor.main.maxLength > 0
          ? descriptor.main.maxLength
          : 0
        : 0;
    targets.push({
      id,
      label: descriptor.primary || descriptor.attrs || 'Unlabelled field',
      kind: descriptor.kind,
      options: descriptor.optionTexts.slice(0, 40),
      context: descriptor.context.slice(0, 200),
      maxLength,
      placeholder: descriptor.main.getAttribute('placeholder') ?? '',
    });
    if (targets.length >= 40) break;
  }

  // Prefer open-ended textareas first so motivation / "why this role" questions are kept.
  targets.sort((left, right) => {
    const rank = (item: AiFieldTarget) => {
      if (item.kind === 'textarea') return 0;
      if (/why|interest|motiv|about yourself|cover letter|tell us|describe/i.test(item.label)) {
        return 1;
      }
      return 2;
    };
    return rank(left) - rank(right);
  });

  return targets;
}

export function applyAiFills(
  fills: AiFieldFill[],
  overwriteExisting: boolean,
  showToast = true,
): FillOutcome {
  const outcome: FillOutcome = {
    filled: 0,
    skipped: 0,
    fields: [],
    categories: ['AI assist'],
  };
  const changes: Change[] = [...lastChanges];
  const seen = new Set<string>();

  for (const fill of fills) {
    const descriptor = aiTargetMap.get(fill.id);
    if (!descriptor) continue;
    const before = descriptor.elements.map((element) => ({
      element,
      value: element.value,
      checked: element instanceof HTMLInputElement ? element.checked : false,
    }));
    const result = applyAiRawValue(descriptor, fill.value, overwriteExisting);
    if (result.changed) {
      outcome.filled += 1;
      const label = descriptor.primary || 'AI-mapped field';
      if (!seen.has(label)) {
        seen.add(label);
        outcome.fields.push(label);
      }
      for (const element of descriptor.elements) highlight(element);
      for (const item of before) {
        changes.push({
          element: item.element,
          value: item.value,
          checked: item.checked,
        });
      }
    } else if (result.existing) {
      outcome.skipped += 1;
    }
  }

  lastChanges = changes;
  if (outcome.filled > 0 && showToast) buildToast(outcome.filled);
  return outcome;
}
