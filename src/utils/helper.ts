export const getVisiblePages = (page: number, totalPages: number) => {
  const pages = [];

  let start = Math.max(1, page - 2);
  let end = Math.min(totalPages, page + 2);
  if (page <= 3) {
    end = Math.min(5, totalPages);
  }
  if (page > totalPages - 3) {
    start = Math.max(1, totalPages - 4);
  }
  for (let i = start; i <= end; i++) {
    pages.push(i);
  }

  return { pages, start, end };
};
