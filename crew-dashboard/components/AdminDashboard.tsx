"use client";

import type React from "react";
import { useMemo, useState } from "react";
import {
  DATE_LABELS,
  DEPLOY_DATES,
  ROLES,
  ROLE_LABELS,
  type DeployDate,
  type Role,
} from "@/lib/constants";
import type { CrewRecord } from "@/lib/schema";
import {
  computeDayCoverage,
  computeRoleCoverage,
  filterCrew,
} from "@/lib/coverage";

type Props = {
  crew: CrewRecord[];
};

type RoleFilter = Role | "all";
type DateFilter = DeployDate | "all";

export default function AdminDashboard({ crew }: Props): React.JSX.Element {
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [dateFilter, setDateFilter] = useState<DateFilter>("all");

  const roleCoverage = useMemo(() => computeRoleCoverage(crew), [crew]);
  const dayCoverage = useMemo(() => computeDayCoverage(crew), [crew]);
  const filtered = useMemo(
    () => filterCrew(crew, { role: roleFilter, date: dateFilter }),
    [crew, roleFilter, dateFilter],
  );

  const grouped = useMemo(() => {
    const map = new Map<Role, CrewRecord[]>();
    for (const role of ROLES) map.set(role, []);
    for (const record of filtered) {
      const bucket = map.get(record.preferredRole);
      if (bucket) bucket.push(record);
    }
    return map;
  }, [filtered]);

  const totalGaps = roleCoverage.reduce((n, r) => n + r.gap, 0);
  const dayGaps = dayCoverage.reduce((n, d) => n + d.gap, 0);

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs tracking-[0.4em] uppercase text-fh-textMuted mb-2">
            Ops dashboard
          </p>
          <h1 className="fh-heading text-3xl md:text-4xl">
            Crew coverage · May 12–18
          </h1>
          <p className="mt-2 text-fh-textMuted text-sm">
            {crew.length} registered ·{" "}
            <span
              className={totalGaps > 0 ? "text-fh-accent" : "text-fh-success"}
            >
              {totalGaps} role gaps
            </span>{" "}
            ·{" "}
            <span
              className={dayGaps > 0 ? "text-fh-accent" : "text-fh-success"}
            >
              {dayGaps} day gaps
            </span>
          </p>
        </div>
        <div className="flex gap-2">
          <a href="/api/crew/export" className="fh-btn-ghost text-xs">
            Export CSV
          </a>
        </div>
      </div>

      {/* Role coverage */}
      <section>
        <SectionHeader title="Coverage by role" hint="needed vs. assigned" />
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {roleCoverage.map((rc) => {
            const gap = rc.gap > 0;
            return (
              <div
                key={rc.role}
                className={`fh-card p-4 border-l-2 ${
                  gap ? "border-l-fh-accent" : "border-l-fh-success"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-semibold">
                    {ROLE_LABELS[rc.role]}
                  </span>
                  <span
                    className={`text-[11px] uppercase tracking-wider font-medium ${
                      gap ? "text-fh-accent" : "text-fh-success"
                    }`}
                  >
                    {gap ? `${rc.gap} short` : "staffed"}
                  </span>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-fh-text">
                    {rc.assigned}
                  </span>
                  <span className="text-fh-textMuted text-sm">
                    / {rc.needed}
                  </span>
                </div>
                <div className="mt-3 h-1.5 w-full rounded-full bg-fh-border overflow-hidden">
                  <div
                    className={`h-full ${gap ? "bg-fh-accent" : "bg-fh-success"}`}
                    style={{
                      width: `${Math.min(100, Math.round(rc.ratio * 100))}%`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Day coverage */}
      <section>
        <SectionHeader title="Coverage by day" hint="availability across May 12–18" />
        <div className="fh-card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[10px] uppercase tracking-wider text-fh-textMuted">
                <th className="text-left py-3 pl-5 pr-2 font-medium">Date</th>
                <th className="text-left py-3 px-2 font-medium">Available</th>
                <th className="text-left py-3 px-2 font-medium">Needed</th>
                <th className="text-left py-3 px-2 font-medium">Status</th>
                <th className="text-left py-3 px-2 font-medium w-1/2">
                  Roles present
                </th>
              </tr>
            </thead>
            <tbody>
              {dayCoverage.map((day) => {
                const gap = day.gap > 0;
                const label = DATE_LABELS[day.date];
                return (
                  <tr
                    key={day.date}
                    className="border-t border-fh-border"
                  >
                    <td className="py-3 pl-5 pr-2">
                      <div className="font-semibold">{label.label}</div>
                      <div className="text-[10px] uppercase tracking-wider text-fh-textMuted">
                        {label.day}
                      </div>
                    </td>
                    <td className="py-3 px-2 text-fh-text">{day.assigned}</td>
                    <td className="py-3 px-2 text-fh-textMuted">
                      {day.needed}
                    </td>
                    <td className="py-3 px-2">
                      <span
                        className={`fh-chip ${
                          gap
                            ? "border-fh-accent text-fh-accent bg-fh-accent/10"
                            : "border-fh-success/40 text-fh-success bg-fh-success/5"
                        }`}
                      >
                        {gap ? `${day.gap} short` : "ok"}
                      </span>
                    </td>
                    <td className="py-3 px-2">
                      <div className="flex flex-wrap gap-1.5">
                        {ROLES.map((role) => {
                          const n = day.perRole[role];
                          if (n === 0) return null;
                          return (
                            <span
                              key={role}
                              className="fh-chip"
                              title={`${ROLE_LABELS[role]}: ${n}`}
                            >
                              {ROLE_LABELS[role]} · {n}
                            </span>
                          );
                        })}
                        {Object.values(day.perRole).every((n) => n === 0) && (
                          <span className="text-xs text-fh-textMuted">
                            none
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Filters + roster */}
      <section>
        <SectionHeader title="Roster" hint="grouped by preferred role" />
        <div className="fh-card p-4 mb-4">
          <div className="flex flex-wrap items-center gap-4">
            <Filter label="Role">
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value as RoleFilter)}
                className="fh-input py-1.5 text-sm"
              >
                <option value="all">All roles</option>
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
            </Filter>
            <Filter label="Day">
              <select
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value as DateFilter)}
                className="fh-input py-1.5 text-sm"
              >
                <option value="all">All days</option>
                {DEPLOY_DATES.map((d) => (
                  <option key={d} value={d}>
                    {DATE_LABELS[d].label}
                  </option>
                ))}
              </select>
            </Filter>
            <div className="text-xs text-fh-textMuted ml-auto">
              Showing {filtered.length} of {crew.length}
            </div>
          </div>
        </div>

        {crew.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="space-y-6">
            {ROLES.map((role) => {
              const members = grouped.get(role) ?? [];
              if (members.length === 0 && roleFilter !== "all" && roleFilter !== role)
                return null;
              return (
                <RoleGroup
                  key={role}
                  role={role}
                  members={members}
                />
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

function SectionHeader({
  title,
  hint,
}: {
  title: string;
  hint: string;
}): React.JSX.Element {
  return (
    <div className="flex items-baseline justify-between mb-4">
      <h2 className="fh-heading text-lg">{title}</h2>
      <span className="text-[10px] tracking-widest uppercase text-fh-textMuted">
        {hint}
      </span>
    </div>
  );
}

function Filter({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <label className="flex items-center gap-2">
      <span className="text-[11px] uppercase tracking-widest text-fh-textMuted">
        {label}
      </span>
      {children}
    </label>
  );
}

function RoleGroup({
  role,
  members,
}: {
  role: Role;
  members: CrewRecord[];
}): React.JSX.Element {
  return (
    <div className="fh-card">
      <div className="px-5 py-3 border-b border-fh-border flex items-center justify-between">
        <h3 className="font-semibold">
          {ROLE_LABELS[role]}{" "}
          <span className="text-fh-textMuted font-normal">
            · {members.length}
          </span>
        </h3>
      </div>
      {members.length === 0 ? (
        <div className="px-5 py-6 text-sm text-fh-textMuted">
          No one assigned as preferred role.
        </div>
      ) : (
        <ul>
          {members.map((m) => (
            <CrewRow key={m.id} member={m} />
          ))}
        </ul>
      )}
    </div>
  );
}

function CrewRow({ member }: { member: CrewRecord }): React.JSX.Element {
  const availableDays = DEPLOY_DATES.filter((d) => member.availability[d]);
  return (
    <li className="px-5 py-4 border-t border-fh-border first:border-t-0 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
      <div>
        <div className="flex items-center gap-2">
          <span className="font-medium text-fh-text">{member.name}</span>
          {member.critical && (
            <span className="fh-chip border-fh-accent text-fh-accent bg-fh-accent/10">
              on-call
            </span>
          )}
        </div>
        <div className="text-xs text-fh-textMuted">
          {member.email} · {member.phone}
        </div>
        {member.skills.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-2">
            {member.skills.map((s) => (
              <span key={s} className="fh-chip">
                {s}
              </span>
            ))}
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {member.buildCrew && <span className="fh-chip">build</span>}
        {member.strikeCrew && <span className="fh-chip">strike</span>}
        {member.paradeCrew && <span className="fh-chip">parade</span>}
        <span className="hidden md:inline-block w-px h-4 bg-fh-border mx-1" />
        {availableDays.length === 0 ? (
          <span className="fh-chip border-fh-accent text-fh-accent bg-fh-accent/10">
            no days
          </span>
        ) : (
          availableDays.map((d) => (
            <span key={d} className="fh-chip">
              {DATE_LABELS[d].day}
            </span>
          ))
        )}
      </div>
    </li>
  );
}

function EmptyState(): React.JSX.Element {
  return (
    <div className="fh-card p-10 text-center">
      <p className="text-xs tracking-[0.4em] uppercase text-fh-textMuted mb-2">
        No crew yet
      </p>
      <h3 className="fh-heading text-xl">
        Share the registration link to start filling the roster.
      </h3>
      <p className="text-fh-textMuted mt-2 text-sm">
        POST to <code className="text-fh-text">/api/crew</code> or send crew
        to <code className="text-fh-text">/register</code>.
      </p>
    </div>
  );
}
