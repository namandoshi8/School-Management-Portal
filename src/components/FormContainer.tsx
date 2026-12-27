import { getFormOptions } from "@/lib/formOptions";
import FormModal from "./FormModal";

export type FormContainerProps = {
  table:
    | "teacher"
    | "student"
    | "parent"
    | "subject"
    | "class"
    | "lesson"
    | "exam"
    | "assignment"
    | "result"
    | "event"
    | "announcement";
  type: "create" | "update" | "delete";
  data?: any;
  id?: number | string;
};

async function FormContainer(props: FormContainerProps) {
  const relatedData = props.type === "delete" ? {} : await getFormOptions(props.table);
  return <FormModal {...props} relatedData={relatedData} />;
}

export default FormContainer;
