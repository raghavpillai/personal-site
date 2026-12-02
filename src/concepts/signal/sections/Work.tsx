import type { CSSProperties, ReactNode } from "react";
import { JOBS, type Job } from "../../../data/profile";
import { ArrowIcon } from "../../../shared/icons";
import { BrandMark } from "../Brand";
import { Section } from "./Section";

// Where I've worked, newest first: logo tiles strung on a dashed thread. Under each role
// goes the team I was on and what I worked on there.

/** "2023–26", "2022" or "2026–now" (the phone's short form of the dates). */
function years(job: Job) {
  const a = job.start.slice(-4);
  const b = job.end.slice(-4);
  if (!/^\d{4}$/.test(b)) return `${a}–now`;
  return a === b ? a : `${a}–${b.slice(-2)}`;
}

function Mark({ job }: { job: Job }) {
  return (
    <span className="job-mark">
      {job.mark ? (
        <BrandMark name={job.mark} />
      ) : (
        <span aria-hidden="true" className="brand-mark brand-letter">
          {job.company[0]}
        </span>
      )}
    </span>
  );
}

/** A job's row: a link when there is somewhere to go. */
function Entry({ children, job }: { children: ReactNode; job: Job }) {
  if (!job.href) return <div className="job-link job-plain">{children}</div>;
  return (
    <a className="job-link" href={job.href} rel="noopener noreferrer" target="_blank">
      {children}
    </a>
  );
}

export function Work() {
  return (
    <Section id="work" title="Work">
      <ol className="jobs">
        {JOBS.map((job, index) => (
          <li className="job reveal" key={job.company} style={{ "--i": index } as CSSProperties}>
            <Entry job={job}>
              <Mark job={job} />
              <span className="job-main">
                <span className="job-title">
                  <span className="job-company">{job.company}</span>
                  <span className="job-role">{job.role}</span>
                  {job.href && <ArrowIcon />}
                </span>
                <span className="job-detail">
                  {job.team && (
                    <>
                      <span className="job-team">{job.team}</span>
                      <span aria-hidden="true" className="dot">
                        ·
                      </span>
                    </>
                  )}
                  {job.work}
                </span>
              </span>
              <span className="job-dates">
                <span className="job-dates-full">
                  {job.start} – {job.end}
                </span>
                <span className="job-dates-short">{years(job)}</span>
              </span>
            </Entry>
          </li>
        ))}
      </ol>
    </Section>
  );
}
