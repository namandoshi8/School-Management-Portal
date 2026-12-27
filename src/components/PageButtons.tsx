"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

function PageButtons({ page, pages }: { page: number; pages: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function go(to: number) {
    const params = new URLSearchParams(searchParams);
    params.set("page", String(to));
    router.push(`${pathname}?${params}`);
  }

  return (
    <nav aria-label="Pages" className="mt-5 flex items-center justify-between gap-4">
      <button className="btn-quiet" disabled={page <= 1} onClick={() => go(page - 1)}>
        Previous
      </button>
      <span className="tabular-nums text-muted">
        Page {page} of {pages}
      </span>
      <button className="btn-quiet" disabled={page >= pages} onClick={() => go(page + 1)}>
        Next
      </button>
    </nav>
  );
}

export default PageButtons;
