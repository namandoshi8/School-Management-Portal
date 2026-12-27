"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Icon from "./Icon";

function TableSearch() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams.get("search") ?? "";

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const value = String(new FormData(e.currentTarget).get("search")).trim();
    const params = new URLSearchParams(searchParams);
    if (value) params.set("search", value);
    else params.delete("search");
    params.delete("page");
    router.push(`${pathname}?${params}`);
  }

  return (
    <form onSubmit={handleSubmit} role="search" className="flex items-center rounded-control border border-edge bg-panel pl-4 pr-1">
      <input
        key={search}
        type="search"
        name="search"
        aria-label="Search this list"
        placeholder="Search"
        defaultValue={search}
        className="min-h-11 w-44 bg-transparent text-base placeholder:text-muted"
      />
      <button className="inline-flex h-10 w-10 items-center justify-center rounded-control hover:bg-raised" aria-label="Search">
        <Icon name="search" />
      </button>
    </form>
  );
}

export default TableSearch;
