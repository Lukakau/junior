import { useState } from "react";
import Botao from "@/components/Botao";
import { MdAdd } from "react-icons/md";
import DependenteBox from "./DependenteBox";

export default function AddDependente() {
  const [dependentes, setDependentes] = useState([]);

  const handleAdd = () => {
    setDependentes([...dependentes, { id: Date.now() }]); 
    // cada dependente ganha um id único
  };

  const handleRemove = (id) => {
    setDependentes(dependentes.filter((dep) => dep.id !== id));
  };

  return (
    <div className="flex flex-col gap-4">
      <Botao icon={<MdAdd />} onClick={handleAdd}>
        Adicionar Dependente
      </Botao>

      <div className="flex flex-col gap-6">
        {dependentes.map((dep) => (
          <DependenteBox key={dep.id} onRemove={() => handleRemove(dep.id)} />
        ))}
      </div>
    </div>
  );
}
