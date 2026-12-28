"use client";

import { useState, useEffect } from "react";
import { Deadline, DeadlineInput, DEFAULT_CATEGORIES } from "@/lib/types";
import { RECURRING_LABELS } from "@/lib/recurring";
import { IconClose, IconSparkle } from "./icons";

interface Props {
  deadline: Deadline | null; // null = add mode
  draft?: {
    title: string; category: string; dueDate: string; notes: string;
    recurring: DeadlineInput["recurring"]; reminderDaysBefore: number;
  } | null; // optional prefill for add mode (e.g. from Quick add)
  categories: string[];
  onSubmit: (input: DeadlineInput) => Promise<void>;
  onClose: () => void;
}

function toDatetimeLocal(iso: string): string {
  const d = new Date(iso);
  const p = (n: number) => n.toString().padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

function defaultDueDatetime(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(9, 0, 0, 0);
  const p = (n: number) => n.toString().padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T09:00`;
}

const REMINDER_OPTIONS = [
  { value: 0, label: "No reminder" },
  { value: 1, label: "1 day before" },
  { value: 3, label: "3 days before" },
  { value: 7, label: "1 week before" },
];

export default function DeadlineForm({ deadline, draft = null, categories, onSubmit, onClose }: Props) {
  const isEdit = deadline !== null;
  const [submitting, setSubmitting] = useState(false);
  // The form starts from the deadline being edited, else from a Quick add draft, else from defaults. The page gives
  // each of those its own `key`, so a different deadline always mounts a fresh form (no syncing effect needed).
  const initial = deadline
    ? { title: deadline.title, category: deadline.category, dueDate: toDatetimeLocal(deadline.dueDate), notes: deadline.notes ?? "", isComplete: deadline.isComplete, recurring: deadline.recurring, reminderDaysBefore: deadline.reminderDaysBefore }
    : { title: draft?.title ?? "", category: draft?.category ?? "Personal", dueDate: draft?.dueDate ?? defaultDueDatetime(), notes: draft?.notes ?? "", isComplete: false, recurring: (draft?.recurring ?? "none") as DeadlineInput["recurring"], reminderDaysBefore: draft?.reminderDaysBefore ?? 1 };
  const initialIsCustomCat = !(DEFAULT_CATEGORIES as readonly string[]).includes(initial.category);
  const [showCustomCat, setShowCustomCat] = useState(initialIsCustomCat);
  const [customCat, setCustomCat] = useState(initialIsCustomCat ? initial.category : "");
  const [errors, setErrors] = useState<{ title?: string; dueDate?: string; customCat?: string }>({});

  const [form, setForm] = useState({ ...initial, category: initialIsCustomCat ? "Personal" : initial.category });

  function set<K extends keyof typeof form>(key: K, val: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: val }));
    if (key in errors) setErrors((e) => ({ ...e, [key]: undefined }));
  }

  function validate(): boolean {
    const e: typeof errors = {};
    if (!form.title.trim()) e.title = "Title is required";
    if (!form.dueDate) e.dueDate = "Due date is required";
    if (showCustomCat && !customCat.trim()) e.customCat = "Category name is required";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    if (!validate() || submitting) return;
    setSubmitting(true);
    try {
      const finalCat = showCustomCat ? customCat.trim() : form.category;
      await onSubmit({
        title: form.title.trim(),
        category: finalCat,
        dueDate: new Date(form.dueDate).toISOString(),
        notes: form.notes.trim() || undefined,
        isComplete: form.isComplete,
        recurring: form.recurring,
        reminderDaysBefore: form.reminderDaysBefore,
      });
    } finally {
      setSubmitting(false);
    }
  }

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const inputCls =
    "w-full min-h-11 rounded-xl border border-line-strong bg-surface-solid px-3.5 py-2.5 text-[15px] text-ink placeholder:text-ink-3";
  const labelCls = "mb-1.5 block text-xs font-bold text-ink-2";
  const errCls = "mt-1.5 text-xs font-semibold";
  const errStyle = { color: "#b3470a" } as const;
  const errBorder = "!border-[#b3470a]";

  // Build category select options — default cats + any custom cats already in use
  const extraCats = categories.filter(
    (c) => !(DEFAULT_CATEGORIES as readonly string[]).includes(c)
  );
  const catOptions = [...DEFAULT_CATEGORIES, ...extraCats];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="pop flex max-h-[92vh] w-full max-w-lg flex-col rounded-t-3xl border border-line bg-surface-solid shadow-[var(--shadow-3)] sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={isEdit ? "Edit deadline" : "Add deadline"}
      >
        {/* Modal header */}
        <div className="flex flex-shrink-0 items-center justify-between border-b border-line px-5 py-4 sm:px-6">
          <h2 className="text-lg font-extrabold text-ink">{isEdit ? "Edit deadline" : "New deadline"}</h2>
          <button onClick={onClose} aria-label="Close" className="icon-btn -mr-2"><IconClose /></button>
        </div>

        {draft && !isEdit && (
          <div className="mx-5 mt-4 rounded-2xl border border-line bg-surface-2 p-3 sm:mx-6" aria-label="What Claude understood">
            <p className="flex items-center gap-1.5 text-xs font-extrabold text-ink-2">
              <IconSparkle className="h-3.5 w-3.5 text-[color:var(--brand)]" /> Claude understood — check it, then save
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <span className="chip">{draft.category}</span>
              <span className="chip">{new Date(draft.dueDate).toLocaleString([], { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</span>
              {draft.recurring !== "none" && <span className="chip">{RECURRING_LABELS[draft.recurring]}</span>}
              {draft.reminderDaysBefore > 0 && <span className="chip">Reminder {draft.reminderDaysBefore}d before</span>}
            </div>
          </div>
        )}

        {/* Form body */}
        <form onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
          {/* Title */}
          <div>
            <label className={labelCls} htmlFor="title">
              Title
            </label>
            <input
              id="title"
              type="text"
              value={form.title}
              onChange={(e) => set("title", e.target.value)}
              className={`${inputCls} ${errors.title ? errBorder : ""}`}
              placeholder="e.g. Pay rent, Submit report…"
              autoFocus
            />
            {errors.title && <p className={errCls} style={errStyle} role="alert">{errors.title}</p>}
          </div>

          {/* Category */}
          <div>
            <label className={labelCls} htmlFor="category">
              Category
            </label>
            <select
              id="category"
              value={showCustomCat ? "__custom__" : form.category}
              onChange={(e) => {
                if (e.target.value === "__custom__") {
                  setShowCustomCat(true);
                } else {
                  setShowCustomCat(false);
                  set("category", e.target.value);
                }
              }}
              className={inputCls}
            >
              {catOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
              <option value="__custom__">Custom…</option>
            </select>
            {showCustomCat && (
              <input
                type="text"
                value={customCat}
                onChange={(e) => { setCustomCat(e.target.value); setErrors((er) => ({ ...er, customCat: undefined })); }}
                className={`${inputCls} mt-2 ${errors.customCat ? errBorder : ""}`}
                placeholder="Enter category name"
                autoFocus
              />
            )}
            {errors.customCat && <p className={errCls} style={errStyle} role="alert">{errors.customCat}</p>}
          </div>

          {/* Due date */}
          <div>
            <label className={labelCls} htmlFor="dueDate">
              Due date &amp; time
            </label>
            <input
              id="dueDate"
              type="datetime-local"
              value={form.dueDate}
              onChange={(e) => set("dueDate", e.target.value)}
              className={`${inputCls} ${errors.dueDate ? errBorder : ""}`}
            />
            {errors.dueDate && <p className={errCls} style={errStyle} role="alert">{errors.dueDate}</p>}
          </div>

          {/* Recurring + Reminder */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls} htmlFor="recurring">
                Repeat
              </label>
              <select
                id="recurring"
                value={form.recurring}
                onChange={(e) => set("recurring", e.target.value as DeadlineInput["recurring"])}
                className={inputCls}
              >
                {(Object.entries(RECURRING_LABELS) as [DeadlineInput["recurring"], string][]).map(
                  ([val, label]) => (
                    <option key={val} value={val}>
                      {label}
                    </option>
                  )
                )}
              </select>
            </div>
            <div>
              <label className={labelCls} htmlFor="reminder">
                Reminder
              </label>
              <select
                id="reminder"
                value={form.reminderDaysBefore}
                onChange={(e) => set("reminderDaysBefore", Number(e.target.value))}
                className={inputCls}
              >
                {REMINDER_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className={labelCls} htmlFor="notes">
              Notes <span className="font-medium text-ink-3">(optional)</span>
            </label>
            <textarea
              id="notes"
              value={form.notes}
              onChange={(e) => set("notes", e.target.value)}
              className={`${inputCls} resize-none`}
              rows={3}
              placeholder="Any additional details…"
            />
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
            <button type="button" onClick={onClose} className="btn btn-ghost">Cancel</button>
            <button type="submit" disabled={submitting} className="btn btn-primary min-w-36">
              {submitting ? "Saving…" : isEdit ? "Save changes" : "Add deadline"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
