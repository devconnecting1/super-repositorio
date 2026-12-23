import { projects } from "@/config/projects";

import SectionHeader from "./section-header";

export default function ProjectsSection() {
  if (projects.length === 0) return null;

  return (
    <section id="projects" className="text-[15px] leading-5 text-neutral-800">
      <SectionHeader title="Algumas coisas que eu fiz" />
      <ul className="space-y-3">
        {projects.map(({ title, description, href, status }) => (
          <li
            key={title}
            className="relative isolate grid grid-cols-[1fr_auto] items-center gap-x-3 before:absolute before:-inset-x-3 before:-inset-y-1.5 before:-z-10 before:rounded-lg before:motion-safe:transition-colors hover:before:bg-black/2"
          >
            <span className="inline-flex items-center gap-2 justify-self-start">
              {href ? (
                <a
                  href={href}
                  className="hover:text-black after:absolute after:-inset-x-3 after:-inset-y-1.5 after:rounded-lg focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-current"
                  target="_blank"
                  rel="noopener"
                >
                  {title}
                </a>
              ) : (
                title
              )}
              {status && (
                <span className="rounded-sm bg-[#4355ee]/3 px-1.25 text-[11px] leading-4 font-medium text-[#4355ee] inset-ring inset-ring-[#4355ee]/23">
                  {status}
                </span>
              )}
            </span>
            <p className="col-span-full text-sm leading-5 text-pretty text-neutral-500">{description}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
