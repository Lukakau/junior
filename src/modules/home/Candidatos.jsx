import { useState, useEffect } from "react";
import {
  FiUser,
  FiPlus,
  FiEdit,
  FiEye,
  FiTrash2,
  FiCopy, // Adicione FiCopy
} from "react-icons/fi";
import Select from "@/components/Select";
import Input from "@/components/Input";

const STORAGE_KEY = "funcionarios_candidatos";

const statusOptions = [
  { value: "novo", label: "Novo", color: "primary" },
  { value: "em_contato", label: "Em Contato", color: "info" },
  { value: "sem_interesse", label: "Sem Interesse", color: "warning" },
  { value: "desclassificado", label: "Desclassificado", color: "error" },
  { value: "indisponivel", label: "Indisponível", color: "neutral" },
  { value: "em_entrevista", label: "Em Entrevista", color: "success" },
];

const sexoOptions = [
  { value: "masculino", label: "Masculino" },
  { value: "feminino", label: "Feminino" },
  { value: "outro", label: "Outro" },
];

const escolaridadeOptions = [
  { value: "medio_completo", label: "Ensino Médio Completo" },
  { value: "superior_completo", label: "Ensino Superior Completo" },
  { value: "medio_incompleto", label: "Ensino Médio Incompleto" },
  { value: "superior_incompleto", label: "Ensino Superior Incompleto" },
  { value: "fundamental_completo", label: "Ensino Fundamental Completo" },
  { value: "fundamental_incompleto", label: "Ensino Fundamental Incompleto" },
];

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

// Função para permitir apenas números no input desejado
function onlyNumbers(str) {
  return str.replace(/\D/g, "");
}

// Função para formatar telefone
function formatPhone(str) {
  const nums = onlyNumbers(str).slice(0, 11);
  if (nums.length === 0) return "";
  if (nums.length <= 2) return `(${nums}`;
  if (nums.length <= 7) return `(${nums.slice(0, 2)}) ${nums.slice(2)}`;
  return `(${nums.slice(0, 2)}) ${nums.slice(2, 7)}-${nums.slice(7)}`;
}

// Função para formatar CPF
function formatCPF(str) {
  const nums = onlyNumbers(str).slice(0, 11);
  if (nums.length === 0) return "";
  if (nums.length <= 3) return nums;
  if (nums.length <= 6) return `${nums.slice(0, 3)}.${nums.slice(3)}`;
  if (nums.length <= 9) return `${nums.slice(0, 3)}.${nums.slice(3, 6)}.${nums.slice(6)}`;
  return `${nums.slice(0, 3)}.${nums.slice(3, 6)}.${nums.slice(6, 9)}-${nums.slice(9)}`;
}

