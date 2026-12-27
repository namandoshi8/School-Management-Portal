import connectDB from "@/lib/db/connect";
import { AdminModel, ParentModel, StudentModel, TeacherModel } from "@/lib/db/models";
import Image from "next/image";

async function UserCard({
  type,
}: {
  type: "student" | "teacher" | "parent" | "admin";
}) {
  const modelMap: Record<typeof type, any> = {
    student: StudentModel,
    teacher: TeacherModel,
    parent: ParentModel,
    admin: AdminModel,
  };

  await connectDB();
  const data = await modelMap[type].countDocuments();

  return (
    <div className="rounded-2xl odd:bg-Purple even:bg-Yellow p-4 flex-1 min-w-[130px]">
      <div className="flex justify-between items-center">
        <span className="text-[10px] bg-white px-2 py-1 rounded-full text-green-600">
          2024/25
        </span>
        <Image src="/more.png" alt="" width={20} height={20} />
      </div>
      <h1 className="text-2xl font-semibold my-4">{data}</h1>
      <h2 className="capitalize text-sm font-medium text-gray-500">{type}s</h2>
    </div>
  );
}

export default UserCard;
