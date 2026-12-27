import Icon, { type IconName } from "./Icon";

const sections: Record<string, [IconName, string]> = {
  Teachers: ["teacher", "hue-3"],
  Students: ["student", "hue-1"],
  Parents: ["family", "hue-2"],
  Subjects: ["book", "hue-4"],
  Classes: ["building", "hue-5"],
  Lessons: ["clock", "hue-6"],
  Exams: ["exam", "hue-2"],
  Assignments: ["task", "hue-4"],
  Results: ["chart", "hue-3"],
  Attendance: ["check", "hue-1"],
  Events: ["calendar", "hue-6"],
  Announcements: ["notice", "hue-5"],
};

/** A page heading with the section's own icon and colour. */
function PageTitle({ title }: { title: string }) {
  const [icon, hue] = sections[title] ?? ["home", "hue-1"];
  return (
    <div className="flex items-center gap-3">
      <span className={`${hue} pop inline-flex h-12 w-12 items-center justify-center rounded-panel bg-hue text-white`}>
        <Icon name={icon} size={24} />
      </span>
      <h1 className="text-3xl">{title}</h1>
    </div>
  );
}

export default PageTitle;
