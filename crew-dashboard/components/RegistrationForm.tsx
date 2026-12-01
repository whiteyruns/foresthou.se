"use client";

import type React from "react";
import { useMemo, useState } from "react";
import {
  DATE_LABELS,
  DEPLOY_DATES,
  ROLES,
  ROLE_LABELS,
  SKILLS,
  type DeployDate,
  type Role,
  type Skill,
} from "@/lib/constants";
import type { CrewRegistrationInput } from "@/lib/schema";

type FormState = {
  name: string;
  email: string;
  phone: string;
  roles: Role[];
  preferredRole: Role;
  backupRole: Role | "";
  availability: Record<DeployDate, boolean>;
  buildCrew: boolean;
  strikeCrew: boolean;
  paradeCrew: boolean;
  skills: Skill[];
  critical: boolean;
  notes: string;
};

const defaultAvailability = DEPLOY_DATES.reduce<Record<DeployDate, boolean>>(
  (acc, d) => {
    acc[d] = false;
    return acc;
  },
  {
    "2026-05-12": false,
    "2026-05-13": false,
    "2026-05-14": false,
    "2026-05-15": false,
    "2026-05-16": false,
    "2026-05-17": false,
    "2026-05-18": false,
  },
);

const initialState: FormState = {
  name: "",
  email: "",
  phone: "",
  roles: [],
  preferredRole: "support",
  backupRole: "",
  availability: { ...defaultAvailability },
  buildCrew: false,
  strikeCrew: false,
  paradeCrew: false,
  skills: [],
  critical: false,
  notes: "",
};

type SubmitState =
  | { kind: "idle" }
  | { kind: "submitting" }
  | { kind: "success"; name: string }
  | { kind: "error"; message: string };

