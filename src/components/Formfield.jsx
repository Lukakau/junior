import Input from "./Input";

export default function FormField({ label, ...props }) {
  return (
    <div className={`flex flex-col items-start gap-2`}>
      <label htmlFor="">{label}</label>
      <Input className="w-full" {...props} />
    </div>
  );
}