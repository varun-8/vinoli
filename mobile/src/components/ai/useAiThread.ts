import { useCallback, useEffect, useRef, useState } from 'react';
import { formatProviderReading, READING_RESPONSE_RULES, topicResponseRules, type ReadingTopic } from './readingResponse';
import { askAi, AiConfig, ChatTurn, isAiReady } from '../../services/aiConfig';

export interface ThreadMsg extends ChatTurn {
  /** Shown in the UI instead of `content` (for synthetic opening requests). */
  label?: string;
}

export const THREAD_RULES = [
  'You are an expert Tamil/Vedic astrologer inside a mobile app. The CHART DATA block below was computed by the app and is the only source of positions, dates and yogas.',
  'The conversation starts with a request for a reading, or with one specific question. Give the full reading only for a reading request; for any later message, answer just that question briefly and directly from the reading already given and the chart data, and never repeat the whole reading.',
  READING_RESPONSE_RULES,
].join('\n');

/**
 * One AI conversation. The chart data lives in `system` once and is never rebuilt or appended per question
 * (providers are stateless, so it rides along as a cacheable prefix); follow-ups send only the short turns so far.
 */
export function useAiThread(config: AiConfig, sample: (title: string) => string, replyLang: 'ta' | 'en') {
  const [turns, setTurns] = useState<ThreadMsg[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const system = useRef('');
  const title = useRef('');
  const allowTiming = useRef(true);
  const readingTopics = useRef<readonly ReadingTopic[]>([]);
  const abort = useRef<AbortController | null>(null);
  const sampleRef = useRef(sample);
  sampleRef.current = sample;
  const language = useRef(replyLang);
  language.current = replyLang;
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
        answer = readingTopics.current.length > 1
          ? [language.current === 'ta' ? 'வடிவத்தைக் காட்டும் மாதிரி மட்டும். எந்த AI சேவைக்கும் தகவல் அனுப்பப்படவில்லை.' : 'Layout sample only. Nothing was sent to an AI service.',
            ...readingTopics.current.map((topic) => '## ' + topic.label)].join('\n\n')
          : sampleRef.current(title.current);
      } else {
        const turns = history.map(({ role, content }) => ({ role, content }));
        const context = system.current;
        const includeTiming = allowTiming.current;
        const selectedTopics = readingTopics.current;
        const maxOutput = selectedTopics.length ? Math.min(8192, 2048 + (selectedTopics.length - 1) * 1000) : undefined;
        const raw = await askAi(cfg.current, context, turns, ctl.signal, maxOutput);
        try {
          answer = formatProviderReading(raw, language.current, includeTiming, selectedTopics);
        } catch {
          // Do not display or send back malformed output; request a clean regeneration once.
          if (ctl.signal.aborted) return;
          const retry = await askAi(cfg.current, context + '\nReturn only valid JSON in the exact requested shape and topic order. Keep all chart facts private.', turns, ctl.signal, maxOutput);
          try {
            answer = formatProviderReading(retry, language.current, includeTiming, selectedTopics);
          } catch {
            throw new Error(language.current === 'ta'
              ? 'பலனை எளிமையான வடிவில் பெற முடியவில்லை. மீண்டும் முயலுங்கள்.'
              : 'The reading could not be shown in the requested format. Please try again.');
          }
        }
      }
      if (!ctl.signal.aborted && abort.current === ctl) {
        setTurns([...history, { role: 'assistant', content: answer }]);
      }
    } catch (e) {
      if (!ctl.signal.aborted && abort.current === ctl && (e as Error).name !== 'AbortError') setError((e as Error).message);
    } finally {
      if (abort.current === ctl) setBusy(false);
    }
  }, []);

  const setContext = useCallback((context: string, topics: readonly ReadingTopic[] = []) => {
    allowTiming.current = !context.startsWith('# VEDIC READING — BIRTH TIME UNKNOWN')
      && !context.startsWith('One or both verified birth times are missing.');
    readingTopics.current = topics;
    const rules = topics.length
      ? 'Use only supplied chart evidence. Give a full reading for an opening reading request and a direct answer for follow-ups. Do not reveal private technical chart data or invent life facts. The JSON format here takes precedence over any Markdown directions in the chart prompt.' + '\n' + topicResponseRules(topics, allowTiming.current)
      : THREAD_RULES;
    system.current = rules + '\n\nCHART DATA\n' + context;
  }, []);

  /** Begin a thread: `context` (instructions + chart data) is stored once; `first` is the opening request. */
  const start = useCallback(
    (context: string, first: ThreadMsg, sampleTitle: string, topics?: readonly ReadingTopic[]) => {
      setContext(context, topics);
      title.current = sampleTitle;
      void run([first]);
    },
    [run, setContext]
  );

  const ask = useCallback(
    (q: string, context?: string, topics?: readonly ReadingTopic[]) => {
      const text = q.trim();
      if (!text || busy) return;
      if (context) setContext(context, topics);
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

  return { turns, busy, error, start, ask, reset, stop, retry };
}
