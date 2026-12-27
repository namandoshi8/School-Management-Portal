import type { Role } from "@/lib/db/types";

export const ROLE_HUE: Record<Role, string> = {
  student: "hue-1",
  teacher: "hue-3",
  parent: "hue-2",
  admin: "hue-4",
};

const INK = "#1b2553";

/** A small portrait for each role. */
function RoleArt({ role, className = "" }: { role: Role; className?: string }) {
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true" className={`${ROLE_HUE[role]} shrink-0 ${className}`}>
      <defs>
        <clipPath id={`art-${role}`}>
          <circle cx="60" cy="60" r="58" />
        </clipPath>
      </defs>
      <g clipPath={`url(#art-${role})`}>
        <rect width="120" height="120" fill="color-mix(in srgb, var(--hue) 28%, white)" />
        {role === "student" && (
          <>
            <path d="M22 124c0-30 16-40 38-40s38 10 38 40z" fill="var(--hue)" />
            <path d="M42 86v34M78 86v34" stroke="#ffd25f" strokeWidth="8" />
            <rect x="53" y="72" width="14" height="18" rx="6" fill="#e8a988" />
            <circle cx="60" cy="58" r="21" fill="#f7c3a4" />
            <path d="M38 58c0-18 8-24 22-24s22 6 22 24c-6-4-8-9-10-13-8 5-24 5-28 2-1 5-3 8-6 11z" fill="#5b3420" />
            <path d="M60 18l34 13-34 13-34-13z" fill={INK} />
            <path d="M90 32v16" stroke="#ffd25f" strokeWidth="3" />
            <circle cx="90" cy="50" r="4" fill="#ffd25f" />
          </>
        )}
        {role === "teacher" && (
          <>
            <path d="M36 62c-4-30 8-40 24-40s28 10 24 40c4 14 2 24-4 28H40c-6-4-8-14-4-28z" fill="#33261f" />
            <path d="M22 124c0-28 16-38 38-38s38 10 38 38z" fill="var(--hue)" />
            <path d="M48 87l12 15 12-15z" fill="#fff" />
            <rect x="53" y="72" width="14" height="20" rx="6" fill="#a9683f" />
            <circle cx="60" cy="56" r="20" fill="#c68454" />
            <path d="M40 52c2-14 10-19 20-19s18 5 20 19c-10-1-20-4-25-10-3 5-8 9-15 10z" fill="#33261f" />
            <g fill="none" stroke={INK} strokeWidth="2.5">
              <circle cx="52" cy="58" r="6.5" />
              <circle cx="68" cy="58" r="6.5" />
              <path d="M58.5 58h3" />
            </g>
          </>
        )}
        {role === "parent" && (
          <>
            <path d="M8 124c0-32 14-44 36-44s36 12 36 44z" fill="var(--hue)" />
            <rect x="37" y="66" width="14" height="20" rx="6" fill="#d99a77" />
            <circle cx="44" cy="52" r="20" fill="#f1b896" />
            <path d="M23 54c-1-18 8-25 21-25s22 7 21 25c-4-3-6-7-7-11-9 3-20 3-27-1-1 5-4 9-8 12z" fill="#7a4a2b" />
            <path d="M58 124c0-20 10-28 24-28s24 8 24 28z" fill="#ffd25f" />
            <circle cx="82" cy="82" r="15" fill="#f7c9ad" />
            <path d="M66 82c0-13 7-18 16-18s16 5 16 18c-5-2-8-6-9-9-6 3-13 3-17 2-1 3-3 5-6 7z" fill="#5b3420" />
          </>
        )}
        {role === "admin" && (
          <>
            <path d="M20 124c0-30 16-40 40-40s40 10 40 40z" fill={INK} />
            <path d="M46 85l14 22 14-22z" fill="#fff" />
            <path d="M56 92h8l3 24-7 8-7-8z" fill="var(--hue)" />
            <rect x="53" y="70" width="14" height="20" rx="6" fill="#d99a77" />
            <circle cx="60" cy="54" r="21" fill="#f3bd9c" />
            <path d="M38 52c-1-17 9-25 24-25 14 0 22 9 20 25-4-3-5-7-6-11-12 2-22 0-28-3-4 3-6 8-10 14z" fill="#8b8fa8" />
          </>
        )}
        {role !== "parent" && role !== "teacher" && (
          <g fill={INK}>
            <circle cx="52" cy="60" r="2.5" />
            <circle cx="68" cy="60" r="2.5" />
          </g>
        )}
        {role === "teacher" && (
          <g fill={INK}>
            <circle cx="52" cy="58" r="2.2" />
            <circle cx="68" cy="58" r="2.2" />
          </g>
        )}
        {role === "parent" ? (
          <g fill={INK}>
            <circle cx="37" cy="54" r="2.5" />
            <circle cx="52" cy="54" r="2.5" />
            <circle cx="77" cy="84" r="2" />
            <circle cx="88" cy="84" r="2" />
            <path d="M39 61q5 5 10 0M79 89q3.5 3.5 7 0" fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
          </g>
        ) : (
          <path d="M54 67q6 5 12 0" fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
        )}
      </g>
    </svg>
  );
}

export default RoleArt;
