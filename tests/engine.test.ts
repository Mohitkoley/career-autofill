import { beforeEach, describe, expect, it } from 'vitest';
import {
  brainovatechTeamSeed,
  emptyProfile,
  newEducation,
  newExperience,
  newProject,
} from '../src/shared/defaults';
import { runAutofill, undoLastFill } from '../src/content/engine';
import { profileForFill } from '../src/shared/profile';
import type { Profile } from '../src/shared/types';

function sampleProfile(): Profile {
  const profile = emptyProfile();
  profile.basics.firstName = 'Mohit';
  profile.basics.lastName = 'Koley';
  profile.basics.email = 'mohit@example.com';
  profile.basics.phone = '+91 98765 43210';
  profile.basics.headline = 'Product designer';
  profile.basics.summary = 'I design calm software.';
  profile.basics.address.city = 'Mumbai';
  profile.basics.address.country = 'India';
  profile.basics.address.postalCode = '400001';
  profile.basics.address.line1 = '12 Marine Drive';
  profile.basics.address.state = 'Maharashtra';
  profile.basics.hometown.line1 = '7 Park Street';
  profile.basics.hometown.line2 = 'Near the old library';
  profile.basics.hometown.city = 'Kolkata';
  profile.basics.hometown.state = 'West Bengal';
  profile.basics.hometown.postalCode = '700001';
  profile.basics.hometown.country = 'India';
  profile.basics.dateOfBirth = '1994-06-12';
  profile.links.linkedin = 'https://linkedin.com/in/mohit';
  profile.links.github = 'https://github.com/mohit';
  profile.work.authorizedToWork = 'yes';
  profile.work.sponsorshipRequired = 'no';
  profile.work.desiredSalary = '2400000';
  profile.work.salaryCurrency = 'INR';
  profile.work.availableDate = '2026-12';
  profile.skills = ['Figma', 'SQL', 'Research'];
  profile.keywords = ['Kotlin', 'Android', 'ML', 'Application Developer'];

  const first = newExperience();
  first.company = 'Northwind';
  first.title = 'Senior Product Designer';
  first.startDate = '2021-03';
  first.current = true;
  first.description = 'Led design for the platform team.';
  const second = newExperience();
  second.company = 'Acme';
  second.title = 'Product Designer';
  second.startDate = '2018-01';
  second.endDate = '2021-02';
  profile.experience = [first, second];

  const degree = newEducation();
  degree.school = 'IIT Bombay';
  degree.level = 'Graduate';
  degree.degree = 'B.Tech, Computer Science';
  degree.fieldOfStudy = 'Computer Science';
  degree.startDate = '2012-08';
  degree.endDate = '2016-05';
  degree.gpa = '8.5';
  profile.education = [degree];

  profile.projects = [
    {
      ...newProject(),
      id: 'project-1',
      title: 'Northwind developer launch',
      roles: 'Product designer, design lead',
      client: 'Northwind Labs',
      year: '2024',
      url: 'https://northwind.example/launch',
      description: 'A launch campaign and product story for a developer platform.',
    },
    {
      ...newProject(),
      id: 'project-2',
      title: 'Acme payout redesign',
      roles: 'Product designer',
      client: 'Acme Financial',
      year: '2020',
      url: 'https://acme.example/payouts',
      description: 'A reconciliation workflow redesign for operations teams.',
    },
  ];

  profile.answers = [
    {
      id: 'answer-1',
      keywords: 'hear about, referral',
      category: 'Application answer',
      shortAnswer: '',
      answer: 'A former colleague recommended the role.',
      detailedAnswer: '',
    },
  ];
  return profile;
}

