import { estimateTokens } from '../../vedic/exportText';
import type { ChatTurn } from '../../services/aiConfig';

/** Preserve full local history; send only recent, complete exchanges plus the current question. */
export function compactReadingHistory(turns: readonly ChatTurn[], budget = 1800): ChatTurn[] {
  if (!turns.length) return [];
  const latest = turns[turns.length - 1];
  if (latest.role !== 'user') return [];
  const result = [latest];
  let tokens = estimateTokens(latest.content);
  for (let index = turns.length - 2; index >= 1; index -= 2) {
    const answer = turns[index];
    const question = turns[index - 1];
    if (question.role !== 'user' || answer.role !== 'assistant') break;
    const additional = estimateTokens(question.content) + estimateTokens(answer.content);
    if (tokens + additional > budget) break;
    result.unshift(question, answer);
    tokens += additional;
  }
  return result;
}
