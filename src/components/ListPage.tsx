import PageTitle from "./PageTitle";
import Pagination from "./Pagination";
import TableSearch from "./TableSearch";

/** Frame for every list: title, search, an optional action, and paging. */
function ListPage({
  title,
  action,
  page,
  count,
  search = true,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  page: number;
  count: number;
  search?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PageTitle title={title} />
        <div className="flex flex-wrap items-center gap-3">
          {search && <TableSearch />}
          {action}
        </div>
      </div>
      <div className="panel mt-5">
        {children}
        {count === 0 && <p className="py-10 text-center text-muted">Nothing to show here yet.</p>}
        <Pagination page={page} count={count} />
      </div>
    </div>
  );
}

export default ListPage;