function renderForm(): void {
  document.body.innerHTML = `
    <form>
      <section>
        <h2>Personal details</h2>
        <label for="first">First name</label>
        <input id="first" name="firstName" autocomplete="given-name" />
        <label for="last">Last name</label>
        <input id="last" name="lastName" />
        <label for="email">Email address</label>
        <input id="email" name="email" type="email" />
        <label for="phone">Mobile number</label>
        <input id="phone" name="phone" type="tel" value="000" />
        <label for="linkedin">LinkedIn profile</label>
        <input id="linkedin" name="linkedin" />
        <label for="city">City</label>
        <input id="city" name="city" />
        <label for="country">Country</label>
        <input id="country" name="country" />
      </section>
      <section>
        <h2>Work experience</h2>
        <label for="company">Company</label>
        <input id="company" name="company" />
        <label for="title">Job title</label>
        <input id="title" name="jobTitle" />
        <label for="start">Start date</label>
        <input id="start" name="startDate" type="month" />
        <label for="end">End date</label>
        <input id="end" name="endDate" type="month" />
        <label for="description">Description</label>
        <textarea id="description" name="description"></textarea>
      </section>
      <section>
        <h2>Education</h2>
        <label for="school">School</label>
        <input id="school" name="school" />
        <label for="degree">Degree</label>
        <select id="degree" name="degree">
          <option value="">Select</option>
          <option value="highschool">High School</option>
          <option value="bachelors">Bachelor's Degree</option>
          <option value="masters">Master's Degree</option>
        </select>
        <label for="field">Major</label>
        <input id="field" name="fieldOfStudy" />
        <label for="gpa">GPA</label>
        <input id="gpa" name="gpa" />
      </section>
      <section>
        <h2>Skills and eligibility</h2>
        <label for="skills">Skills</label>
        <textarea id="skills" name="skills"></textarea>
        <label for="auth">Are you authorized to work?</label>
        <select id="auth" name="authorizedToWork">
          <option value="">Select</option>
          <option value="yes">Yes</option>
          <option value="no">No</option>
        </select>
        <label for="sponsor">Will you require visa sponsorship?</label>
        <select id="sponsor" name="sponsorshipRequired">
          <option value="">Select</option>
          <option value="yes">Yes</option>
          <option value="no">No</option>
        </select>
      </section>
    </form>
  `;
}

