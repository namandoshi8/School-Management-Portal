const paths = {
  plus: "M12 5v14M5 12h14",
  edit: "M4 20h4L19 9l-4-4L4 16v4M13 7l4 4",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M16 16l5 5",
  close: "M6 6l12 12M18 6L6 18",
  home: "M4 11l8-7 8 7v9h-5v-6H9v6H4z",
  teacher: "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8M4 21c0-4 3.5-6 8-6s8 2 8 6",
  student: "M2 9l10-5 10 5-10 5zM6 11.5V16c3 3 9 3 12 0v-4.5M22 9v6",
  family: "M8 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6M17 8a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5M2 20c0-4 2.5-6 6-6s6 2 6 6M17 16c3 0 5 1.5 5 4",
  book: "M5 4h14v16H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h12",
  building: "M5 21V4h14v17M3 21h18M9 8h2M13 8h2M9 12h2M13 12h2M10 21v-4h4v4",
  clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7v5l3 2",
  exam: "M6 3h9l4 4v14H6zM9 12h7M9 16h5",
  task: "M9 4H5v17h14V4h-4M9 3h6v3H9zM9 14l2 2 4-4",
  chart: "M4 20h16M7 20v-7M12 20V6M17 20v-10",
  check: "M4 4h16v16H4zM8 12l3 3 5-6",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  notice: "M4 10v4h3l9 4V6L7 10zM19 10v4",
  upload: "M12 16V4M7 9l5-5 5 5M4 20h16",
};

export type IconName = keyof typeof paths;

function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}

export default Icon;
