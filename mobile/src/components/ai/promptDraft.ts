import type { ReadingTopic } from './readingResponse';

export interface PromptDraft {
  prompt: string;
  topics: ReadingTopic[];
  language: 'ta' | 'en';
  profileId: string;
}
// A one-time handoff. Chart data and questions never go into route params or storage.
let pending: { draft: PromptDraft; expiresAt: number } | undefined;
export function stagePromptDraft(draft: PromptDraft) {
  pending = { draft, expiresAt: Date.now() + 120_000 };
}
export function takePromptDraft(profileId: string): PromptDraft | undefined {
  const current = pending;
  pending = undefined;
  if (!current || current.expiresAt < Date.now() || current.draft.profileId !== profileId) return undefined;
  return current.draft;
}
