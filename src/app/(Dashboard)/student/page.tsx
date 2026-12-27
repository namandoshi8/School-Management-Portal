import Home from "@/components/Home";

async function StudentPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
  return <Home role="student" date={(await searchParams).date} />;
}

export default StudentPage;
