"use client";

import Reveal from "./Reveal";
import DeviceShowcase from "./DeviceShowcase";
import { useLanguage } from "./LanguageProvider";
import { siteContent } from "@/lib/content";
import type { ProjectItem } from "@/lib/types";

const defaultCtaLabel = { ka: "პროექტის ნახვა", en: "View Project" };

function ArrowOut({ className = "" }: { className?: string }) {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none" className={className}>
      <path d="M5 11l6-6M6 5h5v5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function StatusBadge({ project }: { project: ProjectItem }) {
  const { t } = useLanguage();
  if (!project.status) return null;
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent-soft px-3 py-1 text-[11px] tracking-[0.04em] text-accent">
      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
      {t(project.status)}
    </span>
  );
}

/** Large editorial row for the flagship projects. */
function FeaturedProject({ project, index }: { project: ProjectItem; index: number }) {
  const { t } = useLanguage();
  const flipped = index % 2 === 1;

  return (
    <article className="grid items-center gap-10 md:grid-cols-12 md:gap-14">
      <div className={`md:col-span-7 ${flipped ? "md:order-2 md:col-start-6" : ""}`}>
        {project.image ? <DeviceShowcase images={project.image} name={project.name} /> : null}
      </div>

      <div className={`md:col-span-5 ${flipped ? "md:order-1 md:col-start-1 md:row-start-1" : ""}`}>
        <div className="flex items-center gap-4">
          <span className="font-display text-[12px] tabular-nums text-subtle">{String(index + 1).padStart(2, "0")}</span>
          <StatusBadge project={project} />
        </div>

        <h3 className="mt-3 font-display text-3xl font-medium tracking-tight text-fg md:text-4xl">{project.name}</h3>
        <p className="mt-2 text-[14px] font-medium text-accent">{t(project.eyebrow)}</p>
        <p className="mt-5 whitespace-pre-line text-[15px] leading-[1.75] text-muted">{t(project.description)}</p>

        {(project.challenge || project.approach) && (
          <dl className="mt-6 space-y-4 border-t border-line pt-6">
            {project.challenge && (
              <div>
                <dt className="text-[11px] font-medium tracking-[0.1em] text-subtle">{t({ ka: "გამოწვევა", en: "Challenge" })}</dt>
                <dd className="mt-1.5 text-[13px] leading-relaxed text-muted">{t(project.challenge)}</dd>
              </div>
            )}
            {project.approach && (
              <div>
                <dt className="text-[11px] font-medium tracking-[0.1em] text-subtle">{t({ ka: "მიდგომა", en: "Approach" })}</dt>
                <dd className="mt-1.5 text-[13px] leading-relaxed text-muted">{t(project.approach)}</dd>
              </div>
            )}
          </dl>
        )}

        {project.tags.length > 0 && (
          <ul className="mt-6 flex flex-wrap gap-2">
            {project.tags.map((tag) => (
              <li key={tag} className="rounded-full border border-line px-3 py-1 text-[11px] text-subtle">{tag}</li>
            ))}
          </ul>
        )}

        {project.link && (
          <a
            href={project.link}
            target="_blank"
            rel="noopener noreferrer"
            className="group mt-8 inline-flex items-center gap-2.5 rounded-full border border-line-strong px-6 py-3 text-[13px] font-medium text-fg transition-colors hover:border-accent hover:text-accent"
          >
            {t(project.ctaLabel ?? defaultCtaLabel)}
            <ArrowOut className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </a>
        )}
      </div>
    </article>
  );
}

