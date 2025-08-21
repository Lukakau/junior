import { useState, useEffect, useMemo, useCallback } from "react";
import Tabela from "@/components/Tabela";
import {
  FiUser,
  FiShield,
  FiLock,
  FiPlus,
  FiEdit,
  FiTrash2,
  FiX,
  FiCheck,
} from "react-icons/fi";
import { LuLock, LuLockOpen } from "react-icons/lu";
import FavoriteButton from "@/components/FavoriteButton";
import Select from "@/components/Select";

// Constantes
const STORAGE_KEY = "funcionarios_candidatos";
const perfis = [
  { co_perfil: 1, nome: "Administrador" },
  { co_perfil: 2, nome: "Gestor" },
  { co_perfil: 3, nome: "Desenvolvedor" },
  { co_perfil: 4, nome: "Analista" },
  { co_perfil: 5, nome: "Usuário" },
];
const optionsPerfis = perfis.map(({ co_perfil, nome }) => ({
  value: co_perfil,
  label: nome,
}));
const statusOptions = [
  { value: "Habilitado", label: "Habilitado" },
  { value: "Desabilitado", label: "Desabilitado" },
];

// Hook reutilizável para LocalStorage
function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : initialValue;
  });
  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(value));
  }, [key, value]);
  return [value, setValue];
}

