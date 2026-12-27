import { FieldError } from "react-hook-form";

type InputFieldProps = {
  label: string;
  type?: string;
  register: any;
  name: string;
  defaultValue?: string;
  error?: FieldError;
  hidden?: boolean;
  inputProps?: React.InputHTMLAttributes<HTMLInputElement>;
};

function InputField({
  label,
  type = "text",
  register,
  name,
  defaultValue,
  error,
  hidden,
  inputProps,
}: InputFieldProps) {
  return (
    <div
      hidden={hidden}
      className="[&:not([hidden])]:flex flex-col gap-1 w-full sm:w-[calc(50%-0.5rem)] lg:w-[calc(33.333%-0.75rem)]">
      <label htmlFor={`field-${name}`} className="font-medium">{label}</label>
      <input
        id={`field-${name}`}
        type={type}
        {...register(name)}
        className="field"
        {...inputProps}
        defaultValue={defaultValue}
      />
      {error?.message && (
        <p className="text-sm text-danger">{error.message.toString()}</p>
      )}
    </div>
  );
}

export default InputField;
