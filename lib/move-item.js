// A copy of the list with one item moved. Out of range changes nothing.
export function moveItem(list, from, to) {
  if (from === to || to < 0 || to >= list.length) return list;
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}