/** Compact card for the rest of the portfolio — full detail opens on demand. */
function ProjectCard({ project, index }: { project: ProjectItem; index: number }) {
  const { t } = useLanguage();
  const img = project.image;

  return (
    <article className="card-premium group flex h-full flex-col overflow-hidden">
      {img && (
        <div className="relative aspect-[16/10] overflow-hidden border-b border-line bg-black">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={img.desktop}
            alt={`${project.name} — desktop`}
            loading="lazy"
            className="h-full w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.04]"
          />
          <div aria-hidden className="absolute inset-0 bg-linear-to-t from-black/50 via-transparent to-transparent" />
        </div>
      )}

      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-center justify-between gap-3">
          <span className="font-display text-[12px] tabular-nums text-subtle">{String(index + 1).padStart(2, "0")}</span>
          <StatusBadge project={project} />
        </div>
        <h3 className="mt-2 font-display text-xl font-medium tracking-tight text-fg md:text-2xl">{project.name}</h3>
        <p className="mt-1.5 text-[13px] font-medium text-accent">{t(project.eyebrow)}</p>
        <p className="mt-3 line-clamp-4 whitespace-pre-line text-[14px] leading-relaxed text-muted">{t(project.description)}</p>

        {(project.challenge || project.approach) && (
          <details className="faq mt-4 border-t border-line pt-4">
            <summary className="flex items-center justify-between text-[12px] tracking-[0.06em] text-subtle transition-colors hover:text-fg">
              {t({ ka: "ვრცლად", en: "Read more" })}
              <span className="faq-plus text-base leading-none">+</span>
            </summary>
            <dl className="mt-4 space-y-3">
              {project.challenge && (
                <div>
                  <dt className="text-[11px] font-medium tracking-[0.1em] text-subtle">{t({ ka: "გამოწვევა", en: "Challenge" })}</dt>
                  <dd className="mt-1 text-[13px] leading-relaxed text-muted">{t(project.challenge)}</dd>
                </div>
              )}
              {project.approach && (
                <div>
                  <dt className="text-[11px] font-medium tracking-[0.1em] text-subtle">{t({ ka: "მიდგომა", en: "Approach" })}</dt>
                  <dd className="mt-1 text-[13px] leading-relaxed text-muted">{t(project.approach)}</dd>
                </div>
              )}
            </dl>
          </details>
        )}

        <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-6">
          <p className="text-[11px] tracking-[0.02em] text-subtle">{project.tags.slice(0, 2).join(" · ")}</p>
          {project.link && (
            <a
              href={project.link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-[13px] font-medium text-fg transition-colors hover:text-accent"
            >
              {t(project.ctaLabel ?? defaultCtaLabel)}
              <ArrowOut />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

const FEATURED = 3;

export default function Projects() {
  const { t } = useLanguage();
  const projects = siteContent.projects;
  const featured = projects.items.slice(0, FEATURED);
  const rest = projects.items.slice(FEATURED);

  return (
    <section id="projects" className="px-6 py-24 md:py-32">
      <div className="mx-auto max-w-6xl">
        <Reveal>
          <p className="text-[12px] font-medium tracking-[0.12em] text-muted">{t(projects.title)}</p>
          <h2 className="mt-4 max-w-2xl font-display text-3xl font-medium leading-tight text-fg md:text-5xl">
            {t({ ka: "პროექტები, რომლებიც უკვე მუშაობს.", en: "Projects that are already at work." })}
          </h2>
        </Reveal>

        <div className="mt-20 space-y-28 md:space-y-36">
          {featured.map((project, i) => (
            <Reveal key={project.name}>
              <FeaturedProject project={project} index={i} />
            </Reveal>
          ))}
        </div>

        {rest.length > 0 && (
          <>
            <Reveal>
              <div className="mt-28 flex items-center gap-5 md:mt-36">
                <h3 className="font-display text-xl font-medium text-fg md:text-2xl">
                  {t({ ka: "სხვა პროექტები", en: "More projects" })}
                </h3>
                <span className="h-px flex-1 bg-line" />
              </div>
            </Reveal>
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {rest.map((project, i) => (
                <Reveal key={project.name} delay={(i % 3) * 70}>
                  <ProjectCard project={project} index={FEATURED + i} />
                </Reveal>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
