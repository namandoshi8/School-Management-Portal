import Home from "@/components/Home";

function AdminPage({
  searchParams,
}: {
  searchParams: { [key: string]: string | undefined };
}) {
  return <Home role="admin" date={searchParams.date} />;
}

export default AdminPage;
