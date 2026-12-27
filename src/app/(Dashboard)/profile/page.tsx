import LookSwitch from "@/components/LookSwitch";
import RoleArt from "@/components/RoleArt";
import { LOOKS } from "@/lib/look";
import { requireUser } from "@/lib/session";

async function ProfilePage() {
  const user = await requireUser();
  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-6 lg:px-8">
      <section className="panel flex flex-wrap items-center gap-6">
        <RoleArt role={user.role} className="h-28 w-28" />
        <div className="min-w-0">
          <h1 className="text-3xl [overflow-wrap:anywhere]">{user.username}</h1>
          <p className="mt-1 text-lg capitalize">{user.role}</p>
          <p className="mt-2 text-muted">
            This is a shared account, so its password can&apos;t be changed.
          </p>
        </div>
      </section>
      {LOOKS.length > 1 && (
        <section className="panel mt-5">
          <h2 className="text-lg">Look</h2>
          <p className="mb-4 mt-1 text-muted">Saved in this browser.</p>
          <LookSwitch />
        </section>
      )}
    </div>
  );
}

export default ProfilePage;
