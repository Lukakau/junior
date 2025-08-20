import FormField from "./FormField";
import Botao from "@/components/Botao"; 
import Checkbox from "@/components/Checkbox";

export default function DependenteBox({ onRemove }) {
  return (
    <div className="flex flex-col items-start gap-2 border p-4 rounded-xl shadow-md">
      <h2 className="text-lg font-semibold">Dependente</h2>
      <div className="flex flex-wrap gap-6 p-6">
        <div className="flex flex-col gap-3">
          <FormField label="Nome do Dependente" placeholder="Digite o nome..." />
          <Checkbox className="select-none" label="Deseja receber salário família?" />
        </div>
        <FormField label="CPF (Opcional)" placeholder="Digite o CPF..." />
        <FormField type="date" label="Data de Nascimento" placeholder="Digite a data de nascimento..." />
        <FormField label="Parentesco" placeholder="Digite o parentesco..." />
      </div>

      {onRemove && (
        <Botao
          variant="destructive"
          size="sm"
          onClick={onRemove}
        >
          Remover Dependente
        </Botao>
      )}
    </div>
  );
}