export default function RegistrationForm(): React.JSX.Element {
  const [form, setForm] = useState<FormState>(initialState);
  const [submit, setSubmit] = useState<SubmitState>({ kind: "idle" });

  const canSubmit = useMemo<boolean>(() => {
    return (
      form.name.trim().length >= 2 &&
      form.email.trim().length > 3 &&
      form.phone.trim().length >= 7 &&
      form.roles.length > 0 &&
      Object.values(form.availability).some(Boolean)
    );
  }, [form]);

  function toggleRole(role: Role): void {
    setForm((f) => ({
      ...f,
      roles: f.roles.includes(role)
        ? f.roles.filter((r) => r !== role)
        : [...f.roles, role],
    }));
  }

  function toggleSkill(skill: Skill): void {
    setForm((f) => ({
      ...f,
      skills: f.skills.includes(skill)
        ? f.skills.filter((s) => s !== skill)
        : [...f.skills, skill],
    }));
  }

  function toggleDate(date: DeployDate): void {
    setForm((f) => ({
      ...f,
      availability: { ...f.availability, [date]: !f.availability[date] },
    }));
  }

  async function handleSubmit(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    if (!canSubmit) return;
    setSubmit({ kind: "submitting" });

    const payload: CrewRegistrationInput = {
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      roles: form.roles,
      preferredRole: form.preferredRole,
      backupRole: form.backupRole === "" ? null : form.backupRole,
      availability: form.availability,
      buildCrew: form.buildCrew,
      strikeCrew: form.strikeCrew,
      paradeCrew: form.paradeCrew,
      skills: form.skills,
      critical: form.critical,
      notes: form.notes.trim() === "" ? null : form.notes.trim(),
    };

    try {
      const res = await fetch("/api/crew", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as
          | { error?: string; issues?: { path: string; message: string }[] }
          | null;
        const msg =
          data?.issues?.[0]?.message ||
          data?.error ||
          `Request failed (${res.status})`;
        setSubmit({ kind: "error", message: msg });
        return;
      }
      const savedName = form.name.trim();
      setSubmit({ kind: "success", name: savedName });
      setForm(initialState);
    } catch (err) {
      setSubmit({
        kind: "error",
        message: err instanceof Error ? err.message : "Network error",
      });
    }
  }

  if (submit.kind === "success") {
    return (
      <div className="fh-card p-8 text-center">
        <p className="text-xs tracking-[0.3em] uppercase text-fh-accent mb-3">
          Confirmed
        </p>
        <h2 className="fh-heading text-2xl mb-2">
          Thanks, {submit.name}. You&apos;re on the list.
        </h2>
        <p className="text-fh-textMuted mb-6">
          We&apos;ll follow up with shift assignments as the schedule firms up.
        </p>
        <button
          type="button"
          onClick={() => setSubmit({ kind: "idle" })}
          className="fh-btn-ghost"
        >
          Register another person
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {/* CONTACT */}
      <section className="fh-card p-6 md:p-8 space-y-5">
        <Header step="01" title="Contact" />
        <div className="grid md:grid-cols-2 gap-5">
          <Field label="Full name">
            <input
              className="fh-input"
              value={form.name}
              autoComplete="name"
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
              placeholder="Jane Doe"
            />
          </Field>
          <Field label="Email">
            <input
              type="email"
              className="fh-input"
              value={form.email}
              autoComplete="email"
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
              placeholder="you@example.com"
            />
          </Field>
          <Field label="Phone">
            <input
              type="tel"
              className="fh-input"
              value={form.phone}
              autoComplete="tel"
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              required
              placeholder="+1 555 867 5309"
            />
          </Field>
          <Field label="Critical / On-call">
            <label className="flex items-center gap-3 h-10 select-none">
              <input
                type="checkbox"
                checked={form.critical}
                onChange={(e) =>
                  setForm({ ...form, critical: e.target.checked })
                }
                className="h-4 w-4 accent-fh-accent"
              />
              <span className="text-sm text-fh-text">
                Reachable 24/7 during deployment
              </span>
            </label>
          </Field>
        </div>
      </section>

      {/* ROLES */}
      <section className="fh-card p-6 md:p-8 space-y-5">
        <Header step="02" title="Roles" />
        <Field label="Roles you can fill (choose all that apply)">
          <div className="flex flex-wrap gap-2">
            {ROLES.map((role) => {
              const active = form.roles.includes(role);
              return (
                <button
                  key={role}
                  type="button"
                  onClick={() => toggleRole(role)}
                  className={`fh-chip ${active ? "fh-chip-active" : ""}`}
                  aria-pressed={active}
                >
                  {ROLE_LABELS[role]}
                </button>
              );
            })}
          </div>
        </Field>

        <div className="grid md:grid-cols-2 gap-5">
          <Field label="Preferred role">
            <select
              className="fh-input"
              value={form.preferredRole}
              onChange={(e) =>
                setForm({ ...form, preferredRole: e.target.value as Role })
              }
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Backup role (optional)">
            <select
              className="fh-input"
              value={form.backupRole}
              onChange={(e) =>
                setForm({
                  ...form,
                  backupRole: e.target.value as Role | "",
                })
              }
            >
              <option value="">— none —</option>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </section>

      {/* CREWS */}
      <section className="fh-card p-6 md:p-8 space-y-5">
        <Header step="03" title="Crew memberships" />
        <div className="grid md:grid-cols-3 gap-3">
          <Toggle
            label="Build crew"
            description="Load-in, assembly, rigging"
            value={form.buildCrew}
            onChange={(v) => setForm({ ...form, buildCrew: v })}
          />
          <Toggle
            label="Strike crew"
            description="Tear-down, load-out"
            value={form.strikeCrew}
            onChange={(v) => setForm({ ...form, strikeCrew: v })}
          />
          <Toggle
            label="Parade crew"
            description="Mobile runs and processions"
            value={form.paradeCrew}
            onChange={(v) => setForm({ ...form, paradeCrew: v })}
          />
        </div>
      </section>

      {/* AVAILABILITY */}
      <section className="fh-card p-6 md:p-8 space-y-5">
        <Header step="04" title="Availability · May 12–18" />
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
          {DEPLOY_DATES.map((d) => {
            const active = form.availability[d];
            const label = DATE_LABELS[d];
            return (
              <button
                key={d}
                type="button"
                onClick={() => toggleDate(d)}
                aria-pressed={active}
                className={`rounded-md border px-3 py-3 text-left transition
                  ${
                    active
                      ? "bg-fh-accent/10 border-fh-accent text-fh-text"
                      : "bg-fh-cardAlt border-fh-border text-fh-textMuted hover:text-fh-text"
                  }`}
              >
                <div className="text-[10px] tracking-widest uppercase">
                  {label.day}
                </div>
                <div className="text-sm font-semibold">{label.label}</div>
                <div
                  className={`mt-2 text-[10px] uppercase tracking-wider ${active ? "text-fh-accent" : "text-fh-textMuted"}`}
                >
                  {active ? "available" : "tap to add"}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* SKILLS */}
      <section className="fh-card p-6 md:p-8 space-y-5">
        <Header step="05" title="Skill tags" />
        <Field label="Certifications & hard skills">
          <div className="flex flex-wrap gap-2">
            {SKILLS.map((skill) => {
              const active = form.skills.includes(skill);
              return (
                <button
                  key={skill}
                  type="button"
                  onClick={() => toggleSkill(skill)}
                  className={`fh-chip ${active ? "fh-chip-active" : ""}`}
                  aria-pressed={active}
                >
                  {skill}
                </button>
              );
            })}
          </div>
        </Field>
        <Field label="Notes (optional)">
          <textarea
            className="fh-input min-h-[96px]"
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            placeholder="Anything we should know — dietary, arrival time, gear you'll bring…"
          />
        </Field>
      </section>

      {/* SUBMIT */}
      <div className="flex items-center justify-between gap-4">
        <p className="text-xs text-fh-textMuted">
          {submit.kind === "error" ? (
            <span className="text-fh-accent">{submit.message}</span>
          ) : (
            <>By submitting you agree to receive crew comms for this event.</>
          )}
        </p>
        <button
          type="submit"
          disabled={!canSubmit || submit.kind === "submitting"}
          className="fh-btn-primary"
        >
          {submit.kind === "submitting" ? "Submitting…" : "Register"}
        </button>
      </div>
    </form>
  );
}

function Header({ step, title }: { step: string; title: string }): React.JSX.Element {
  return (
    <div className="flex items-baseline justify-between">
      <h2 className="fh-heading text-lg">{title}</h2>
      <span className="text-[10px] tracking-[0.4em] uppercase text-fh-textMuted">
        {step}
      </span>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <label className="block">
      <span className="fh-label">{label}</span>
      {children}
    </label>
  );
}

function Toggle({
  label,
  description,
  value,
  onChange,
}: {
  label: string;
  description: string;
  value: boolean;
  onChange: (v: boolean) => void;
}): React.JSX.Element {
  return (
    <button
      type="button"
      onClick={() => onChange(!value)}
      aria-pressed={value}
      className={`text-left rounded-md border px-4 py-3 transition
        ${
          value
            ? "bg-fh-accent/10 border-fh-accent"
            : "bg-fh-cardAlt border-fh-border hover:border-fh-textMuted"
        }`}
    >
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-fh-text">{label}</span>
        <span
          className={`h-4 w-4 rounded-full border ${
            value
              ? "bg-fh-accent border-fh-accent"
              : "border-fh-textMuted"
          }`}
        />
      </div>
      <p className="text-xs text-fh-textMuted mt-1">{description}</p>
    </button>
  );
}
