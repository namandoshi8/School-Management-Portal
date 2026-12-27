import Announcements from "@/components/Announcements";
import BigCalendarContainer from "@/components/BigCalendarContainer";
import BigCalendar from "@/components/BigCalender";
import EventCalendar from "@/components/EventCalendar";
import { notFound } from "next/navigation";
import { fetchUserId } from "@/lib/fetchUserRole";
import connectDB from "@/lib/db/connect";
import { StudentModel } from "@/lib/db/models";
import type { Class } from "@/lib/db/types";
import { toPlain } from "@/lib/db/utils";

async function StudentPage() {
  const userId = await fetchUserId();

  await connectDB();
  const student = toPlain<{ class: Class } | null>(
    await StudentModel.findById(userId).populate("class").lean()
  );
  if (!student) return notFound();

  return (
    <div className="p-4 flex gap-4 flex-col xl:flex-row">
      {/* LEFT */}
      <div className="w-full xl:w-2/3">
        <div className="h-full bg-white p-4 rounded-md">
          <h1 className="text-xl font-semibold">Schedule ({student.class.name})</h1>
          <BigCalendarContainer type="classId" id={student.class.id} />
        </div>
      </div>
      {/* RIGHT */}
      <div className="w-full xl:w-1/3 flex flex-col gap-8">
        <EventCalendar />
        <Announcements />
      </div>
    </div>
  );
}

export default StudentPage;
