import { describe, expect, it } from 'vitest';
import { COVER_LETTER_CHARACTERS_MAX } from '@ai-vacancy-hunter/domain';
import { generatedCoverLetterSchema, saveCoverLetterInputSchema } from './vacancies';

const textOfLength = (length: number): string => 'x'.repeat(length);

const generated = (text: string): unknown => ({
  jobId: 'job-1',
  text,
  model: 'test-model',
  generatedAt: '2026-12-18T00:00:00.000Z',
});

describe('cover letter contracts', () => {
  it('accepts a generated letter up to the configurable maximum', () => {
    expect(
      generatedCoverLetterSchema.safeParse(generated(textOfLength(COVER_LETTER_CHARACTERS_MAX)))
        .success,
    ).toBe(true);
  });

  it('accepts a manually saved letter up to the configurable maximum', () => {
    const parsed = saveCoverLetterInputSchema.safeParse({
      jobId: 'job-1',
      text: textOfLength(COVER_LETTER_CHARACTERS_MAX),
    });
    expect(parsed.success).toBe(true);
  });

  it('rejects a letter above the configurable maximum', () => {
    const parsed = generatedCoverLetterSchema.safeParse(
      generated(textOfLength(COVER_LETTER_CHARACTERS_MAX + 1)),
    );
    expect(parsed.success).toBe(false);
  });
});
