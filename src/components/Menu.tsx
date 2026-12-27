import type { Role } from "@/lib/db/types";
import { requireUser } from "@/lib/session";
import type { IconName } from "./Icon";
import NavLinks from "./NavLinks";

const everyone: Role[] = ["admin", "teacher", "student", "parent"];
const staff: Role[] = ["admin", "teacher"];

type Item = { label: string; href: string; icon: IconName; visible: Role[] };

const groups: { title: string; items: Item[] }[] = [
  {
    title: "People",
    items: [
      { label: "Teachers", href: "/list/teachers", icon: "teacher", visible: staff },
      { label: "Students", href: "/list/students", icon: "student", visible: staff },
      { label: "Parents", href: "/list/parents", icon: "family", visible: staff },
    ],
  },
  {
    title: "Learning",
    items: [
      { label: "Subjects", href: "/list/subjects", icon: "book", visible: ["admin"] },
      { label: "Classes", href: "/list/classes", icon: "building", visible: staff },
      { label: "Lessons", href: "/list/lessons", icon: "clock", visible: staff },
      { label: "Exams", href: "/list/exams", icon: "exam", visible: everyone },
      { label: "Assignments", href: "/list/assignments", icon: "task", visible: everyone },
      { label: "Results", href: "/list/results", icon: "chart", visible: everyone },
      { label: "Attendance", href: "/list/attendance", icon: "check", visible: everyone },
    ],
  },
  {
    title: "School",
    items: [
      { label: "Events", href: "/list/events", icon: "calendar", visible: everyone },
      { label: "Announcements", href: "/list/announcements", icon: "notice", visible: everyone },
    ],
  },
];

async function Menu() {
  const { role } = await requireUser();
  const home = { title: "", links: [{ label: "Home", href: `/${role}`, icon: "home" as IconName }] };
  return (
    <NavLinks
      groups={[
        home,
        ...groups
          .map(({ title, items }) => ({
            title,
            links: items
              .filter((item) => item.visible.includes(role))
              .map(({ label, href, icon }) => ({ label, href, icon })),
          }))
          .filter((group) => group.links.length > 0),
      ]}
    />
  );
}

export default Menu;
