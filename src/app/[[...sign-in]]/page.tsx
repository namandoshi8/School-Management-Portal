import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import OrbitDial from "@/components/day/OrbitDial";
import LookSwitch from "@/components/LookSwitch";
import Campus3D from "@/components/Campus3D";
import type { DayLesson } from "@/lib/day";
import { LOOK_COOKIE, parseLook } from "@/lib/look";
import { getCurrentUser } from "@/lib/session";
import LoginForm from "./LoginForm";

// A made-up school day, only for the picture beside the form.
const lessons: DayLesson[] = [510, 570, 640, 700, 800, 860].map((start, id) => ({
  id,
  subject: "",
  className: "",
  start,
  end: start + 50,
}));

async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect(`/${user.role}`);

  const look = parseLook((await cookies()).get(LOOK_COOKIE)?.value);

  return (
    <main className="grid min-h-screen grid-rows-[auto_1fr] md:grid-rows-1 md:grid-cols-[1.2fr_1fr]">
      {look === "orbit" ? (
        <div className="hidden place-items-center overflow-hidden bg-raised p-14 md:grid">
          <div className="w-full max-w-[640px]" aria-hidden="true">
            <OrbitDial
              tracks={[0, 1, 2, 3].map((n) => ({ key: String(n), label: "", lessons }))}
              from={480}
              to={930}
              now={655}
              caption="School day"
            />
          </div>
        </div>
      ) : (
        <div className="sky relative h-52 overflow-hidden md:h-auto" aria-hidden="true">
          <svg className="absolute inset-0 h-full w-full" fill="#ffffff">
            <circle className="hidden md:block" cx="24%" cy="15%" r="46" fill="#ffd25f" opacity="0.3" />
            <circle className="hidden md:block" cx="24%" cy="15%" r="30" fill="#ffc93c" />
            {["8% 12%", "72% 8%", "80% 74%"].map((place, i) => {
              const [x, y] = place.split(" ");
              return (
                <svg key={place} x={x} y={y} overflow="visible">
                  <path
                    className="cloud"
                    style={{ animationDelay: `${i * -4}s` }}
                    d="M0 30a16 16 0 0 1 4-31a24 24 0 0 1 45-4a19 19 0 0 1 25 35z"
                  />
                </svg>
              );
            })}
          </svg>
          <div className="absolute inset-1 md:inset-4">
            <Campus3D />
          </div>
        </div>
      )}
      <div className="flex flex-col items-center justify-center gap-6 p-4">
        <LookSwitch />
        <LoginForm />
      </div>
    </main>
  );
}

export default LoginPage;
