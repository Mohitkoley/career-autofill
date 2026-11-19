import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { extractResumeText } from '../src/options/resume/extractText';

describe('resume file extraction', () => {
  it('extracts paragraph text from a DOCX file', async () => {
    const bytes = readFileSync(resolve(process.cwd(), 'tests/fixtures/sample-resume.docx'));
    const file = new File([bytes], 'sample-resume.docx', {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });
    const text = await extractResumeText(file);
    expect(text).toContain('MOHIT KOLEY');
    expect(text).toContain('EXPERIENCE');
    expect(text).toContain('Kotlin');
  });

  it('explains that legacy .doc files must be converted', async () => {
    const file = new File(['legacy'], 'resume.doc', { type: 'application/msword' });
    await expect(extractResumeText(file)).rejects.toThrow(/Save the document as PDF or DOCX/i);
  });
});
