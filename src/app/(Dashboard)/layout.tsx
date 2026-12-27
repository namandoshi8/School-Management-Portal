import Navbar from "@/components/Navbar";
import { requireUser } from "@/lib/session";

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await requireUser();

  return (
    <div className="flex min-h-screen flex-col lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <Navbar />
      <main className="flex min-w-0 grow flex-col">{children}</main>
    </div>
  );
}
