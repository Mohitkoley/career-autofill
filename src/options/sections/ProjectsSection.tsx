import { newProject } from '../../shared/defaults';
import type { Profile, Project } from '../../shared/types';
import {
  AddButton,
  EmptyRecord,
  FormGrid,
  Note,
  RecordHeading,
  SectionHeader,
  SelectField,
  TextAreaField,
  TextField,
} from '../components';

interface Props {
  profile: Profile;
  update: (updater: (profile: Profile) => Profile) => void;
}

export function ProjectsSection({ profile, update }: Props) {
  function addProject() {
    update((current) => ({ ...current, projects: [newProject(), ...current.projects] }));
  }

  function patchProject(id: string, patch: Partial<Project>) {
    update((current) => ({
      ...current,
      projects: current.projects.map((project) =>
        project.id === id ? { ...project, ...patch } : project,
      ),
    }));
  }

  function removeProject(index: number) {
    const project = profile.projects[index];
    if (project && (project.title || project.description || project.client)) {
      const confirmed = window.confirm(`Remove ${project.title || 'this project'}?`);
      if (!confirmed) return;
    }
    update((current) => ({
      ...current,
      projects: current.projects.filter((_, currentIndex) => currentIndex !== index),
    }));
  }

  function moveProject(index: number, direction: -1 | 1) {
    update((current) => {
      const next = [...current.projects];
      const target = index + direction;
      if (target < 0 || target >= next.length) return current;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...current, projects: next };
    });
  }

  return (
    <>
      <SectionHeader
        title="Projects"
        description="Selected work from your portfolio. Put the project you most want to lead with first; repeated project forms map to successive entries."
        action={<AddButton onClick={addProject}>Add project</AddButton>}
      />

      <div className="record-list">
        {profile.projects.length === 0 ? (
          <EmptyRecord
            title="No projects yet"
            body="Add a case study, client project, personal build, or portfolio piece. Project titles, roles, clients, years, links, and descriptions can be filled."
            action={<AddButton onClick={addProject}>Add your first project</AddButton>}
          />
        ) : (
          profile.projects.map((project, index) => (
            <section className="record-block" key={project.id}>
              <RecordHeading
                index={index}
                title="Project"
                subtitle={[
                  project.ownership === 'team' ? 'Team' : 'Personal',
                  project.title,
                  project.client || project.year,
                ]
                  .filter(Boolean)
                  .join(' · ')}
                onMoveUp={() => moveProject(index, -1)}
                onMoveDown={() => moveProject(index, 1)}
                onRemove={() => removeProject(index)}
                canMoveUp={index > 0}
                canMoveDown={index < profile.projects.length - 1}
              />
              <FormGrid>
                <SelectField
                  id={`project-ownership-${project.id}`}
                  label="Library"
                  value={project.ownership}
                  onChange={(value) =>
                    patchProject(project.id, {
                      ownership: value === 'team' ? 'team' : 'personal',
                    })
                  }
                  options={[
                    { value: 'personal', label: 'Personal — stays on this browser' },
                    { value: 'team', label: 'Team — included in team pack' },
                  ]}
                  hint={
                    profile.team.enabled
                      ? 'Team projects sync when you export a pack for your studio.'
                      : 'Turn on Team studio to share these with a teammate.'
                  }
                />
                <TextField
                  id={`project-added-by-${project.id}`}
                  label="Added or updated by"
                  value={project.addedBy}
                  onChange={(value) => patchProject(project.id, { addedBy: value })}
                  placeholder={
                    profile.team.members.find((member) => member.isYou)?.name ||
                    profile.basics.firstName ||
                    'Your name'
                  }
                  optional
                  hint="So your teammate knows who last touched this case study."
                />
                <TextField
                  id={`project-title-${project.id}`}
                  label="Project title"
                  value={project.title}
                  onChange={(value) => patchProject(project.id, { title: value })}
                  placeholder="Brand film for a fintech launch"
                />
                <TextField
                  id={`project-roles-${project.id}`}
                  label="Your roles"
                  value={project.roles}
                  onChange={(value) => patchProject(project.id, { roles: value })}
                  placeholder="Brand designer, art director"
                  optional
                  hint="Separate multiple roles with commas."
                />
                <TextField
                  id={`project-client-${project.id}`}
                  label="Client or organisation"
                  value={project.client}
                  onChange={(value) => patchProject(project.id, { client: value })}
                  placeholder="Northwind Labs"
                  optional
                />
                <TextField
                  id={`project-industry-${project.id}`}
                  label="Industry"
                  value={project.industry}
                  onChange={(value) => patchProject(project.id, { industry: value })}
                  placeholder="Developer tools, fintech…"
                  optional
                />
                <TextField
                  id={`project-year-${project.id}`}
                  label="Year"
                  value={project.year}
                  onChange={(value) => patchProject(project.id, { year: value })}
                  placeholder="2025"
                  inputMode="numeric"
                  optional
                />
                <TextField
                  id={`project-tools-${project.id}`}
                  label="Tools used"
                  value={project.tools}
                  onChange={(value) => patchProject(project.id, { tools: value })}
                  placeholder="Kotlin, Jetpack Compose, Figma"
                  optional
                />
                <TextField
                  id={`project-url-${project.id}`}
                  label="Project URL"
                  type="url"
                  value={project.url}
                  onChange={(value) => patchProject(project.id, { url: value })}
                  placeholder="https://your-work.com/project"
                  className="form-grid__full"
                  optional
                />
                <TextAreaField
                  id={`project-description-${project.id}`}
                  label="Description"
                  value={project.description}
                  onChange={(value) => patchProject(project.id, { description: value })}
                  placeholder="A concise overview of the project."
                  rows={4}
                  className="form-grid__full"
                  optional
                  hint="Markdown and plain text are both fine. The receiving form decides how it will render."
                />
                <TextAreaField
                  id={`project-problem-${project.id}`}
                  label="Problem or brief"
                  value={project.problem}
                  onChange={(value) => patchProject(project.id, { problem: value })}
                  placeholder="What was the client trying to solve?"
                  rows={3}
                  className="form-grid__full"
                  optional
                />
                <TextAreaField
                  id={`project-deliverables-${project.id}`}
                  label="What you delivered"
                  value={project.deliverables}
                  onChange={(value) => patchProject(project.id, { deliverables: value })}
                  placeholder="One line per deliverable: app, design system, research, launch site…"
                  rows={3}
                  className="form-grid__full"
                  optional
                />
                <TextAreaField
                  id={`project-outcome-${project.id}`}
                  label="Measurable result"
                  value={project.outcome}
                  onChange={(value) => patchProject(project.id, { outcome: value })}
                  placeholder="What changed? Include a real number if you have one."
                  rows={3}
                  className="form-grid__full"
                  optional
                />
                <TextAreaField
                  id={`project-testimonial-${project.id}`}
                  label="Testimonial"
                  value={project.testimonial}
                  onChange={(value) => patchProject(project.id, { testimonial: value })}
                  placeholder="Only store a real client quote you have permission to reuse."
                  rows={3}
                  className="form-grid__full"
                  optional
                  hint="Leave blank unless the quote is real and shareable."
                />
                <SelectField
                  id={`project-share-${project.id}`}
                  label="Permission to share"
                  value={project.sharePermission}
                  onChange={(value) => patchProject(project.id, { sharePermission: value })}
                  options={[
                    { value: 'Can share publicly', label: 'Can share publicly' },
                    { value: 'Ask client first', label: 'Ask client first' },
                    { value: 'Private', label: 'Private — keep internal' },
                  ]}
                  placeholder="Not set"
                  optional
                  hint="A note for you; Fieldnote never publishes project details."
                />
              </FormGrid>
            </section>
          ))
        )}
      </div>

      {profile.projects.length > 0 && (
        <div className="section-tail">
          <AddButton onClick={addProject}>Add another project</AddButton>
        </div>
      )}

      <div className="section-tail">
        <Note title="Project media stays manual.">
          Sites such as Twine use a file picker or dropzone for project media, and browsers do not
          let extensions upload files. Fieldnote fills the text fields — title, roles, client, year,
          URL, and description — and leaves the media upload for you.
        </Note>
      </div>
    </>
  );
}
