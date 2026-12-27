import type { Student, Teacher } from "@/lib/db/types";
import { formatDate, fullName } from "@/lib/format";
import { hue } from "@/lib/hue";
import Link from "next/link";
import Avatar from "./Avatar";

/** Detail page for a student or teacher. */
function PersonPage({
  person,
  subtitle,
  action,
  figures,
  links,
  children,
}: {
  person: Student | Teacher;
  subtitle: string;
  action?: React.ReactNode;
  figures: { value: string; label: string }[];
  links: { label: string; href: string }[];
  children: React.ReactNode;
}) {
  const details = [
    ["Email", person.email],
    ["Phone", person.phone],
    ["Address", person.address],
    ["Birthday", formatDate(person.birthday)],
    ["Blood type", person.bloodType],
  ];
  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-6 lg:px-8">
      <div className="flex flex-wrap items-center gap-5">
        <Avatar person={person} large />
        <div className="min-w-0">
          <h1 className="text-3xl [overflow-wrap:anywhere]">{fullName(person)}</h1>
          <p className="mt-1">{subtitle}</p>
        </div>
        {action}
      </div>

      <dl className="mt-6 grid gap-4 sm:grid-cols-3">
        {figures.map((f, i) => (
          <div key={f.label} className={`${hue(i)} tile flex flex-col-reverse justify-end rounded-panel bg-tint px-5 py-4 text-on-tint`}>
            <dt>{f.label}</dt>
            <dd className="font-display text-3xl font-semibold tabular-nums">{f.value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-5 lg:col-span-2">{children}</div>
        <div className="flex flex-col gap-5">
          <section className="panel">
            <h2 className="text-lg">Details</h2>
            <dl className="mt-3 divide-y divide-line">
              {details.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4 py-2">
                  <dt className="text-muted">{label}</dt>
                  <dd className="min-w-0 break-words text-right">{value || "–"}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section className="panel">
            <h2 className="text-lg">See also</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {links.map((l) => (
                <Link key={l.href} href={l.href} className="btn-quiet">
                  {l.label}
                </Link>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

export default PersonPage;
