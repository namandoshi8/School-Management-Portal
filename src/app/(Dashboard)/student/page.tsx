import Home from "@/components/Home";

function StudentPage({
  searchParams,
}: {
  searchParams: { [key: string]: string | undefined };
}) {
  return <Home role="student" date={searchParams.date} />;
}

export default StudentPage;