describe('autofill engine', () => {
  beforeEach(() => {
    renderForm();
  });

  it('fills contact, work, education, skills and eligibility fields', () => {
    const outcome = runAutofill(sampleProfile(), {
      overwriteExisting: false,
      showToast: false,
    });

    expect((document.getElementById('first') as HTMLInputElement).value).toBe('Mohit');
    expect((document.getElementById('last') as HTMLInputElement).value).toBe('Koley');
    expect((document.getElementById('email') as HTMLInputElement).value).toBe('mohit@example.com');
    expect((document.getElementById('phone') as HTMLInputElement).value).toBe('000');
    expect((document.getElementById('linkedin') as HTMLInputElement).value).toBe(
      'https://linkedin.com/in/mohit',
    );
    expect((document.getElementById('company') as HTMLInputElement).value).toBe('Northwind');
    expect((document.getElementById('title') as HTMLInputElement).value).toBe(
      'Senior Product Designer',
    );
    expect((document.getElementById('start') as HTMLInputElement).value).toBe('2021-03');
    expect((document.getElementById('school') as HTMLInputElement).value).toBe('IIT Bombay');
    expect((document.getElementById('degree') as HTMLSelectElement).value).toBe('bachelors');
    expect((document.getElementById('field') as HTMLInputElement).value).toBe('Computer Science');
    expect((document.getElementById('skills') as HTMLTextAreaElement).value).toBe(
      'Figma, SQL, Research',
    );
    expect((document.getElementById('auth') as HTMLSelectElement).value).toBe('yes');
    expect((document.getElementById('sponsor') as HTMLSelectElement).value).toBe('no');
    expect(outcome.filled).toBeGreaterThan(10);
    expect(outcome.skipped).toBeGreaterThanOrEqual(1);
  });

  it('leaves sensitive fields, passwords and filled fields alone', () => {
    document.body.innerHTML += `
      <label for="gender">Gender</label>
      <select id="gender" name="gender"><option value="">Select</option><option value="x">X</option></select>
      <label for="password">Password</label>
      <input id="password" name="password" type="password" />
      <label for="email2">Email address</label>
      <input id="email2" name="email" value="existing@example.com" />
    `;
    runAutofill(sampleProfile(), { overwriteExisting: false, showToast: false });

    expect((document.getElementById('gender') as HTMLSelectElement).value).toBe('');
    expect((document.getElementById('password') as HTMLInputElement).value).toBe('');
    expect((document.getElementById('email2') as HTMLInputElement).value).toBe(
      'existing@example.com',
    );
  });

  it('can overwrite an existing value when asked', () => {
    const phone = document.getElementById('phone') as HTMLInputElement;
    runAutofill(sampleProfile(), { overwriteExisting: true, showToast: false });
    expect(phone.value).toBe('+91 98765 43210');
  });

  it('maps repeated education fields to successive entries', () => {
    const second = newEducation();
    second.school = 'University of Mumbai';
    second.degree = 'Master of Design';
    const profile = sampleProfile();
    profile.education = [profile.education[0], second];

    document.body.innerHTML = `
      <section>
        <h2>Education</h2>
        <label for="school1">School</label>
        <input id="school1" name="school1" />
        <label for="degree1">Degree</label>
        <input id="degree1" name="degree1" />
        <label for="school2">School</label>
        <input id="school2" name="school2" />
        <label for="degree2">Degree</label>
        <input id="degree2" name="degree2" />
      </section>
    `;
    runAutofill(profile, { overwriteExisting: false, showToast: false });

    expect((document.getElementById('school1') as HTMLInputElement).value).toBe('IIT Bombay');
    expect((document.getElementById('school2') as HTMLInputElement).value).toBe(
      'University of Mumbai',
    );
    expect((document.getElementById('degree1') as HTMLInputElement).value).toBe(
      'B.Tech, Computer Science',
    );
    expect((document.getElementById('degree2') as HTMLInputElement).value).toBe('Master of Design');
  });

  it('fills education level dropdowns from the category field', () => {
    const profile = sampleProfile();
    profile.education[0].level = 'Postgraduate';
    profile.education[0].degree = '';

    document.body.innerHTML = `
      <section>
        <h2>Education</h2>
        <label for="level">Highest education</label>
        <select id="level" name="educationLevel">
          <option value="">Select</option>
          <option value="diploma">Diploma</option>
          <option value="graduate">Graduate</option>
          <option value="postgraduate">Post Graduate</option>
          <option value="doctorate">Doctorate</option>
        </select>
        <label for="degree">Degree</label>
        <input id="degree" name="degree" />
      </section>
    `;
    runAutofill(profile, { overwriteExisting: false, showToast: false });

    expect((document.getElementById('level') as HTMLSelectElement).value).toBe('postgraduate');
    expect((document.getElementById('degree') as HTMLInputElement).value).toBe('');
  });

  it('uses a saved custom answer only when every keyword is present', () => {
    document.body.innerHTML = `
      <label for="source">How did you hear about this role?</label>
      <textarea id="source" name="source"></textarea>
      <label for="other">Tell us about a project</label>
      <textarea id="other" name="other"></textarea>
    `;
    runAutofill(sampleProfile(), { overwriteExisting: false, showToast: false });

    expect((document.getElementById('source') as HTMLTextAreaElement).value).toBe(
      'A former colleague recommended the role.',
    );
    expect((document.getElementById('other') as HTMLTextAreaElement).value).toBe('');
  });

  it('undoes filled values', () => {
    const profile = sampleProfile();
    runAutofill(profile, { overwriteExisting: false, showToast: false });
    expect((document.getElementById('first') as HTMLInputElement).value).toBe('Mohit');
    expect(undoLastFill()).toBe(true);
    expect((document.getElementById('first') as HTMLInputElement).value).toBe('');
    expect((document.getElementById('phone') as HTMLInputElement).value).toBe('000');
  });
});

