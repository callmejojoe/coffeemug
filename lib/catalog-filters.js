// The catalog's filters, as they appear in its address: /?tag=gift&q=mug
export const NO_FILTERS = { tag: "all", query: "", sort: "newest" };

export function readFilters(search, sortIds) {
  const params = new URLSearchParams(search);
  const sort = params.get("sort");
  return {
    tag: params.get("tag")?.trim().toLowerCase() || NO_FILTERS.tag,
    query: params.get("q") || NO_FILTERS.query,
    sort: sortIds.includes(sort) ? sort : NO_FILTERS.sort,
  };
}

// Keeps other parameters, such as the ones ads and Instagram add.
export function writeFilters(search, { tag, query, sort }) {
  const params = new URLSearchParams(search);
  const set = (name, value, unset) =>
    value === unset ? params.delete(name) : params.set(name, value);

  set("tag", tag, NO_FILTERS.tag);
  set("q", query.trim(), NO_FILTERS.query);
  set("sort", sort, NO_FILTERS.sort);
  return params.size > 0 ? `?${params}` : "";
}
