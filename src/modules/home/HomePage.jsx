import { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { FiStar } from "react-icons/fi";
import Input from "@/components/Input";
import Dropdown from "@/components/Dropdown";
import FormField from "@/components/FormField";
import Botao from "@/components/Botao";
import CodeBlock from "@/components/CodeBlock"; 
import { MdAdd, MdCheck } from "react-icons/md";

import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  rectSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { menuConfig } from "@/layout/components/Sidebar/MenuConfig";
import Checkbox from "@/components/Checkbox";
import AddDependente from "../../components/AddDependente";

// monta mapa de rota → ícone a partir do menuConfig
const buildIconMap = () => {
  const map = {};
  // ...existing code...
  const allItems = [
    ...(menuConfig.mainSection?.items || []),
    ...(menuConfig.ambulatorioSection?.items || []), // ambulatorioSection pode não existir!
    ...(menuConfig.adminSection?.items || []),
    ...(menuConfig.devsSection?.items
      ? menuConfig.devsSection.items.flatMap((sec) => sec.subItems || [])
      : []),
  ];
  // ...existing code...
  allItems.forEach((item) => {
    if (item.to) {
      const key = item.to.replace(/^\//, "");
      map[key] = item.icon;
    }
  });
  return map;
};
const iconMap = buildIconMap();

export default function HomePage() {
  const user = useSelector((state) => state.user.data);
  const storageKey = `favoritos_${user.matricula}`;
  const [favoritos, setFavoritos] = useState(() =>
    JSON.parse(localStorage.getItem(storageKey) || "[]")
  );
  const [isDragging, setIsDragging] = useState(false);

  // persiste ordem no localStorage sempre que mudar
  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(favoritos));
  }, [favoritos, storageKey]);

  // sensores para arrastar
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    })
  );

  // handler de drag start/end
  const handleDragStart = () => {
    setIsDragging(true);
  };
  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = favoritos.findIndex((f) => f.url === active.id);
      const newIndex = favoritos.findIndex((f) => f.url === over.id);
      setFavoritos((items) => arrayMove(items, oldIndex, newIndex));
    }
    setIsDragging(false);
  };

  function SortableItem({ id, nome, url }) {
    const { attributes, listeners, setNodeRef, transform, transition } =
      useSortable({ id });
    const style = {
      transform: CSS.Transform.toString(transform),
      transition,
    };

    return (
      <div
        ref={setNodeRef}
        style={style}
        {...attributes}
        {...listeners}
        className={`card bg-base-100 hover:bg-base-200 shadow group cursor-move
          ${isDragging ? "pointer-events-none" : ""}
        `}
      >
        <Link
          to={`/${url}`}
          key={url}
          className="card bg-base-100 hover:bg-base-300 shadow group"
        >
          <div className="card-body p-4">
            <div className="flex items-start gap-3">
              <div className="bg-primary/10 text-primary text-xl p-2 rounded-lg">
                {iconMap[url]}
              </div>
              <div>
                <h3 className="font-semibold group-hover:text-primary line-clamp-1">
                  {nome}
                </h3>
                <p className="text-sm text-base-content/60 mt-1 line-clamp-1">
                  {url.replace(/\//g, " › ")}
                </p>
              </div>
            </div>
          </div>
        </Link>
      </div>
    );
  }

  return (
    <div
      className={`space-y-6
        ${isDragging ? "!cursor-grabbing" : ""}
      `}
    >
      {/* cabeçalho */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center">
        <div>
          <h1 className="text-3xl font-bold">
            Olá,{" "}
            <span className="text-primary">
              {user?.nome?.split(" ")[0] || "Usuário"}
            </span>
          </h1>
        </div>
      </div>
      {/* grid principal */}
      <div className="card bg-base-200 shadow-lg pb-2">
        <h1 className="pl-6 pt-6 text-3xl font-bold">
          Dados Pessoais
        </h1>
        <div className="flex flex-wrap gap-6 p-10">
          <FormField label="Nome" placeholder="Digite o nome..."/>
          <FormField label="Nome Social (Opcional)" placeholder="Digite o nome social..."/>
          <Dropdown
            header="Estado Civil"
            title="Selecione"
            options={[
              { label: "Solteiro" },
              { label: "Casado" },
              { label: "Separado" },
              { label: "Divorciado" },
              { label: "Viuvo" },
            ]}
          />
          <Dropdown
            header="Sexo"
            title="Selecione"
            options={[
              { label: "Masculino" },
              { label: "Feminino" },
            ]}
          />
          <Dropdown
            header="Raça"
            title="Selecione"
            options={[
              { label: "Branca" },
              { label: "Preta" },
              { label: "Parda" },
              { label: "Amarela" },
              { label: "Indígena" },
            ]}
          />
          <Dropdown
            header="Identidade de Gênero"
            title="Selecione"
            options={[
              { label: "Cisgênero" },
              { label: "Transgênero" },
              { label: "Transexual" },
              { label: "Agenero" },
              { label: "Genero Fluido" },
              { label: "Não quero informar" },
              { label: "Outro" },
            ]}
          />
          <Dropdown
            header="Escolaridade"
            title="Selecione"
            options={[
              { label: "Sem escolaridade" },
              { label: "Ensino fundamental incompleto" },
              { label: "Ensino fundamental completo" },
              { label: "Ensino médio incompleto" },
              { label: "Ensino médio completo" },
              { label: "Ensino Superior completo" },
              { label: "Ensino Superior incompleto" },
            ]}
          />
          <Dropdown
            header="Nacionalidade"
            title="Selecione"
            options={[
              { label: "Brasileiro" },
              { label: "Estrangeiro" },
            ]}
          />
          <FormField type="date" label="Data de Nascimento" placeholder="Digite a data de nascimento..."/>
          <FormField label="Cidade de Nascimento" placeholder="Digite a cidade de nascimento..."/>
          <FormField label="Estado" placeholder="Digite o estado de nascimento..."/>
          <FormField label="Nome da Mãe" placeholder="Digite o nome da mãe..."/>
          <FormField label="Nome do Pai (Opcional)" placeholder="Digite o nome do pai..."/>
        </div>
      </div>
        {/* status usuário */}
      <div className="card bg-base-200 shadow-lg pb-2">
        <h1 className="pl-6 pt-6 text-3xl font-bold">
          Dados de Cadastro
        </h1>
         <div className="flex flex-wrap gap-6 p-10">
          <div className="flex flex-col gap-2">
            <FormField label="Celular para Contato" placeholder="Digite o nome..."/>
            <Checkbox className="select-none" label="Deseja receber SMS?"></Checkbox>
          </div>
          <FormField type="mail" label="Email para Contato" placeholder="Digite o email..."/>
          <FormField label="Telefone (Opcional)" placeholder="Digite o nome..."/>
        </div>
      </div>
      <div className="card bg-base-200 shadow-lg pb-2">
        <h1 className="pl-6 pt-6 text-3xl font-bold">
          Documentação
        </h1>
       <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 p-10">
          <div className="flex flex-col gap-2 border border-base-300 rounded-4xl items-center p-6 shadow-sm">
            <h1 className="text-lg font-semibold text-base-content">
              Dados Pessoais
            </h1>
            <FormField label="CPF" placeholder="Digite o CPF..."/>
            <FormField label="RG" placeholder="Digite o RG..."/>  
            <FormField label="Órgão Emissor (RG)" placeholder="Digite o órgão emissor..."/>
            <FormField type="date" label="Data de Emissão (RG)" placeholder="Digite a data de emissão..."/>
            <FormField label="Estado de emissão (RG)" placeholder="Digite o estado de emissão..."/>
          </div>
          <div className="flex flex-col gap-2 border border-base-300 rounded-4xl items-center p-3 shadow-sm">
            <h1 className="text-lg font-semibold text-base-content pb-3">
              Título de Eleitor
            </h1>
            <FormField label="Número do Título de Eleitor (Opcional)" placeholder="Digite o número..."/>
            <FormField label="Zona (Título de Eleitor)" placeholder="Digite a zona..."/>
            <FormField label="Seção (Título de Eleitor)" placeholder="Digite a seção..."/>
          </div>
          <div className="flex flex-col gap-2 border border-base-300 rounded-4xl items-center p-3 shadow-sm">
            <h1 className="text-lg font-semibold text-base-content pb-3">
              Carteira de Trabalho
            </h1>
            <FormField label="Numero da Carteira de Trabalho" placeholder="Digite a carteira..."/>
            <FormField type="date" label="Data de Expedição (CTPS)" placeholder="Digite a data de expedição..."/>
            <FormField label="UF (CTPS)" placeholder="Digite a UF..."/>
          </div>
          <div className="flex flex-col gap-2 border border-base-300 rounded-4xl items-center p-3 shadow-sm">
            <h1 className="text-lg font-semibold text-base-content pb-3">
              Outros dados
            </h1>
            <FormField label="PIS/PASEP (Opcional)" placeholder="Digite o PIS/PASEP..."/>
            <FormField label="CNH (Opcional)" placeholder="Digite a CNH..."/>
          </div>
        </div>
      </div>
      <div className="card bg-base-200 shadow-lg pb-2">
        <h1 className="pl-6 pt-6 text-3xl font-bold">
          Endereço
        </h1>
         <div className="flex flex-wrap gap-6 p-10">
          <FormField label="CEP" placeholder="Digite o CEP..."/>
          <FormField label="Logradouro" placeholder="Digite o logradouro..."/>
          <FormField label="Número" placeholder="Digite o número..."/>
          <FormField label="Complemento (Opcional)" placeholder="Digite o complemento..."/>
          <FormField label="Bairro" placeholder="Digite o bairro..."/>
          <FormField label="Cidade" placeholder="Digite a cidade..."/>
          <FormField label="Estado" placeholder="Digite o estado..."/>
        </div>
      </div>
      <div className="card bg-base-200 shadow-lg pb-2">
        <h1 className="pl-6 pt-6 text-3xl font-bold">
          Bancário
        </h1>
         <div className="flex flex-wrap gap-6 p-10">
          <FormField label="Banco" placeholder="Digite o banco..."/>
          <FormField label="Agência" placeholder="Digite a agência..."/>
          <FormField label="Número da Conta" placeholder="Digite a conta corrente..."/>
          <FormField label="Tipo de Conta" placeholder="Digite o tipo de conta..."/>
        </div>
      </div>
      <div className="card bg-base-200 shadow-lg pb-2">
        <div className="flex flex-col items-start gap-10 p-6">
          <h1 className="text-3xl font-bold">
            Dependentes
          </h1>
            <AddDependente/>
        </div>
        <h1 className="pl-6 pt-6 text-3xl font-bold">
          Benefícios
        </h1>
        <div className="flex flex-wrap gap-6 p-10">
          <div className="flex flex-col gap-2">
            <p className="text-lg font-semibold pb-3">
              Modalidade para Transporte
            </p>
            <Checkbox className="select-none" label="Deseja receber vale transporte?"></Checkbox>
            <Checkbox className="select-none" label="Deseja receber vale combustível?"></Checkbox>
          </div>
          <div className="flex flex-col gap-2">
            <p className="text-lg font-semibold pb-3">
              Modalidade para Alimentação
            </p>
            <Checkbox className="select-none" label="Vale alimentação"></Checkbox>
            <Checkbox className="select-none" label="Vale Refeição"></Checkbox>
          </div>
        </div>
      </div>

      {/* footer */}
      <div className="text-center text-base-content/50 text-sm">
        <p>
          ©{new Date().getFullYear()} Plansul. Todos os direitos reservados.
        </p>
      </div>
    </div>
  );
}
