export const formatDate = (date: Date) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);

export const formatTime = (date: Date) =>
  new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(date);

export const fullName = (
  person: { name: string; surname: string } | null | undefined
) => (person ? `${person.name} ${person.surname}` : "–");
