"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import Icon, { type IconName } from "./Icon";

type Group = {
  title: string;
  links: { label: string; href: string; icon: IconName }[];
};

/** A sidebar on large screens; one row that scrolls sideways on small ones. */
function NavLinks({ groups }: { groups: Group[] }) {
  const pathname = usePathname();
  const nav = useRef<HTMLElement>(null);

  // Keep the current page in view when the row scrolls sideways.
  useEffect(() => {
    const active = nav.current?.querySelector<HTMLElement>("[aria-current]");
    if (active) nav.current!.scrollLeft = active.offsetLeft - 16;
  }, [pathname]);

  return (
    <nav
      ref={nav}
      aria-label="Main"
      className="relative -mx-4 flex gap-1 overflow-x-auto px-4 pb-2 lg:mx-0 lg:flex-col lg:gap-5 lg:overflow-visible lg:p-0"
    >
      {groups.map((group) => (
        <div key={group.title}>
          {group.title && (
            <p className="mb-1 hidden px-3 text-sm text-muted lg:block">{group.title}</p>
          )}
          <ul className="flex gap-1 lg:flex-col lg:gap-0.5">
            {group.links.map(({ label, href, icon }) => {
              const active = pathname === href || pathname.startsWith(`${href}/`);
              return (
                <li key={href} className="flex-none">
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-11 items-center gap-3 rounded-control px-3 transition lg:min-h-10 ${
                      active ? "bg-soft font-semibold text-soft-ink" : "font-medium hover:bg-raised lg:hover:translate-x-1"
                    }`}
                  >
                    <span className="hidden lg:block">
                      <Icon name={icon} />
                    </span>
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export default NavLinks;
