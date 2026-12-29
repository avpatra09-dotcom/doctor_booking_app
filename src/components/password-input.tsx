"use client";

import { useState } from "react";

/** Big password box with a Show/Hide button (works as a plain password box without JS). */
export function PasswordInput({
  id,
  name,
  label,
  autoComplete,
  minLength,
  describedBy,
}: {
  id: string;
  name: string;
  label: string;
  autoComplete: "current-password" | "new-password";
  minLength?: number;
  describedBy?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="block font-semibold">
        {label}
      </label>
      <div className="mt-2 flex gap-2">
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          required
          minLength={minLength}
          autoComplete={autoComplete}
          aria-describedby={describedBy}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          className="block min-h-14 w-full min-w-0 rounded-xl border-2 border-slate-300 bg-white px-4 text-lg focus:border-blue-700"
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-controls={id}
          aria-pressed={visible}
          className="min-h-14 min-w-16 shrink-0 rounded-xl border-2 border-slate-300 bg-white px-3 font-semibold text-slate-900 active:bg-slate-100"
        >
          {visible ? "Hide" : "Show"}
        </button>
      </div>
    </div>
  );
}
