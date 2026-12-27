import { getCurrentUser } from "@/lib/session";
import { redirect } from "next/navigation";
import LoginForm from "./LoginForm";

async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect(`/${user.role}`);

  return (
    <div className="h-screen flex items-center justify-center bg-SkyLight">
      <LoginForm />
    </div>
  );
}

export default LoginPage;
