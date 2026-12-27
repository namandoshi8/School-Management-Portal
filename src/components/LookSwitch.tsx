import { cookies } from "next/headers";
import { LOOK_COOKIE, LOOKS, parseLook } from "@/lib/look";
import { setLook } from "@/lib/lookActions";

async function LookSwitch() {
  if (LOOKS.length < 2) return null;
  const current = parseLook((await cookies()).get(LOOK_COOKIE)?.value);
  return (
    <form action={setLook} className="flex gap-1 rounded-full bg-panel p-1" aria-label="Look">
      {LOOKS.map((look) => (
        <button
          key={look}
          name="look"
          value={look}
          aria-pressed={look === current}
          className={`min-h-10 rounded-full px-4 font-medium capitalize ${
            look === current ? "bg-pick text-pick-ink" : "text-ink hover:bg-raised"
          }`}
        >
          {look}
        </button>
      ))}
    </form>
  );
}

export default LookSwitch;