export default function Candidatos() {
  const [editingId, setEditingId] = useState(null);
  const [tempData, setTempData] = useState({});
  const [funcionarios, setFuncionarios] = useLocalStorage(STORAGE_KEY, []);

  // Adicionar novo funcionário
  const adicionarFuncionario = () => {
    const novoId = Date.now();
    
    const novo = {
      id: novoId,
      matricula: "",
      nome: "",
      co_perfil: 5,
      perfilNome: "Usuário",
      statusTexto: statusOptions[0].value,
    };
    setFuncionarios((prev) => [novo, ...prev]);
    setEditingId(novoId);
    setTempData({ ...novo });
  };

  // Salvar edição
  const salvarEdicao = (id) => {
    setFuncionarios((prev) =>
      prev.map((f) =>
        f.id === id
          ? {
              ...f,
              ...tempData,
              perfilNome:
                perfis.find((p) => p.co_perfil === Number(tempData.co_perfil))
                  ?.nome || f.perfilNome,
            }
          : f
      )
    );
    cancelarEdicao();
  };

  const cancelarEdicao = () => {
    setEditingId(null);
    setTempData({});
  };

  const removerFuncionario = (id) =>
    setFuncionarios((prev) => prev.filter((f) => f.id !== id));

  const alternarStatus = (id) =>
    setFuncionarios((prev) =>
      prev.map((f) =>
        f.id === id
          ? {
              ...f,
              statusTexto:
                f.statusTexto === "Habilitado" ? "Desabilitado" : "Habilitado",
            }
          : f
      )
    );

  // Handler for input changes
  const handleInputChange = useCallback((field, value) => {
    setTempData(prev => ({ ...prev, [field]: value }));
  }, []);

  // Handler for select changes
  const handleSelectChange = useCallback((field, selected) => {
    setTempData(prev => ({ 
      ...prev, 
      [field]: selected.value,
      ...(field === 'co_perfil' ? { perfilNome: selected.label } : {})
    }));
  }, []);

  // Colunas da tabela (memoizadas para não recriar toda renderização)
  const columns = useMemo(
    () => [
      {
        accessorKey: "matricula",
        header: "Matrícula",
        cell: ({ row }) => {
          if (editingId === row.original.id) {
            return (
              <input
                className="input input-sm w-24"
                value={tempData.matricula || ""}
                onChange={(e) => handleInputChange("matricula", e.target.value)}
                autoFocus
              />
            );
          }
          return <span>{row.original.matricula}</span>;
        },
        size: 80,
      },
      {
        accessorKey: "nome",
        header: "Nome",
        cell: ({ row }) => {
          if (editingId === row.original.id) {
            return (
              <input
                className="input input-sm w-40"
                value={tempData.nome || ""}
                onChange={(e) => handleInputChange("nome", e.target.value)}
              />
            );
          }
          return <span>{row.original.nome}</span>;
        },
      },
      {
        accessorKey: "perfilNome",
        header: "Perfil",
        cell: ({ row }) =>
          editingId === row.original.id ? (
            <Select
              className="w-32"
              options={optionsPerfis}
              value={optionsPerfis.find(
                (opt) =>
                  opt.value === (tempData.co_perfil || row.original.co_perfil)
              )}
              onChange={(selected) => handleSelectChange("co_perfil", selected)}
            />
          ) : (
            <span
              className={`badge badge-${
                row.original.perfilNome === "Administrador"
                  ? "primary"
                  : row.original.perfilNome === "Gestor"
                  ? "secondary"
                  : row.original.perfilNome === "Desenvolvedor"
                  ? "accent"
                  : "outline"
              }`}
            >
              {row.original.perfilNome}
            </span>
          ),
      },
      {
        accessorKey: "statusTexto",
        header: "Status",
        cell: ({ row }) =>
          editingId === row.original.id ? (
            <Select
              className="w-32"
              options={statusOptions}
              value={{
                value: tempData.statusTexto || row.original.statusTexto,
                label: tempData.statusTexto || row.original.statusTexto,
              }}
              onChange={(selected) => handleSelectChange("statusTexto", selected)}
            />
          ) : (
            <div className="flex gap-2 items-center">
              <span
                className={`badge badge-${
                  row.original.statusTexto === "Habilitado"
                    ? "success"
                    : "error"
                }`}
              >
                {row.original.statusTexto}
              </span>
              <button
                className="btn btn-ghost btn-xs text-primary p-1"
                onClick={() => alternarStatus(row.original.id)}
                title={
                  row.original.statusTexto === "Habilitado"
                    ? "Desabilitar"
                    : "Habilitar"
                }
              >
                {row.original.statusTexto === "Habilitado" ? (
                  <LuLock className="text-lg" />
                ) : (
                  <LuLockOpen className="text-lg" />
                )}
              </button>
            </div>
          ),
        size: 100,
      },
      {
        accessorKey: "acoes",
        header: () => <div className="w-full text-center">Ações</div>,
        cell: ({ row }) =>
          editingId === row.original.id ? (
            <div className="flex gap-2 justify-center">
              <button
                className="btn btn-ghost btn-sm text-success p-2"
                onClick={() => salvarEdicao(row.original.id)}
              >
                <FiCheck className="text-xl" />
              </button>
              <button
                className="btn btn-ghost btn-sm text-error p-2"
                onClick={cancelarEdicao}
              >
                <FiX className="text-xl" />
              </button>
            </div>
          ) : (
            <div className="flex gap-2 justify-center">
              <button
                className="btn btn-ghost btn-sm text-primary p-2"
                onClick={() => {
                  setEditingId(row.original.id);
                  setTempData({ ...row.original });
                }}
                title="Editar"
              >
                <FiEdit className="text-xl" />
              </button>
              <button
                className="btn btn-ghost btn-sm text-error p-2"
                onClick={() => removerFuncionario(row.original.id)}
                title="Remover"
              >
                <FiTrash2 className="text-xl" />
              </button>
            </div>
          ),
        size: 100,
      },
    ],
    [editingId, tempData, handleInputChange, handleSelectChange]
  );

  return (
    <div className="bg-base-100 space-y-6">
      {/* Título e botão novo */}
      <div className="flex justify-between items-center">
        <h1 className="flex text-3xl font-bold text-base-content">
          Cadastro de Funcionários{" "}
          <FavoriteButton tela={{ nome: "Funcionários", url: "/candidatos" }} />
        </h1>
        <button className="btn btn-primary" onClick={adicionarFuncionario}>
          <FiPlus /> Novo Funcionário
        </button>
      </div>

      {/* Estatísticas */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="stats shadow bg-base-200">
          <div className="stat">
            <div className="stat-figure text-primary">
              <FiUser className="text-3xl" />
            </div>
            <div className="stat-title">Total de Funcionários</div>
            <div className="stat-value">{funcionarios.length}</div>
          </div>
        </div>
        <div className="stats shadow bg-base-200">
          <div className="stat">
            <div className="stat-figure text-primary">
              <FiShield className="text-3xl" />
            </div>
            <div className="stat-title">Habilitados</div>
            <div className="stat-value">
              {funcionarios.filter((f) => f.statusTexto === "Habilitado").length}
            </div>
          </div>
        </div>
        <div className="stats shadow bg-base-200">
          <div className="stat">
            <div className="stat-figure text-primary">
              <FiLock className="text-3xl" />
            </div>
            <div className="stat-title">Desabilitados</div>
            <div className="stat-value">
              {funcionarios.filter((f) => f.statusTexto === "Desabilitado").length}
            </div>
          </div>
        </div>
      </div>

      {/* Tabela */}
      <Tabela
        data={funcionarios}
        columns={columns}
        exportFileName="funcionarios"
        initialSorting={[
          { id: "statusTexto", desc: true },
          { id: "nome", desc: false },
        ]}
      />
    </div>
  );
}