describe('specific field handlers', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <section>
        <h2>Work experience</h2>
        <fieldset>
          <legend>Most recent role</legend>
          <label for="company">Company</label><input id="company" name="company" />
          <label class="choice" for="current">I currently work here</label>
          <input id="current" name="current" type="checkbox" />
          <label for="description">Description</label><textarea id="description" name="description"></textarea>
        </fieldset>
      </section>
      <label for="salary">Desired annual salary</label><input id="salary" name="salary" />
    `;
  });

  it('checks the current role box and fills salary wording variants', () => {
    runAutofill(sampleProfile(), { overwriteExisting: false, showToast: false });
    expect((document.getElementById('current') as HTMLInputElement).checked).toBe(true);
    expect((document.getElementById('description') as HTMLTextAreaElement).value).toContain(
      'platform team',
    );
    expect((document.getElementById('salary') as HTMLInputElement).value).toBe('2400000');
  });
});

describe('date and boolean details', () => {
  it('keeps the full date of birth when filling a date input', () => {
    document.body.innerHTML = `<label for="dob">Date of birth</label><input id="dob" type="date" name="dateOfBirth" />`;
    const profile = sampleProfile();
    profile.basics.dateOfBirth = '1994-06-12';
    runAutofill(profile, { overwriteExisting: false, showToast: false });
    expect((document.getElementById('dob') as HTMLInputElement).value).toBe('1994-06-12');
  });

  it('understands full-sentence yes/no radio labels', () => {
    document.body.innerHTML = `
      <fieldset>
        <legend>Are you authorized to work in India?</legend>
        <label><input type="radio" name="auth" value="positive" /> I am authorized to work</label>
        <label><input type="radio" name="auth" value="negative" /> I am not authorized to work</label>
      </fieldset>
    `;
    const profile = sampleProfile();
    profile.work.authorizedToWork = 'no';
    runAutofill(profile, { overwriteExisting: false, showToast: false });
    expect((document.querySelector('input[value=negative]') as HTMLInputElement).checked).toBe(true);
  });
});

describe('current position fallback', () => {
  it('fills current company and title without a full work history', () => {
    document.body.innerHTML = `
      <section>
        <h2>Employment</h2>
        <label for="currentCompany">Current company</label><input id="currentCompany" name="currentCompany" />
        <label for="currentTitle">Current job title</label><input id="currentTitle" name="currentTitle" />
      </section>
    `;
    const profile = sampleProfile();
    profile.experience = [];
    profile.work.currentCompany = 'Solo Studio';
    profile.work.currentTitle = 'Independent Designer';
    runAutofill(profile, { overwriteExisting: false, showToast: false });
    expect((document.getElementById('currentCompany') as HTMLInputElement).value).toBe('Solo Studio');
    expect((document.getElementById('currentTitle') as HTMLInputElement).value).toBe(
      'Independent Designer',
    );
  });

  it('fills email, company, designation, years and notice when labels are not wired with for=', () => {
    document.body.innerHTML = `
      <section>
        <h2>Personal Information</h2>
        <div>
          <div>Email Address *</div>
          <input id="email" placeholder="you@example.com" />
        </div>
        <div>
          <div>Phone Number</div>
          <input id="phone" placeholder="+91 00000 00000" />
        </div>
      </section>
      <section>
        <h2>Work Experience</h2>
        <div>
          <div>Total Experience (in years)</div>
          <select id="years">
            <option value="">— Select —</option>
            <option value="0-1">0-1</option>
            <option value="1-3">1-3</option>
            <option value="3-5">3-5</option>
            <option value="5-8">5-8</option>
            <option value="8+">8+</option>
          </select>
        </div>
        <div>
          <div>Current Company</div>
          <input id="company" placeholder="e.g. Acme Corp" />
        </div>
        <div>
          <div>Current Designation</div>
          <input id="title" placeholder="e.g. Software Developer" />
        </div>
        <div>
          <div>Notice Period</div>
          <select id="notice">
            <option value="">— Select —</option>
            <option value="immediate">Immediate</option>
            <option value="15">15 days</option>
            <option value="30">30 days</option>
            <option value="60">60 days</option>
            <option value="90">90 days</option>
          </select>
        </div>
      </section>
    `;
    const profile = sampleProfile();
    profile.work.currentCompany = 'Northwind';
    profile.work.currentTitle = 'Senior Product Designer';
    profile.work.totalYearsExperience = '5';
    profile.work.noticePeriod = '30 days';
    profile.experience = [];
    runAutofill(profile, { overwriteExisting: false, showToast: false });

    expect((document.getElementById('email') as HTMLInputElement).value).toBe('mohit@example.com');
    expect((document.getElementById('company') as HTMLInputElement).value).toBe('Northwind');
    expect((document.getElementById('title') as HTMLInputElement).value).toBe(
      'Senior Product Designer',
    );
    expect((document.getElementById('years') as HTMLSelectElement).value).toBe('5-8');
    expect((document.getElementById('notice') as HTMLSelectElement).value).toBe('30');
  });
});

describe('concatenated field names', () => {
  it('understands names and ids such as firstname and zipcode', () => {
    document.body.innerHTML = `
      <input id="firstname" name="firstname" />
      <input id="lastname" name="lastname" />
      <input id="emailaddress" name="emailaddress" />
      <input id="zipcode" name="zipcode" />
    `;
    runAutofill(sampleProfile(), { overwriteExisting: false, showToast: false });
    expect((document.getElementById('firstname') as HTMLInputElement).value).toBe('Mohit');
    expect((document.getElementById('lastname') as HTMLInputElement).value).toBe('Koley');
    expect((document.getElementById('emailaddress') as HTMLInputElement).value).toBe(
      'mohit@example.com',
    );
    expect((document.getElementById('zipcode') as HTMLInputElement).value).toBe('400001');
  });
});

describe('negated checkbox statements', () => {
  it('checks a negatively worded statement when the saved answer is no', () => {
    document.body.innerHTML = `
      <label for="auth">I am not authorized to work in this country</label>
      <input id="auth" type="checkbox" name="auth" />
    `;
    const profile = sampleProfile();
    profile.work.authorizedToWork = 'no';
    runAutofill(profile, { overwriteExisting: false, showToast: false });
    expect((document.getElementById('auth') as HTMLInputElement).checked).toBe(true);
  });
});

describe('empty drafts', () => {
  it('does not let a blank role shadow real experience', () => {
    document.body.innerHTML = `
      <section>
        <h2>Work experience</h2>
        <label for="company">Company</label><input id="company" name="company" />
        <label for="title">Job title</label><input id="title" name="title" />
      </section>
    `;
    const profile = sampleProfile();
    profile.experience = [newExperience(), ...profile.experience];
    runAutofill(profile, { overwriteExisting: false, showToast: false });
    expect((document.getElementById('company') as HTMLInputElement).value).toBe('Northwind');
    expect((document.getElementById('title') as HTMLInputElement).value).toBe(
      'Senior Product Designer',
    );
  });
});


describe('current and hometown addresses', () => {
  it('keeps current and hometown values in their own fields', () => {
    document.body.innerHTML = `
      <section>
        <h2>Contact details</h2>
        <label for="currentAddress">Current address</label>
        <input id="currentAddress" name="currentAddress" />
        <label for="currentCity">Current city</label>
        <input id="currentCity" name="currentCity" />
        <label for="currentZip">Current postal code</label>
        <input id="currentZip" name="currentZip" />
        <label for="hometown">Hometown</label>
        <input id="hometown" name="hometown" />
        <label for="hometownAddress">Hometown address</label>
        <input id="hometownAddress" name="hometownAddress" />
        <label for="permanentAddress">Permanent address</label>
        <input id="permanentAddress" name="permanentAddress" />
        <label for="nativePlace">Native place</label>
        <input id="nativePlace" name="nativePlace" />
        <label for="hometownState">Hometown state</label>
        <input id="hometownState" name="hometownState" />
        <label for="hometownZip">Hometown postal code</label>
        <input id="hometownZip" name="hometownZip" />
        <label for="hometownCountry">Hometown country</label>
        <input id="hometownCountry" name="hometownCountry" />
      </section>
    `;
    runAutofill(sampleProfile(), { overwriteExisting: false, showToast: false });

    expect((document.getElementById('currentAddress') as HTMLInputElement).value).toBe(
      '12 Marine Drive',
    );
    expect((document.getElementById('currentCity') as HTMLInputElement).value).toBe('Mumbai');
    expect((document.getElementById('currentZip') as HTMLInputElement).value).toBe('400001');
    expect((document.getElementById('hometown') as HTMLInputElement).value).toBe('Kolkata');
    expect((document.getElementById('nativePlace') as HTMLInputElement).value).toBe('Kolkata');
    expect((document.getElementById('hometownAddress') as HTMLInputElement).value).toBe(
      '7 Park Street',
    );
    expect((document.getElementById('permanentAddress') as HTMLInputElement).value).toBe(
      '7 Park Street',
    );
    expect((document.getElementById('hometownState') as HTMLInputElement).value).toBe(
      'West Bengal',
    );
    expect((document.getElementById('hometownZip') as HTMLInputElement).value).toBe('700001');
    expect((document.getElementById('hometownCountry') as HTMLInputElement).value).toBe('India');
  });

  it('does not fill a plain City field with the hometown', () => {
    document.body.innerHTML = `<label for="city">City</label><input id="city" name="city" />`;
    runAutofill(sampleProfile(), { overwriteExisting: false, showToast: false });
    expect((document.getElementById('city') as HTMLInputElement).value).toBe('Mumbai');
  });
});


describe('project fields', () => {
  it('fills a project title, roles, client, year, URL, and description', () => {
    document.title = 'Add a project — Twine';
    document.body.innerHTML = `
      <h1>Add a project</h1>
      <form>
        <label for="projectTitle">Project title</label>
        <input id="projectTitle" name="projectTitle" />
        <label for="projectRoles">Project roles</label>
        <input id="projectRoles" name="projectRoles" />
        <label for="projectClient">Client</label>
        <input id="projectClient" name="projectClient" />
        <label for="projectYear">Year</label>
        <input id="projectYear" name="projectYear" />
        <label for="projectUrl">Project URL</label>
        <input id="projectUrl" name="projectUrl" />
        <label for="projectDescription">Description</label>
        <textarea id="projectDescription" name="projectDescription"></textarea>
        <label for="projectMedia">Project media</label>
        <input id="projectMedia" name="projectMedia" type="file" />
      </form>
    `;
    runAutofill(sampleProfile(), { overwriteExisting: false, showToast: false });

    expect((document.getElementById('projectTitle') as HTMLInputElement).value).toBe(
      'Northwind developer launch',
    );
    expect((document.getElementById('projectRoles') as HTMLInputElement).value).toBe(
      'Product designer, design lead',
    );
    expect((document.getElementById('projectClient') as HTMLInputElement).value).toBe(
      'Northwind Labs',
    );
    expect((document.getElementById('projectYear') as HTMLInputElement).value).toBe('2024');
    expect((document.getElementById('projectUrl') as HTMLInputElement).value).toBe(
      'https://northwind.example/launch',
    );
    expect((document.getElementById('projectDescription') as HTMLTextAreaElement).value).toBe(
      'A launch campaign and product story for a developer platform.',
    );
  });

  it('maps repeated project fields to successive projects', () => {
    document.title = 'Portfolio projects';
    document.body.innerHTML = `
      <h1>Projects</h1>
      <section>
        <label for="title1">Project title</label><input id="title1" name="title1" />
        <label for="desc1">Description</label><textarea id="desc1" name="desc1"></textarea>
        <label for="roles1">Project roles</label><input id="roles1" name="roles1" />
      </section>
      <section>
        <label for="title2">Project title</label><input id="title2" name="title2" />
        <label for="desc2">Description</label><textarea id="desc2" name="desc2"></textarea>
        <label for="roles2">Project roles</label><input id="roles2" name="roles2" />
      </section>
    `;
    runAutofill(sampleProfile(), { overwriteExisting: false, showToast: false });

    expect((document.getElementById('title1') as HTMLInputElement).value).toBe(
      'Northwind developer launch',
    );
    expect((document.getElementById('title2') as HTMLInputElement).value).toBe(
      'Acme payout redesign',
    );
    expect((document.getElementById('desc2') as HTMLTextAreaElement).value).toBe(
      'A reconciliation workflow redesign for operations teams.',
    );
    expect((document.getElementById('roles2') as HTMLInputElement).value).toBe(
      'Product designer',
    );
  });
});

describe('project context without a page heading', () => {
  it('treats a page with project fields as a project form', () => {
    document.title = '';
    document.body.innerHTML = `
      <label for="pt">Project title</label><input id="pt" name="pt" />
      <label for="pd">Description</label><textarea id="pd" name="pd"></textarea>
    `;
    runAutofill(sampleProfile(), { overwriteExisting: false, showToast: false });
    expect((document.getElementById('pt') as HTMLInputElement).value).toBe(
      'Northwind developer launch',
    );
    expect((document.getElementById('pd') as HTMLTextAreaElement).value).toBe(
      'A launch campaign and product story for a developer platform.',
    );
  });
});


describe('keywords', () => {
  it('fills keyword, tag, specialty and combined fields separately from skills', () => {
    document.body.innerHTML = `
      <label for="skills">Skills</label>
      <textarea id="skills" name="skills"></textarea>
      <label for="keywords">Keywords</label>
      <textarea id="keywords" name="keywords"></textarea>
      <label for="combined">Skills &amp; keywords</label>
      <textarea id="combined" name="combined"></textarea>
      <label for="tags">Tags</label>
      <input id="tags" name="tags" />
      <label for="specialties">Specialties</label>
      <input id="specialties" name="specialties" />
    `;
    runAutofill(sampleProfile(), { overwriteExisting: false, showToast: false });

    expect((document.getElementById('skills') as HTMLTextAreaElement).value).toBe(
      'Figma, SQL, Research',
    );
    expect((document.getElementById('keywords') as HTMLTextAreaElement).value).toBe(
      'Kotlin, Android, ML, Application Developer',
    );
    expect((document.getElementById('combined') as HTMLTextAreaElement).value).toBe(
      'Figma, SQL, Research, Kotlin, Android, ML, Application Developer',
    );
    expect((document.getElementById('tags') as HTMLInputElement).value).toBe(
      'Kotlin, Android, ML, Application Developer',
    );
    expect((document.getElementById('specialties') as HTMLInputElement).value).toBe(
      'Kotlin, Android, ML, Application Developer',
    );
  });
});

describe('country-aware eligibility and rates', () => {
  it('uses country-specific authorisation and salary instead of the India defaults', () => {
    const profile = sampleProfile();
    profile.work.authorizedToWork = 'yes';
    profile.work.sponsorshipRequired = 'no';
    profile.work.desiredSalary = '2400000';
    profile.work.salaryCurrency = 'INR';
    profile.work.workAuthorizations = [
      {
        id: 'auth-de',
        country: 'Germany',
        status: 'requires_sponsorship',
        roleType: 'Full-time',
        visaType: 'EU Blue Card',
        visaStatus: 'Not yet applied',
        expiry: '2027-06',
        notes: '',
      },
    ];
    profile.work.salaryExpectations = [
      {
        id: 'sal-uk',
        country: 'United Kingdom',
        amount: '65000',
        currency: 'GBP',
        period: 'Annual',
        basis: 'Gross',
      },
    ];
    profile.languages = [
      {
        id: 'lang-en',
        language: 'English',
        cefr: 'C1',
        testType: 'IELTS',
        testScore: '7.5',
      },
    ];

    document.body.innerHTML = `
      <label for="auth-de">Are you authorised to work in Germany?</label>
      <select id="auth-de" name="authorizedGermany">
        <option value="">Select</option>
        <option value="yes">Yes</option>
        <option value="no">No</option>
      </select>
      <label for="sponsor-de">Will you require visa sponsorship in Germany?</label>
      <select id="sponsor-de" name="sponsorshipGermany">
        <option value="">Select</option>
        <option value="yes">Yes</option>
        <option value="no">No</option>
      </select>
      <label for="visa-type">Visa type</label>
      <input id="visa-type" name="visaType" />
      <label for="salary-uk">Desired salary in the United Kingdom</label>
      <input id="salary-uk" name="desiredSalaryUk" />
      <label for="currency-uk">Salary currency</label>
      <input id="currency-uk" name="salaryCurrency" />
      <label for="languages">Languages</label>
      <input id="languages" name="languages" />
    `;

    runAutofill(profile, { overwriteExisting: false, showToast: false });

    expect((document.getElementById('auth-de') as HTMLSelectElement).value).toBe('no');
    expect((document.getElementById('sponsor-de') as HTMLSelectElement).value).toBe('yes');
    expect((document.getElementById('visa-type') as HTMLInputElement).value).toBe('EU Blue Card');
    expect((document.getElementById('salary-uk') as HTMLInputElement).value).toBe('65000');
    expect((document.getElementById('currency-uk') as HTMLInputElement).value).toBe('GBP');
    expect((document.getElementById('languages') as HTMLInputElement).value).toBe(
      'English — C1 — IELTS 7.5',
    );
  });

  it('fills studio business fields when company identity is projected', () => {
    const profile = sampleProfile();
    profile.team = {
      ...brainovatechTeamSeed({ name: 'Mohit' }),
      website: 'https://brainovatech.com',
      email: 'hello@brainovatech.com',
      teamSize: '2',
    };
    document.body.innerHTML = `
      <label for="business">Business name</label>
      <input id="business" name="businessName" />
      <label for="about-company">About the company</label>
      <textarea id="about-company" name="companyAbout"></textarea>
      <label for="team-size">Team size</label>
      <input id="team-size" name="teamSize" />
      <label for="company">Current company</label>
      <input id="company" name="currentCompany" />
    `;

    runAutofill(profileForFill(profile, 'company'), {
      overwriteExisting: false,
      showToast: false,
    });

    expect((document.getElementById('business') as HTMLInputElement).value).toBe('Brainovatech');
    expect((document.getElementById('about-company') as HTMLTextAreaElement).value).toContain(
      'Brainovatech',
    );
    expect((document.getElementById('team-size') as HTMLInputElement).value).toBe('2');
    expect((document.getElementById('company') as HTMLInputElement).value).toBe('Brainovatech');
  });
});
