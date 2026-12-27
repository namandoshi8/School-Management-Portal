import { ITEM_PER_PAGE } from "@/lib/settings";
import PageButtons from "./PageButtons";

function Pagination({ page, count }: { page: number; count: number }) {
  const pages = Math.ceil(count / ITEM_PER_PAGE);
  return pages > 1 ? <PageButtons page={page} pages={pages} /> : null;
}

export default Pagination;
