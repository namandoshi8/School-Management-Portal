import connectDB from "@/lib/db/connect";
import { AttendanceModel } from "@/lib/db/models";

async function StudentAttendanceCard({ id }: { id: string }) {
  await connectDB();
  const attendance = await AttendanceModel.find({
    studentId: id,
    date: { $gte: new Date(new Date().getFullYear(), 0, 1) },
  }).lean();

  const totalDays = attendance.length;
  const presentDays = attendance.filter((day) => day.present).length;
  const percentage = (presentDays / totalDays) * 100;
  return (
    <div className="">
      <h1 className="text-xl font-semibold">{percentage || "-"}%</h1>
      <span className="text-sm text-gray-400">Attendance</span>
    </div>
  );
}

export default StudentAttendanceCard;
