import Home from "@/components/Home";

async function TeacherPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
  return <Home role="teacher" date={(await searchParams).date} />;
}

export default TeacherPage;
