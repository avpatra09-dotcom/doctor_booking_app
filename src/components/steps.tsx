import { CheckIcon } from "./icons";

const STEPS = ["Time", "Details", "Done"] as const;

/** "① Time → ② Details → ③ Done" progress bar for the patient flow. */
export function Steps({ current }: { current: 1 | 2 | 3 }) {
  return (
    <nav aria-label="Booking progress" className="mb-6">
      <ol className="flex items-center gap-2">
        {STEPS.map((label, i) => {
          const n = i + 1;
          const done = n < current;
          const active = n === current;
          return (
            <li key={label} className="flex flex-1 items-center gap-2" aria-current={active ? "step" : undefined}>
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-base font-bold ${
                  done
                    ? "bg-blue-700 text-white"
                    : active
                      ? "bg-blue-700 text-white ring-4 ring-blue-200"
                      : "bg-slate-200 text-slate-600"
                }`}
              >
                {done ? <CheckIcon className="h-4 w-4" /> : n}
              </span>
              <span className={`text-base ${active ? "font-semibold text-slate-900" : "text-slate-600"}`}>
                {label}
              </span>
              {n < STEPS.length && <span aria-hidden="true" className="h-0.5 flex-1 rounded bg-slate-200" />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
