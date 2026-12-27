import Home from "@/components/Home";

async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
  return <Home role="admin" date={(await searchParams).date} />;
}

export default AdminPage;
