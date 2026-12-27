import Home from "@/components/Home";

function TeacherPage({
  searchParams,
}: {
  searchParams: { [key: string]: string | undefined };
}) {
  return <Home role="teacher" date={searchParams.date} />;
}

export default TeacherPage;
