import Home from "@/components/Home";

function ParentPage({
  searchParams,
}: {
  searchParams: { [key: string]: string | undefined };
}) {
  return <Home role="parent" date={searchParams.date} />;
}

export default ParentPage;
