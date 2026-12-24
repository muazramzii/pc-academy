'use client';
import type { Quiz } from '@/data/lessons';
import { useLang } from '@/store/settings';
import { Mark } from './ui';

/** One question. `tried` holds the options already chosen, in order. With `once`, the first choice counts. */
export function Question({ n, quiz, tried, onTry, once }: { n: number; quiz: Quiz; tried: number[]; onTry: (option: number) => void; once?: boolean }) {
  const { x, l } = useLang(); const solved = tried.includes(quiz.answer); const closed = solved || (once && tried.length > 0);
  return (
    <fieldset data-question={n} data-solved={solved}>
      <legend className="text-lg font-semibold">{l(quiz.q)}</legend>
      <div className="mt-3 grid gap-2">
        {quiz.options.map((o, i) => {
          const right = i === quiz.answer; const shown = tried.includes(i) || (closed && right);
          return (
            <button key={i} type="button" data-option={i} disabled={closed || tried.includes(i)} onClick={() => onTry(i)}
              className={`flex gap-3 rounded-md border px-4 py-3 text-left transition-colors enabled:hover:bg-surface ${shown ? (right ? 'border-ok' : 'border-err') : 'border-line'} ${closed && !shown ? 'text-muted' : ''}`}>
              {shown ? <Mark tone={right ? 'ok' : 'err'} /> : <span aria-hidden="true" className="mt-[0.2em] size-4 shrink-0 rounded-full border border-muted" />}
              <span><span className="font-semibold">{l(o.text)}</span>{shown && <span className="mt-0.5 block text-sm text-muted">{l(o.why)}</span>}</span>
            </button>
          );
        })}
      </div>
      <p role="status" className="mt-2 min-h-5 text-sm">{solved && (!once || tried.length === 1) ? x('Correct.', 'Betul.') : tried.length ? (once ? x('Not correct. The right answer is marked.', 'Tidak betul. Jawapan yang betul ditandakan.') : x('Not correct. Read the reason and try again.', 'Tidak betul. Baca sebabnya dan cuba lagi.')) : ''}</p>
    </fieldset>
  );
}
