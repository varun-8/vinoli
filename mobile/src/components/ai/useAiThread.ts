import { useCallback, useEffect, useRef, useState } from 'react';
import { askAi, AiConfig, ChatTurn, isAiReady } from '../../services/aiConfig';

export interface ThreadMsg extends ChatTurn {
  /** Shown in the UI instead of `content` (for synthetic opening requests). */
  label?: string;
}

export const THREAD_RULES = [
  'You are an expert Tamil/Vedic astrologer inside a mobile app. The CHART DATA block below was computed by the app and is the only source of positions, dates and yogas.',
  'The conversation starts with a request for a reading, or with one specific question. Give the full reading only for a reading request; for any later message, answer just that question briefly and directly from the reading already given and the chart data, and never repeat the whole reading.',
  'Format for a phone: Markdown, short "## " headings, concise bullets, **bold** for key conclusions. Say plainly when something is uncertain. Never present medical, legal or financial outcomes as certain.',
].join('\n');

/**
 * One AI conversation. The chart data lives in `system` once and is never rebuilt or appended per question
 * (providers are stateless, so it rides along as a cacheable prefix); follow-ups send only the short turns so far.
 */
export function useAiThread(config: AiConfig, sample: (title: string) => string) {
  const [turns, setTurns] = useState<ThreadMsg[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const system = useRef('');
  const title = useRef('');
  const abort = useRef<AbortController | null>(null);
  const sampleRef = useRef(sample);
  sampleRef.current = sample;
  const cfg = useRef(config);
  cfg.current = config;

  useEffect(() => () => abort.current?.abort(), []);

  const run = useCallback(async (history: ThreadMsg[]) => {
    setTurns(history);
    setError('');
    setBusy(true);
    abort.current?.abort();
    const ctl = new AbortController();
    abort.current = ctl;
    try {
      let answer: string;
      if (!isAiReady(cfg.current) && cfg.current.testMode) {
        await new Promise((r) => setTimeout(r, 1100));
        answer = sampleRef.current(title.current);
      } else {
        answer = await askAi(cfg.current, system.current, history.map(({ role, content }) => ({ role, content })), ctl.signal);
      }
      setTurns([...history, { role: 'assistant', content: answer }]);
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setError((e as Error).message);
    } finally {
      if (abort.current === ctl) setBusy(false);
    }
  }, []);

  /** Begin a thread: `context` (instructions + chart data) is stored once; `first` is the opening request. */
  const start = useCallback(
    (context: string, first: ThreadMsg, sampleTitle: string) => {
      system.current = `${THREAD_RULES}\n\nCHART DATA\n${context}`;
      title.current = sampleTitle;
      void run([first]);
    },
    [run]
  );

  const ask = useCallback(
    (q: string) => {
      const text = q.trim();
      if (!text || busy) return;
      void run([...turns, { role: 'user', content: text }]);
    },
    [busy, run, turns]
  );

  /** Stop waiting for the reply; the question stays so it can be retried. */
  const stop = useCallback(() => {
    abort.current?.abort();
    setBusy(false);
  }, []);

  const retry = useCallback(() => {
    if (turns.length && turns[turns.length - 1].role === 'user') void run(turns);
  }, [run, turns]);

  const reset = useCallback(() => {
    abort.current?.abort();
    setTurns([]);
    setError('');
    setBusy(false);
  }, []);

  return { turns, busy, error, start, ask, reset, stop, retry };
}
