"use client";

import { useState, useEffect } from "react";
import { Deadline, DeadlineInput, DEFAULT_CATEGORIES } from "@/lib/types";
import { RECURRING_LABELS } from "@/lib/recurring";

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
  const draftIsCustomCat = !!draft && !(DEFAULT_CATEGORIES as readonly string[]).includes(draft.category);
  const [showCustomCat, setShowCustomCat] = useState(draftIsCustomCat);
  const [customCat, setCustomCat] = useState(draftIsCustomCat && draft ? draft.category : "");
  const [errors, setErrors] = useState<{ title?: string; dueDate?: string; customCat?: string }>({});

  const [form, setForm] = useState({
    title: draft?.title ?? "",
    category: draft && !draftIsCustomCat ? draft.category : "Personal",
    dueDate: draft?.dueDate ?? defaultDueDatetime(),
    notes: draft?.notes ?? "",
    isComplete: false,
    recurring: (draft?.recurring ?? "none") as DeadlineInput["recurring"],
    reminderDaysBefore: draft?.reminderDaysBefore ?? 1,
  });

  // Populate when editing
  useEffect(() => {
    if (!deadline) return;
    const isCustom = !(DEFAULT_CATEGORIES as readonly string[]).includes(deadline.category);
    setForm({
      title: deadline.title,
      category: isCustom ? "Personal" : deadline.category,
      dueDate: toDatetimeLocal(deadline.dueDate),
      notes: deadline.notes ?? "",
      isComplete: deadline.isComplete,
      recurring: deadline.recurring,
      reminderDaysBefore: deadline.reminderDaysBefore,
    });
    if (isCustom) {
      setShowCustomCat(true);
      setCustomCat(deadline.category);
    }
  }, [deadline]);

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
    "w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent transition-colors";
  const labelCls =
    "block text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-1.5";

  // Build category select options — default cats + any custom cats already in use
  const extraCats = categories.filter(
    (c) => !(DEFAULT_CATEGORIES as readonly string[]).includes(c)
  );
  const catOptions = [...DEFAULT_CATEGORIES, ...extraCats];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-2xl shadow-2xl flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={isEdit ? "Edit deadline" : "Add deadline"}
      >
        {/* Modal header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex-shrink-0">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            {isEdit ? "Edit Deadline" : "New Deadline"}
          </h2>
          <button
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Form body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto flex-1">
          {/* Title */}
          <div>
            <label className={labelCls} htmlFor="title">
              Title *
            </label>
            <input
              id="title"
              type="text"
              value={form.title}
              onChange={(e) => set("title", e.target.value)}
              className={`${inputCls} ${errors.title ? "border-red-400 focus:ring-red-400" : ""}`}
              placeholder="e.g. Pay rent, Submit report..."
              autoFocus
            />
            {errors.title && <p className="text-xs text-red-500 mt-1">{errors.title}</p>}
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
                className={`${inputCls} mt-2 ${errors.customCat ? "border-red-400 focus:ring-red-400" : ""}`}
                placeholder="Enter category name"
                autoFocus
              />
            )}
            {errors.customCat && <p className="text-xs text-red-500 mt-1">{errors.customCat}</p>}
          </div>

          {/* Due date */}
          <div>
            <label className={labelCls} htmlFor="dueDate">
              Due Date & Time *
            </label>
            <input
              id="dueDate"
              type="datetime-local"
              value={form.dueDate}
              onChange={(e) => set("dueDate", e.target.value)}
              className={`${inputCls} ${errors.dueDate ? "border-red-400 focus:ring-red-400" : ""}`}
            />
            {errors.dueDate && <p className="text-xs text-red-500 mt-1">{errors.dueDate}</p>}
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
              Notes (optional)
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
          <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="text-sm text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-2 bg-violet-600 hover:bg-violet-700 active:bg-violet-800 disabled:opacity-50 text-white text-xs font-bold px-5 py-2.5 rounded-xl transition-colors"
            >
              {submitting ? (
                <>
                  <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Saving…
                </>
              ) : isEdit ? (
                "Save Changes"
              ) : (
                "Add Deadline"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
