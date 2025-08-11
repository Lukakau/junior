import Input from "./Input";

export default function FormField({ label, ...props }) {
  return (
    <div className="flex flex-col items-start gap-2">
      <h1>{label}</h1>
      <Input {...props} />
    </div>
  );
}