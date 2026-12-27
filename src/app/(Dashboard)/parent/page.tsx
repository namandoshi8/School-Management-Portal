import Home from "@/components/Home";

async function ParentPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
  return <Home role="parent" date={(await searchParams).date} />;
}

export default ParentPage;
