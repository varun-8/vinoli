import { useCallback, useEffect, useRef, useState } from 'react';
import { compactReadingHistory } from './readingHistory';
import { readingSectionsFor, sectionRules } from './readingSections';
import { parseReadingResponse, READING_RESPONSE_RULES, renderGroundedReading } from './readingResponse';
import { askAi, AiConfig, ChatTurn, isAiReady } from '../../services/aiConfig';

export interface ThreadMsg extends ChatTurn {
  /** Shown in the UI instead of `content` (for synthetic opening requests). */
  label?: string;
}

export interface ThreadSnapshot {
  turns: ThreadMsg[];
  context: string;
  title: string;
  allowTiming: boolean;
}

export const THREAD_RULES = [
  'You are an expert Tamil/Vedic astrologer inside a mobile app. The CHART DATA block below was computed by the app and is the only source of positions, dates and yogas.',
  'The conversation starts with a request for a reading, or with one specific question. Give the full reading only for a reading request; for any later message, answer just that question briefly and directly from the reading already given and the chart data, and never repeat the whole reading.',
].join('\n');

/**
 * One AI conversation. The chart data lives in `system` once and is never rebuilt or appended per question
 * (providers are stateless, so it rides along as a cacheable prefix); follow-ups send only the short turns so far.
 */
export function useAiThread(config: AiConfig, sample: (title: string) => string, replyLang: 'ta' | 'en', onChange?: (snapshot: ThreadSnapshot) => void) {
  const listener = useRef(onChange);
  listener.current = onChange;
  const [turns, setTurns] = useState<ThreadMsg[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const system = useRef('');
  const title = useRef('');
  const allowTiming = useRef(true);
  const abort = useRef<AbortController | null>(null);
  const sampleRef = useRef(sample);
  sampleRef.current = sample;
  const language = useRef(replyLang);
  language.current = replyLang;
  const cfg = useRef(config);
  cfg.current = config;

  useEffect(() => () => abort.current?.abort(), []);

  const publish = useCallback((history: ThreadMsg[]) => {
    setTurns(history);
    listener.current?.({ turns: history, context: system.current, title: title.current, allowTiming: allowTiming.current });
  }, []);

  const run = useCallback(async (history: ThreadMsg[]) => {
    publish(history);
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
        const turns = compactReadingHistory(history.map(({ role, content }) => ({ role, content })));
        const plan = readingSectionsFor(system.current, history.length === 1);
        const contract = plan.length ? READING_RESPONSE_RULES.replace('No extra keys or surrounding text.', 'Also include the required details object; no other keys or surrounding text.') : READING_RESPONSE_RULES;
        const context = system.current + '\n\n' + contract + sectionRules(plan) + '\nThe latest user message is the only current task. Previous answers are context, not chart evidence.\nCurrent reply language: ' + (language.current === 'ta' ? 'Tamil' : 'English');
        const includeTiming = allowTiming.current;
        const outputBudget = plan.length ? 4608 : 2048;
        const raw = await askAi(cfg.current, context, turns, ctl.signal, outputBudget);
        try {
          answer = renderGroundedReading(parseReadingResponse(raw, plan), language.current, context, includeTiming, plan);
        } catch {
          // Do not display or send back malformed output; request a clean regeneration once.
          if (ctl.signal.aborted) return;
          const retry = await askAi(cfg.current, context + '\nReturn valid JSON. ' + (plan.length ? 'Include every requested detail key, using null if unsupported. ' : '') + 'Make each point distinct from all other points. Use only the supplied topic evidence and approved window IDs.', turns, ctl.signal, outputBudget);
          try {
            answer = renderGroundedReading(parseReadingResponse(retry, plan), language.current, context, includeTiming, plan);
          } catch {
            throw new Error(language.current === 'ta'
              ? 'பலனை எளிமையான வடிவில் பெற முடியவில்லை. மீண்டும் முயலுங்கள்.'
              : 'The reading could not be shown in the requested format. Please try again.');
          }
        }
      }
      if (!ctl.signal.aborted && abort.current === ctl) {
        publish([...history, { role: 'assistant', content: answer }]);
      }
    } catch (e) {
      if (!ctl.signal.aborted && abort.current === ctl && (e as Error).name !== 'AbortError') setError((e as Error).message);
    } finally {
      if (abort.current === ctl) setBusy(false);
    }
  }, [publish]);

  const setContext = useCallback((context: string) => {
    system.current = THREAD_RULES + '\n\nCHART DATA\n' + context;
    allowTiming.current = !context.startsWith('# VEDIC READING — BIRTH TIME ')
      && !context.startsWith('One or both verified birth times are missing.');
  }, []);

  /** Begin a thread: `context` (instructions + chart data) is stored once; `first` is the opening request. */
  const start = useCallback(
    (context: string, first: ThreadMsg, sampleTitle: string) => {
      setContext(context);
      title.current = sampleTitle;
      void run([first]);
    },
    [run, setContext]
  );

  const ask = useCallback(
    (q: string, context?: string) => {
      const text = q.trim();
      if (!text || busy) return;
      if (context) setContext(context);
      void run([...turns, { role: 'user', content: text }]);
    },
    [busy, run, setContext, turns]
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

  const resume = useCallback((snapshot: ThreadSnapshot) => {
    abort.current?.abort();
    abort.current = null;
    system.current = snapshot.context;
    title.current = snapshot.title;
    allowTiming.current = snapshot.allowTiming;
    setTurns(snapshot.turns);
    setBusy(false);
    setError('');
  }, []);

  return { turns, busy, error, start, ask, reset, stop, retry, resume };
}