export default function Candidatos() {
  const [funcionarios, setFuncionarios] = useLocalStorage(STORAGE_KEY, []);
  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [viewId, setViewId] = useState(null);
  const [showMotivo, setShowMotivo] = useState(false);
  const [form, setForm] = useState({
    nome: "",
    dtNascimento: "",
    cpf: "",
    telefone1: "",
    telefone2: "",
    sexo: "",
    escolaridade: "",
    status: statusOptions[0].value,
    motivoStatus: "", // <-- novo campo
  });

  // Limpa o form ao abrir a modal
  const openModal = (func = null) => {
    if (func) {
      setForm({
        id: func.id,
        nome: func.nome,
        dtNascimento: func.dtNascimento,
        cpf: func.cpf,
        telefone1: func.telefone1,
        telefone2: func.telefone2,
        sexo: func.sexo,
        escolaridade: func.escolaridade,
        status: func.status,
        motivoStatus: func.motivoStatus || "",
      });
      setEditId(func.id);
      setViewId(null);
    } else {
      setForm({
        nome: "",
        dtNascimento: "",
        cpf: "",
        telefone1: "",
        telefone2: "",
        sexo: "",
        escolaridade: "",
        status: statusOptions[0].value,
        motivoStatus: "",
      });
      setEditId(null);
      setViewId(null);
    }
    setModalOpen(true);
    setTimeout(() => {
      if (!viewId) document.getElementById("nomeInput")?.focus();
    }, 100);
    document.getElementById("modal_funcionario").showModal();
  };

  // Abre modal somente visualização
  const openViewModal = (func) => {
    setForm({
      id: func.id,
      nome: func.nome,
      dtNascimento: func.dtNascimento,
      cpf: func.cpf,
      telefone1: func.telefone1,
      telefone2: func.telefone2,
      sexo: func.sexo,
      escolaridade: func.escolaridade,
      status: func.status,
      motivoStatus: func.motivoStatus || "",
    });
    setEditId(null);
    setViewId(func.id);
    setModalOpen(true);
    document.getElementById("modal_funcionario").showModal();
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditId(null);
    setViewId(null);
    document.getElementById("modal_funcionario").close();
  };

  const handleChange = (field, value) => {
    // Limites de caracteres
    if (field === "nome" && value.length > 60) return;
    if (field === "cpf") value = onlyNumbers(value).slice(0, 11);
    if (field === "telefone1") value = formatPhone(value);
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    // Validação simples de telefone e CPF
    if (form.cpf.length !== 11) {
      alert("CPF inválido. Deve conter 11 números.");
      return;
    }
    if (onlyNumbers(form.telefone1).length < 10) {
      alert("Telefone deve ter DDD e número válido.");
      return;
    }
    if (!/^\d{2}\/\d{2}\/\d{4}$/.test(form.dtNascimento)) {
      alert("Data de nascimento deve estar no formato DD/MM/AAAA.");
      return;
    }
    if (editId) {
      setFuncionarios((prev) =>
        prev.map((f) =>
          f.id === editId ? { ...f, ...form, id: editId } : f
        )
      );
    } else {
      setFuncionarios((prev) => [
        {
          id: Date.now(),
          ...form,
        },
        ...prev,
      ]);
    }
    closeModal();
  };

  // Excluir funcionário
  const handleDelete = (id) => {
    if (window.confirm("Tem certeza que deseja excluir este funcionário?")) {
      setFuncionarios((prev) => prev.filter((f) => f.id !== id));
      closeModal();
    }
  };

  // Helper para cor do status
  const getStatusBadge = (status) => {
    const opt = statusOptions.find((s) => s.value === status);
    return (
      <span className={`badge badge-${opt?.color || "outline"}`}>
        {opt?.label || status}
      </span>
    );
  };

  // Impede fechar ao clicar fora apenas na edição/criação
  useEffect(() => {
    const modal = document.getElementById("modal_funcionario");
    if (!modal) return;
    const prevent = (e) => e.preventDefault();
    if (!viewId) {
      modal.addEventListener("cancel", prevent);
    } else {
      modal.removeEventListener("cancel", prevent);
    };
    return () => {
      modal.removeEventListener("cancel", prevent);
    };
  }, [viewId, modalOpen]);

  // Campos readonly para visualização
  const renderInput = (props) =>
    viewId
      ? (
        <Input
          {...props}
          readOnly
          tabIndex={-1}
          autoFocus={false}
          onFocus={e => e.target.blur()}
        />
      )
      : <Input {...props} autoFocus={false} />;

  const renderSelect = (props) =>
    viewId
      ? (
        <Select
          {...props}
          isDisabled
          tabIndex={-1}
          className="caret-transparent"
          components={{
            DropdownIndicator: () => null,
            IndicatorSeparator: () => null,
            MenuList: (menuProps) => (
              <div style={{ maxHeight: 180, overflowY: "auto" }}>
                {menuProps.children}
              </div>
            ),
          }}
          menuIsOpen={false}
        />
      )
      : (
        <Select
          {...props}
          className="caret-transparent"
          components={{
            MenuList: (menuProps) => (
              <div style={{ maxHeight: 180, overflowY: "auto" }}>
                {menuProps.children}
              </div>
            ),
          }}
        />
      );

  // Helper para renderizar campo de texto com botão de copiar na visualização
  const renderCopyableField = ({ label, value, id, copyValue }) => (
    <div className="w-full flex items-center gap-2">
      <div className="flex-1">
        <label className="block text-xs text-base-content/70 font-semibold mb-1">{label}</label>
        <div className="flex items-center gap-2 min-h-[2.5rem]">
          {value}
          <button
            type="button"
            className="text-base-content/70 hover:text-primary"
            title={`Copiar ${label}`}
            onClick={() => navigator.clipboard.writeText(copyValue ?? (typeof value === "string" ? value : ""))}
            tabIndex={-1}
          >
            <FiCopy size={18} />
          </button>
        </div>
      </div>
    </div>
  );

  // Helper para textarea com copiar
  const renderCopyableTextarea = ({ label, value }) => (
    <div className="w-full flex items-start gap-2">
      <div className="flex-1">
        <label className="block text-xs text-base-content/70 font-semibold mb-1">{label}</label>
        <textarea
          className="textarea textarea-bordered w-full"
          value={value}
          readOnly
          rows={3}
          placeholder="Descreva o motivo do status..."
          style={{ resize: "none" }}
        />
      </div>
      <button
        type="button"
        className="text-base-content/70 hover:text-primary mt-8"
        title={`Copiar ${label}`}
        onClick={() => navigator.clipboard.writeText(value || "")}
        tabIndex={-1}
      >
        <FiCopy size={18} />
      </button>
    </div>
  );

  useEffect(() => {
    if (!editId) setShowMotivo(false);
  }, [viewId, editId, modalOpen]);

  return (
    <div className="bg-base-100 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="flex text-3xl font-bold text-base-content">
          Cadastro de Candidatos
        </h1>
        <button
          className="btn btn-primary"
          onClick={() => openModal()}
        >
          <FiPlus /> Novo Funcionário
        </button>
      </div>

      {/* Modal */}
      <dialog id="modal_funcionario" className="modal">
        <form
          method="dialog"
          className="modal-box"
          onSubmit={handleSubmit}
          autoComplete="off"
          onKeyDown={e => {
            if (e.key === "Escape" && !viewId) e.preventDefault();
          }}
        >
          <h3 className="font-bold text-lg mb-4 text-center">
            {viewId
              ? "Visualizar Funcionário"
              : editId
              ? "Editar Funcionário"
              : "Novo Funcionário"}
          </h3>
          <div className="flex flex-col gap-4 items-center p-5 overflow-y-auto max-h-[70vh]">
            {viewId ? (
              <>
                {renderCopyableField({ label: "Nome", value: form.nome, id: "nomeInput" })}
                {/* Data de Nascimento sem botão de copiar */}
                <div className="w-full">
                  <label className="block text-xs text-base-content/70 font-semibold mb-1">
                    Data de Nascimento
                  </label>
                  <div className="min-h-[2.5rem] flex items-center">
                    {form.dtNascimento}
                  </div>
                </div>
                {/* CPF com copiar */}
                {renderCopyableField({ label: "CPF", value: formatCPF(form.cpf) })}
                {/* Telefone com copiar */}
                {renderCopyableField({ label: "Telefone", value: form.telefone1 })}
                {/* Sexo sem copiar */}
                <div className="w-full">
                  <label className="block text-xs text-base-content/70 font-semibold mb-1">
                    Sexo
                  </label>
                  <div className="min-h-[2.5rem] flex items-center">
                    {sexoOptions.find((opt) => opt.value === form.sexo)?.label || ""}
                  </div>
                </div>
                {/* Escolaridade sem copiar */}
                <div className="w-full">
                  <label className="block text-xs text-base-content/70 font-semibold mb-1">
                    Escolaridade
                  </label>
                  <div className="min-h-[2.5rem] flex items-center">
                    {escolaridadeOptions.find((opt) => opt.value === form.escolaridade)?.label || ""}
                  </div>
                </div>
                {/* Status sem copiar */}
                <div className="w-full">
                  <label className="block text-xs text-base-content/70 font-semibold mb-1">
                    Status
                  </label>
                  <div className="min-h-[2.5rem] flex items-center">
                    {getStatusBadge(form.status)}
                  </div>
                </div>
                {/* Motivo só aparece se status !== "novo" */}
                {form.status !== "novo" &&
                  renderCopyableTextarea({ label: "Motivo do Status", value: form.motivoStatus })}
                {/* Telefone 2 com copiar, se existir */}
                {form.telefone2 &&
                  renderCopyableField({ label: "Telefone 2", value: form.telefone2 })}
              </>
            ) : (
              <>
                <div>
                  <label className="block text-xs text-base-content/70 font-semibold mb-1">Nome</label>
                  {renderInput({
                    id: "nomeInput",
                    label: undefined,
                    placeholder: "Digite o nome...",
                    value: form.nome,
                    onChange: (e) => handleChange("nome", e.target.value),
                    required: true,
                    maxLength: 60,
                    autoComplete: "nope" // ou "nope"
                  })}
                </div>
                <div>
                  <label className="block text-xs text-base-content/70 font-semibold mb-1">Data de Nascimento</label>
                  {renderInput({
                    label: undefined,
                    type: "text",
                    placeholder: "DD/MM/AAAA",
                    value: form.dtNascimento,
                    onChange: (e) => {
                      let v = e.target.value.replace(/\D/g, "").slice(0, 8);
                      // Formata para DD/MM/AAAA
                      if (v.length > 4) v = v.replace(/(\d{2})(\d{2})(\d{1,4})/, "$1/$2/$3");
                      else if (v.length > 2) v = v.replace(/(\d{2})(\d{1,2})/, "$1/$2");
                      setForm((prev) => ({ ...prev, dtNascimento: v }));
                    },
                    required: true,
                    maxLength: 10,
                    inputMode: "numeric",
                    autoComplete: "new-password"
                  })}
                </div>
                <div>
                  <label className="block text-xs text-base-content/70 font-semibold mb-1">CPF</label>
                  {renderInput({
                    label: undefined,
                    placeholder: "Digite o CPF (somente números)...",
                    value: formatCPF(form.cpf),
                    onChange: (e) => handleChange("cpf", e.target.value),
                    required: true,
                    maxLength: 14, // 000.000.000-00
                    inputMode: "numeric",
                    autoComplete: "new-password"
                  })}
                </div>
                <div>
                  <label className="block text-xs text-base-content/70 font-semibold mb-1">Telefone</label>
                  {renderInput({
                    label: undefined,
                    placeholder: "Digite o telefone com DDD...",
                    value: form.telefone1,
                    onChange: (e) => handleChange("telefone1", e.target.value),
                    required: true,
                    maxLength: 15,
                    inputMode: "tel",
                    autoComplete: "nope"
                  })}
                </div>
                <div>
                  <label className="block text-xs text-base-content/70 font-semibold mb-1">Sexo</label>
                  {renderSelect({
                    label: undefined,
                    options: sexoOptions,
                    value: sexoOptions.find((opt) => opt.value === form.sexo) || null,
                    onChange: (opt) => handleChange("sexo", opt?.value || ""),
                    placeholder: "Selecione o sexo",
                    required: true,
                  })}
                </div>
                <div>
                  <label className="block text-xs text-base-content/70 font-semibold mb-1">Escolaridade</label>
                  {renderSelect({
                    label: undefined,
                    options: escolaridadeOptions,
                    value:
                      escolaridadeOptions.find((opt) => opt.value === form.escolaridade) ||
                      null,
                    onChange: (opt) => handleChange("escolaridade", opt?.value || ""),
                    placeholder: "Selecione a escolaridade",
                    required: true,
                  })}
                </div>
                <div>
                  <label className="block text-xs text-base-content/70 font-semibold mb-1">Status</label>
                  {renderSelect({
                    label: undefined,
                    options: statusOptions.map((opt) => ({
                      ...opt,
                      className: `badge badge-${opt.color}`,
                    })),
                    value: statusOptions.find((opt) => opt.value === form.status),
                    onChange: (opt) => {
                      handleChange("status", opt?.value || "");
                      if (editId || !viewId) setShowMotivo(true); // Mostra motivo ao editar status
                    },
                    required: true,
                    getOptionLabel: (opt) => (
                      <span className={`badge badge-${opt.color}`}>{opt.label}</span>
                    ),
                    onFocus: undefined,
                    onClick: viewId
                      ? () => setShowMotivo((v) => !v) // Toggle motivo ao clicar no status em visualização
                      : undefined,
                  })}
                </div>
                {/* Motivo do Status só aparece se status for diferente de "novo" */}
                {form.status !== "novo" && (editId || viewId) && (
                  <div className="w-full">
                    <label className="block text-xs text-base-content/70 font-semibold mb-1">
                      Motivo do Status
                    </label>
                    <textarea
                      className="textarea textarea-bordered w-full"
                      value={form.motivoStatus}
                      onChange={e => handleChange("motivoStatus", e.target.value)}
                      readOnly={!!viewId}
                      rows={3}
                      placeholder="Descreva o motivo do status..."
                      autoFocus={false}
                    />
                  </div>
                )}
                {/* Telefone 2 só aparece na visualização */}
                {viewId && form.telefone2 && (
                  <div>
                    <label className="block text-xs text-base-content/70 font-semibold mb-1">Telefone 2</label>
                    <Input
                      label={undefined}
                      value={form.telefone2}
                      readOnly
                      tabIndex={-1}
                      autoFocus={false}
                      onFocus={e => e.target.blur()}
                    />
                  </div>
                )}
              </>
            )}
          </div>
          <div className="modal-action">
            {!viewId && (
              <button type="submit" className="btn btn-primary">
                Salvar
              </button>
            )}
            {viewId && (
              <button
                type="button"
                className="btn bg-red-100 text-red-700 border-none hover:bg-red-200"
                onClick={() => handleDelete(form.id)}
                tabIndex={0}
                title="Excluir"
              >
                <FiTrash2 />
              </button>
            )}
            <button type="button" className="btn" onClick={closeModal}>
              {viewId ? "Fechar" : "Cancelar"}
            </button>
          </div>
        </form>
      </dialog>

      {/* Lista de funcionários cadastrados */}
      <div className="mt-8">
        <h2 className="text-xl font-semibold mb-2">Funcionários cadastrados</h2>
        {funcionarios.length === 0 ? (
          <div className="text-base-content/60">Nenhum funcionário cadastrado.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table w-full">
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Data Nasc.</th>
                  <th>CPF</th>
                  <th>Telefone</th>
                  <th>Sexo</th>
                  <th>Escolaridade</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {funcionarios.map((f) => (
                  <tr
                    key={f.id}
                    className="cursor-pointer hover:bg-base-200"
                    onClick={e => {
                      // Evita abrir ao clicar nos botões de ação
                      if (
                        e.target.closest("button") ||
                        e.target.closest("svg")
                      )
                        return;
                      openViewModal(f);
                    }}
                  >
                    <td>{f.nome}</td>
                    <td>{f.dtNascimento}</td>
                    <td>{formatCPF(f.cpf)}</td>
                    <td>{f.telefone1}</td>
                    <td>{sexoOptions.find((s) => s.value === f.sexo)?.label || ""}</td>
                    <td>
                      {escolaridadeOptions.find((e) => e.value === f.escolaridade)?.label || ""}
                    </td>
                    <td>{getStatusBadge(f.status)}</td>
                    <td className="flex gap-1">
                      <button
                        className="btn btn-ghost btn-xs"
                        onClick={e => {
                          e.stopPropagation();
                          openModal(f);
                        }}
                        title="Editar"
                      >
                        <FiEdit />
                      </button>
                      <button
                        className="btn btn-ghost btn-xs"
                        onClick={e => {
                          e.stopPropagation();
                          openViewModal(f);
                        }}
                        title="Visualizar"
                      >
                        <FiEye />
                      </button>
                      <button
                        className="btn btn-xs bg-red-100 text-red-700 border-none hover:bg-red-200"
                        onClick={e => {
                          e.stopPropagation();
                          handleDelete(f.id);
                        }}
                        title="Excluir"
                      >
                        <FiTrash2 />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
