import { useState } from 'react';
import { CircleCheck, CircleX } from 'lucide-react';
import { api, useApi } from '../lib/api.js';
import { EntityLink } from './ui.jsx';

function Question({ q }) {
  const [res, setRes] = useState(null);
  const [choice, setChoice] = useState(null);
  async function pick(i) {
    if (res) return;
    setChoice(i);
    setRes(await api(`/me/quiz/${q.id}`, { method: 'POST', body: { choice: i } }));
  }
  return (
    <div className="card p-4">
      <div className="text-[11px] uppercase tracking-wider text-ink-500">{q.topic}</div>
      <div className="font-medium mt-0.5">{q.question}</div>
      <div className="grid sm:grid-cols-2 gap-2 mt-3">
        {q.options.map((o, i) => {
          const correct = res && i === res.answer_index;
          const wrong = res && i === choice && !res.correct;
          return (
            <button
              key={i}
              onClick={() => pick(i)}
              disabled={!!res}
              className={`text-left text-sm rounded-lg border px-3 py-2 transition-colors ${correct ? 'border-emerald-500/50 bg-emerald-500/10' : wrong ? 'border-rose-500/50 bg-rose-500/10' : 'border-black/[0.09] hover:bg-black/[0.03]'}`}
            >
              {o}
            </button>
          );
        })}
      </div>
      {res && (
        <div className={`mt-3 text-sm flex gap-2 ${res.correct ? 'text-emerald-700' : 'text-rose-700'}`}>
          {res.correct ? <CircleCheck className="size-4 shrink-0 mt-0.5" /> : <CircleX className="size-4 shrink-0 mt-0.5" />}
          <span>
            {res.correct ? 'Correct. ' : 'Not quite. '}
            <span className="text-ink-300">{res.explanation}</span>
            {q.entity_id && (
              <>
                {' '}
                <EntityLink id={q.entity_id} name="Read more" />
              </>
            )}
          </span>
        </div>
      )}
    </div>
  );
}

export default function Quiz({ topic, limit = 20 }) {
  const { data } = useApi(`/quizzes${topic ? `?topic=${encodeURIComponent(topic)}` : ''}`);
  if (!data?.length) return null;
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {data.slice(0, limit).map((q) => (
        <Question key={q.id} q={q} />
      ))}
    </div>
  );
}
