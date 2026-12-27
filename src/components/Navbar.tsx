import Link from "next/link";
import { logout } from "@/lib/authActions";
import { requireUser } from "@/lib/session";
import Logo from "./Logo";
import LookSwitch from "./LookSwitch";
import Menu from "./Menu";

/** Brand, menu and account: a sidebar on large screens, a header on small ones. */
async function Navbar() {
  const user = await requireUser();

  return (
    <header className="side text-ink grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 border-b border-line bg-panel px-4 pt-2 lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:items-stretch lg:gap-6 lg:overflow-y-auto lg:border-b-0 lg:border-r lg:p-4">
      <Link
        href={`/${user.role}`}
        className="flex min-h-11 items-center gap-2.5 whitespace-nowrap font-display text-base font-semibold lg:px-2 lg:text-lg"
      >
        <Logo />
        Athenaeum School
      </Link>
      <div className="col-span-2 row-start-2 min-w-0 lg:grow">
        <Menu />
      </div>
      <div className="flex items-center gap-2 lg:flex-col lg:items-stretch lg:border-t lg:border-line lg:pt-4">
        <LookSwitch />
        <Link
          href="/profile"
          className="flex min-h-11 min-w-0 flex-col justify-center rounded-control px-3 leading-tight hover:bg-raised max-sm:hidden"
        >
          <span className="truncate font-medium">{user.username}</span>
          <span className="text-sm capitalize text-muted">{user.role}</span>
        </Link>
        <Link href="/profile" className="btn-quiet max-sm:px-3 max-sm:text-sm sm:hidden">
          Profile
        </Link>
        <form action={logout}>
          <button className="btn-quiet max-sm:px-3 max-sm:text-sm lg:w-full">Log out</button>
        </form>
      </div>
    </header>
  );
}

export default Navbar;
