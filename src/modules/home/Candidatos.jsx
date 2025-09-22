import { useState, useEffect } from "react";
import {
  FiUser,
  FiPlus,
  FiEdit,
  FiEye,
  FiTrash2,
  FiCopy,
  FiAlertCircle,
  FiList,
  FiCalendar,
} from "react-icons/fi";
import Select from "@/components/Select";
import Input from "@/components/Input";
import Tabela from "@/components/Tabela";
import { FaEye, FaPencilAlt, FaTrashAlt } from "react-icons/fa";

const API_BASE_URL = "http://172.32.1.74:3000";

// Opções atualizadas para corresponder aos enums da API
const statusOptions = [
  { value: "NEW", label: "Novo Candidato", color: "primary" },
  { value: "INTERVIEW_SCHEDULED", label: "Entrevista Agendada", color: "success" },
  { value: "CONTACTED", label: "Contato Inicial", color: "info" },
  { value: "DECLINED", label: "Vaga Rejeitada", color: "warning" },
  { value: "DECLASSIFIED_FOREVER", label: "Desclassificado Permanente", color: "error" },
  { value: "NO_PHONE", label: "Sem Contato", color: "neutral" },
  { value: "DOCUMENTATION", label: "Documentação", color: "success" },
  { value: "HIRED", label: "Contratado", color: "success" },
  { value: "DECLASSIFIED_TEMP", label: "Desclassificado", color: "warning" },
  { value: "DATABASE", label: "Banco de Talentos", color: "info" },
];

const sexoOptions = [
  { value: "MASCULINO", label: "Masculino" },
  { value: "FEMININO", label: "Feminino" },
  { value: "OUTRO", label: "Outro" },
];

const escolaridadeOptions = [
  { value: "MEDIO_COMPLETO", label: "Médio Completo" },
  { value: "FUNDAMENTAL_COMPLETO", label: "Fundamental Completo" },
  { value: "SUPERIOR_COMPLETO", label: "Superior Completo" },
  { value: "MEDIO_INCOMPLETO", label: "Médio Incompleto" },
  { value: "FUNDAMENTAL_INCOMPLETO", label: "Fundamental Incompleto" },
  { value: "SUPERIOR_INCOMPLETO", label: "Superior Incompleto" },
  { value: "POS_GRADUACAO", label: "Pós-graduação" },
  { value: "MESTRADO", label: "Mestrado" },
  { value: "DOUTORADO", label: "Doutorado" },
];

// Função para permitir apenas números - CORRIGIDA
function onlyNumbers(str) {
  if (str === null || str === undefined) return "";
  return str.replace(/\D/g, "");
}

// Função para formatar telefone - CORRIGIDA
function formatPhone(str) {
  if (str === null || str === undefined) return "";
  const nums = onlyNumbers(str).slice(0, 11);
  if (nums.length === 0) return "";
  if (nums.length <= 2) return `(${nums}`;
  if (nums.length <= 7) return `(${nums.slice(0, 2)}) ${nums.slice(2)}`;
  return `(${nums.slice(0, 2)}) ${nums.slice(2, 7)}-${nums.slice(7)}`;
}

// Função para formatar CPF - CORRIGIDA
function formatCPF(str) {
  if (str === null || str === undefined) return "";
  const nums = onlyNumbers(str).slice(0, 11);
  if (nums.length === 0) return "";
  if (nums.length <= 3) return nums;
  if (nums.length <= 6) return `${nums.slice(0, 3)}.${nums.slice(3)}`;
  if (nums.length <= 9) return `${nums.slice(0, 3)}.${nums.slice(3, 6)}.${nums.slice(6)}`;
  return `${nums.slice(0, 3)}.${nums.slice(3, 6)}.${nums.slice(6, 9)}-${nums.slice(9)}`;
}

// Função para calcular idade a partir de DD/MM/AAAA - CORRIGIDA
function calcularIdade(dataNascimento) {
  if (!dataNascimento || dataNascimento.length < 10) return "";
  
  const [dia, mes, ano] = dataNascimento.split('/').map(Number);
  const hoje = new Date();
  const dataNasc = new Date(ano, mes - 1, dia);
  
  let idade = hoje.getFullYear() - dataNasc.getFullYear();
  const mesAtual = hoje.getMonth();
  const diaAtual = hoje.getDate();
  
  if (mesAtual < mes - 1 || (mesAtual === mes - 1 && diaAtual < dia)) {
    idade--;
  }
  
  return `${idade} anos`;
}

// Função para fazer chamadas à API
async function apiRequest(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  const defaultOptions = {
    headers: {
      'Content-Type': 'application/json',
    },
  };
  try {
    const response = await fetch(url, { ...defaultOptions, ...options });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `Erro na API: ${response.status}`);
    }
    
    return response.json();
  } catch (error) {
    console.error('Erro na requisição:', error);
    throw error;
  }
}

// Função para converter dados do formulário para o formato da API - CORRIGIDA
const convertToApiFormat = (formData) => {
  // Converter data do formato DD/MM/AAAA para AAAA-MM-DD
  const [day, month, year] = formData.dtNascimento.split('/');
  const dataNascimento = `${year}-${month}-${day}`;
  
  // Criar objeto base sem CPF
  const apiData = {
    nome: formData.nome,
    telefone1: onlyNumbers(formData.telefone1),
    telefone2: onlyNumbers(formData.telefone2 || ""),
    dataNascimento,
    genero: formData.sexo,
    reservista: formData.reservista || false,
    escolaridade: escolaridadeOptions.find(opt => opt.value === formData.escolaridade)?.label || "",
    status: formData.status
  };

  // Adicionar CPF apenas se preenchido corretamente
  const cpfNumbers = onlyNumbers(formData.cpf);
  if (cpfNumbers && cpfNumbers.length === 11) {
    apiData.cpf = cpfNumbers;
  }

  // Adicionar observação apenas se existir e não estiver vazia
  if (formData.observacao && formData.observacao.trim() !== "") {
    apiData.observacao = formData.observacao;
  }

  return apiData;
};

// Função para converter dados da API para o formato do formulário - CORRIGIDA
const convertFromApiFormat = (apiData) => {
  // Converter data do formato AAAA-MM-DD para DD/MM/AAAA
  const [year, month, day] = apiData.dataNascimento.split('-');
  const dtNascimento = `${day}/${month}/${year}`;
  
  // Encontrar o valor correspondente na escolaridadeOptions
  const escolaridadeValue = escolaridadeOptions.find(
    opt => opt.label === apiData.escolaridade
  )?.value || "";
  
  return {
    id: apiData.id,
    nome: apiData.nome,
    dtNascimento,
    cpf: apiData.cpf || "", // Garante que não seja null
    telefone1: formatPhone(apiData.telefone1),
    telefone2: formatPhone(apiData.telefone2 || ""),
    sexo: apiData.genero,
    escolaridade: escolaridadeValue,
    status: apiData.status,
    reservista: apiData.reservista || false,
    observacao: apiData.observacao || "", // Garante que observacao seja uma string
    observacoes: apiData.observacoes || []
  };
};

export default function Candidatos() {
  const [funcionarios, setFuncionarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [entrevistasModalOpen, setEntrevistasModalOpen] = useState(false);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [entrevistasDisponiveis, setEntrevistasDisponiveis] = useState([]);
  const [entrevistaSelecionada, setEntrevistaSelecionada] = useState(null);
  const [candidateHistory, setCandidateHistory] = useState([]);
  const [editId, setEditId] = useState(null);
  const [viewId, setViewId] = useState(null);
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [newStatus, setNewStatus] = useState("");
  const [observacao, setObservacao] = useState("");
  const [form, setForm] = useState({
    nome: "",
    dtNascimento: "",
    cpf: "",
    telefone1: "",
    telefone2: "",
    sexo: "",
    escolaridade: "",
    status: statusOptions[0].value,
    reservista: null, // Alterado para null para forçar a seleção
    observacao: "",
  });
  const [validationErrors, setValidationErrors] = useState({});
  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize: 10,
  });
  const [pageCount, setPageCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);

  // Carregar candidatos da API
  useEffect(() => {
    fetchCandidatos();
  }, [pagination.pageIndex, pagination.pageSize]);

  // Efeito para resetar reservista quando o sexo não for masculino
  useEffect(() => {
    if (form.sexo !== "MASCULINO") {
      setForm(prev => ({ ...prev, reservista: false }));
    } else if (form.reservista === false) {
      // Se for masculino mas ainda não foi definido, manter como null
      setForm(prev => ({ ...prev, reservista: null }));
    }
  }, [form.sexo]);

  // Limpar erros de validação quando o modal é fechado ou aberto
  useEffect(() => {
    if (!modalOpen) {
      setValidationErrors({});
    }
  }, [modalOpen]);

  const fetchCandidatos = async () => {
    try {
      setLoading(true);
      setError(null);
      const { pageIndex, pageSize } = pagination;
      const page = pageIndex + 1; // A API começa na página 1
      const data = await apiRequest(`/candidates?limit=${pageSize}&page=${page}`);
      
      // Verificar se a resposta tem a estrutura esperada
      if (data && Array.isArray(data.data)) {
        setFuncionarios(data.data);
        setTotalCount(data.count);
        setPageCount(data.totalPages);
      } else {
        console.error('Resposta da API não é um array:', data);
        setError('Formato de dados inválido recebido da API');
        setFuncionarios([]);
        setTotalCount(0);
        setPageCount(0);
      }
    } catch (error) {
      console.error('Erro ao carregar candidatos:', error);
      setError('Erro ao carregar candidatos. Verifique a conexão com a API.');
      setFuncionarios([]);
      setTotalCount(0);
      setPageCount(0);
    } finally {
      setLoading(false);
    }
  };

  // Função para verificar se já existe um telefone cadastrado
  const isPhoneDuplicate = (phone, currentId = null) => {
    const cleanPhone = onlyNumbers(phone);
    return funcionarios.some(
      f => onlyNumbers(f.telefone1) === cleanPhone && f.id !== currentId
    );
  };

  // Função para buscar o histórico do candidato
  const fetchCandidateHistory = async (candidateId) => {
    try {
      const history = await apiRequest(`/candidates/${candidateId}/history`);
      setCandidateHistory(history);
      setHistoryModalOpen(true);
      document.getElementById("modal_historico").showModal();
    } catch (error) {
      console.error('Erro ao carregar histórico:', error);
      alert('Erro ao carregar histórico do candidato');
    }
  };

  // Função para abrir a modal de entrevistas
  const abrirModalEntrevistas = async (candidato) => {
    setSelectedCandidate(candidato);
    
    try {
      // Buscar entrevistas disponíveis
      const response = await fetch(`${API_BASE_URL}/interviews?page=1&limit=10`);
      if (response.ok) {
        const data = await response.json();
        setEntrevistasDisponiveis(Array.isArray(data) ? data : data.data || []);
      }
    } catch (error) {
      console.error('Erro ao carregar entrevistas:', error);
    }
    
    setEntrevistasModalOpen(true);
    document.getElementById("modal_entrevistas").showModal();
  };

  // Função para agendar candidato em entrevista
  const agendarEntrevista = async () => {
    if (!selectedCandidate || !entrevistaSelecionada) return;
    
    try {
      // Relacionar o candidato à entrevista
      const response = await apiRequest(`/interviews/${entrevistaSelecionada.id}/schedule-candidate/${selectedCandidate.id}`, {
        method: 'PATCH',
      });
      
      // Atualizar status do candidato para INTERVIEW_SCHEDULED
      await apiRequest(`/candidates/${selectedCandidate.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: 'INTERVIEW_SCHEDULED',
          observacao: `Agendado para entrevista em ${entrevistaSelecionada.data_hora}`
        }),
      });
      
      await fetchCandidatos();
      setEntrevistasModalOpen(false);
      setEntrevistaSelecionada(null);
      document.getElementById("modal_entrevistas").close();
    } catch (error) {
      console.error('Erro ao agendar entrevista:', error);
      alert('Erro ao agendar entrevista: ' + error.message);
    }
  };

  // Abrir modal para alterar status
  const openStatusModal = (candidate) => {
    setSelectedCandidate(candidate);
    setNewStatus(candidate.status);
    setObservacao("");
    setStatusModalOpen(true);
    document.getElementById("modal_status").showModal();
  };

  // Fechar modal de status
  const closeStatusModal = () => {
    setStatusModalOpen(false);
    setSelectedCandidate(null);
    setNewStatus("");
    setObservacao("");
    document.getElementById("modal_status").close();
  };

  // Atualizar status do candidato
  const handleStatusUpdate = async () => {
    if (!selectedCandidate || !newStatus) return;
    
    // Se for INTERVIEW_SCHEDULED, abrir modal de entrevistas
    if (newStatus === "INTERVIEW_SCHEDULED") {
      closeStatusModal();
      abrirModalEntrevistas(selectedCandidate);
      return;
    }
    
    try {
      await apiRequest(`/candidates/${selectedCandidate.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: newStatus,
          observacao: observacao
        }),
      });
      
      // Atualizar a lista de candidatos
      await fetchCandidatos();
      closeStatusModal();
    } catch (error) {
      console.error('Erro ao atualizar status:', error);
      alert('Erro ao atualizar status: ' + error.message);
    }
  };

  // Limpa o form ao abrir a modal
  const openModal = (func = null) => {
    if (func) {
      setForm(convertFromApiFormat(func));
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
        reservista: null, // Alterado para null para forçar a seleção
        observacao: "",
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
    setForm(convertFromApiFormat(func));
    setEditId(null);
    setViewId(func.id);
    setModalOpen(true);
    document.getElementById("modal_funcionario").showModal();
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditId(null);
    setViewId(null);
    setValidationErrors({});
    document.getElementById("modal_funcionario").close();
  };

  const handleChange = (field, value) => {
    // Limites de caracteres
    if (field === "nome" && value.length > 60) return;
    if (field === "cpf") value = onlyNumbers(value).slice(0, 11);
    if (field === "telefone1") value = formatPhone(value);
    if (field === "telefone2") value = formatPhone(value);
    
    // Limpar erro de validação do campo quando o usuário começar a editar
    if (validationErrors[field]) {
      setValidationErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
    
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validação do reservista para sexo masculino
    const errors = {};
    if (form.sexo === "MASCULINO" && form.reservista === null) {
      errors.reservista = "Por favor, informe se possui reservista.";
    }
    
    // Validação de campos obrigatórios
    const cpfNumbers = onlyNumbers(form.cpf);
    if (cpfNumbers && cpfNumbers.length !== 11) {
      errors.cpf = "CPF inválido.";
    }
    
    // Validação de telefone (CPF não é mais obrigatório)
    if (onlyNumbers(form.telefone1).length < 10) {
      errors.telefone1 = "Telefone deve ter DDD e número válido.";
    }
    
    if (!/^\d{2}\/\d{2}\/\d{4}$/.test(form.dtNascimento)) {
      errors.dtNascimento = "Data de nascimento deve estar no formato DD/MM/AAAA.";
    }
    
    // Verificar duplicatas antes de enviar
    const cleanPhone = onlyNumbers(form.telefone1);
    if (isPhoneDuplicate(cleanPhone, editId)) {
      errors.telefone1 = "Já existe um candidato cadastrado com este telefone principal.";
    }
    
    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      
      // Rolar para o primeiro campo avecado
      const firstErrorField = Object.keys(errors)[0];
      setTimeout(() => {
        document.getElementById(firstErrorField)?.focus();
      }, 100);
      
      return;
    }
    
    try {
      const apiData = convertToApiFormat(form);
      
      if (editId) {
        // Atualizar candidato existente
        await apiRequest(`/candidates/${editId}`, {
          method: 'PATCH',
          body: JSON.stringify(apiData),
        });
      } else {
        // Criar novo candidato
        await apiRequest('/candidates/', {
          method: 'POST',
          body: JSON.stringify(apiData),
        });
      }
      
      // Recarregar a lista de candidatos
      await fetchCandidatos();
      closeModal();
    } catch (error) {
      console.error('Erro ao salvar candidato:', error);
      
      // Verificar se o erro é de duplicata (mesmo após a validação frontend)
      if (error.message.includes("telefone") || error.message.includes("phone")) {
        setValidationErrors({ telefone1: "Telefone principal já cadastrado no sistema." });
        setTimeout(() => {
          document.getElementById("telefone1")?.focus();
        }, 100);
      } else {
        alert('Erro ao salvar candidato: ' + error.message);
      }
    }
  };

  // Excluir funcionário
  const handleDelete = async (id) => {
    if (window.confirm("Tem certeza que deseja excluir este candidato?")) {
      try {
        await apiRequest(`/candidates/${id}`, {
          method: 'DELETE',
        });
        await fetchCandidatos();
        closeModal();
      } catch (error) {
        console.error('Erro ao excluir candidato:', error);
        alert('Erro ao excluir candidato');
      }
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
      
      const handleCancel = (e) => {
        if (!viewId) {
          e.preventDefault();
        }
      };
      
      modal.addEventListener("cancel", handleCancel);
      
      return () => {
        modal.removeEventListener("cancel", handleCancel);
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

  // Preparar dados para a tabela - CORRIGIDA
  const tableData = funcionarios.map(f => {
    const idade = f.dataNascimento ? 
      calcularIdade(f.dataNascimento.split('-').reverse().join('/')) : '';
    
    return {
      ...f,
      idade,
      cpfFormatado: formatCPF(f.cpf || ""), // Garante que não seja null
      statusValue: f.status
    };
  });

  // Definir colunas para a tabela
  const columns = [
    { accessorKey: "nome", header: "Nome", size: 200 },
    { accessorKey: "idade", header: "Idade", size: 80 },
    { accessorKey: "cpfFormatado", header: "CPF", size: 140 },
    { 
      accessorKey: "statusValue", 
      header: "Status", 
      cell: (info) => getStatusBadge(info.getValue()),
      size: 180
    },
    {
      accessorKey: "actions",
      header: "Ações",
      cell: (info) => {
        const candidato = info.row.original;
        return (
          <span className="flex gap-1">
            <button
              className="btn btn-ghost btn-xs tooltip"
              data-tip="Visualizar"
              onClick={() => openViewModal(candidato)}
            >
              <FaEye size={14} />
            </button>
            <button
              className="btn btn-ghost btn-xs tooltip"
              data-tip="Editar"
              onClick={() => openModal(candidato)}
            >
              <FaPencilAlt size={14} />
            </button>
            <button
              className="btn btn-ghost btn-xs tooltip"
              data-tip="Alterar Status"
              onClick={() => openStatusModal(candidato)}
            >
              <FiCalendar size={14} />
            </button>
            <button
              className="btn btn-ghost btn-xs tooltip"
              data-tip="Mostrar Histórico"
              onClick={() => fetchCandidateHistory(candidato.id)}
            >
              <FiList size={14} />
            </button>
            <button
              className="btn btn-ghost btn-xs text-error tooltip"
              data-tip="Excluir"
              onClick={() => handleDelete(candidato.id)}
            >
              <FaTrashAlt size={14} />
            </button>
          </span>
        );
      },
      size: 180
    },
  ];

  // Função para manipular mudança de paginação
  const handlePaginationChange = (updater) => {
    setPagination(updater);
  };

  return (
    <div className="bg-base-100 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="flex text-3xl font-bold text-base-content">
          Cadastro de Candidatos
        </h1>
        <button
          className="btn btn-primary btn-sm"
          onClick={() => openModal()}
        >
          <FiPlus size={16} /> Novo Candidato
        </button>
      </div>

      {/* Modal de Histórico */}
      <dialog id="modal_historico" className="modal">
        <div className="modal-box">
          <h3 className="font-bold text-lg mb-4">Histórico de Alterações</h3>
          <div className="overflow-y-auto max-h-96">
            {candidateHistory.length > 0 ? (
              candidateHistory.map((item) => (
                <div key={item.id} className="border-b border-base-300 py-3">
                  <div className="flex justify-between">
                    <strong>{statusOptions.find(s => s.value === item.status)?.label || item.status}</strong>
                    <span className="text-sm">{new Date(item.data_evento).toLocaleString('pt-BR')}</span>
                  </div>
                  <p><strong>Responsável:</strong> {item.responsavel}</p>
                  <p><strong>Observação:</strong> {item.observacao}</p>
                </div>
              ))
            ) : (
              <div className="text-center py-4">Nenhum histórico encontrado.</div>
            )}
          </div>
          <div className="modal-action">
            <button className="btn btn-sm" onClick={() => document.getElementById('modal_historico').close()}>
              Fechar
            </button>
          </div>
        </div>
      </dialog>

      {/* Modal de Status */}
      <dialog id="modal_status" className="modal">
        <div className="modal-box">
          <h3 className="font-bold text-lg mb-4">Alterar Status</h3>
          <p className="mb-4">Alterando status para: {selectedCandidate?.nome}</p>
          
          <div className="form-control w-full mb-4">
            <label className="label">
              <span className="label-text">Novo Status</span>
            </label>
            <Select
              options={statusOptions}
              value={statusOptions.find(opt => opt.value === newStatus) || null}
              onChange={(opt) => setNewStatus(opt.value)}
              placeholder="Selecione o status"
              getOptionLabel={(opt) => (
                <span className={`badge badge-${opt.color}`}>{opt.label}</span>
              )}
              components={{
                MenuList: (menuProps) => (
                  <div style={{ maxHeight: 180, overflowY: "auto" }}>
                    {menuProps.children}
                  </div>
                ),
              }}
            />
          </div>
          
          {newStatus !== "INTERVIEW_SCHEDULED" && (
            <div className="form-control w-full mb-4">
              <label className="label">
                <span className="label-text">Observação</span>
                <span className="label-text-alt">obrigatória</span>
              </label>
              <textarea 
                className="textarea textarea-bordered h-24" 
                placeholder="Digite a observação para a mudança de status"
                value={observacao}
                onChange={(e) => setObservacao(e.target.value)}
                required
              />
            </div>
          )}
          
          <div className="modal-action">
            <button 
              className="btn btn-primary btn-sm" 
              onClick={handleStatusUpdate}
              disabled={!newStatus || (newStatus !== "INTERVIEW_SCHEDULED" && !observacao.trim())}
            >
              Confirmar
            </button>
            <button className="btn btn-sm" onClick={closeStatusModal}>
              Cancelar
            </button>
          </div>
        </div>
      </dialog>

      {/* Modal de Entrevistas */}
      <dialog id="modal_entrevistas" className="modal">
        <div className="modal-box">
          <h3 className="font-bold text-lg mb-4">Selecionar Entrevista</h3>
          
          <div className="overflow-y-auto max-h-96">
            {entrevistasDisponiveis.length > 0 ? (
              entrevistasDisponiveis.map((entrevista) => (
                <div
                  key={entrevista.id}
                  className={`p-3 mb-2 border rounded-lg cursor-pointer ${
                    entrevistaSelecionada?.id === entrevista.id ? 'bg-primary text-primary-content' : 'hover:bg-base-200'
                  }`}
                  onClick={() => setEntrevistaSelecionada(entrevista)}
                >
                  <div className="font-semibold">
                    {new Date(entrevista.data_hora).toLocaleDateString('pt-BR')} -{' '}
                    {new Date(entrevista.data_hora).toLocaleTimeString('pt-BR', { 
                      hour: '2-digit', 
                      minute: '2-digit' 
                    })}
                  </div>
                  <div className="text-sm">{entrevista.observacao || 'Sem observação'}</div>
                </div>
              ))
            ) : (
              <div className="text-center py-4 text-base-content/60">
                Nenhuma entrevista disponível
              </div>
            )}
          </div>
          
          <div className="modal-action">
            <button
              className="btn btn-primary btn-sm"
              onClick={agendarEntrevista}
              disabled={!entrevistaSelecionada}
            >
              Confirmar Agendamento
            </button>
            <button
              className="btn btn-sm"
              onClick={() => {
                setEntrevistasModalOpen(false);
                document.getElementById("modal_entrevistas").close();
              }}
            >
              Cancelar
            </button>
          </div>
        </div>
      </dialog>

      {/* Modal de Candidato */}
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
              ? "Visualizar Candidato"
              : editId
              ? "Editar Candidato"
              : "Novo Candidato"}
          </h3>
          <div className="flex flex-col gap-4 items-center p-5 overflow-y-auto max-h-[70vh]">
            {viewId ? (
              <>
                {renderCopyableField({ label: "Nome", value: form.nome, id: "nomeInput" })}
                {/* Idade */}
                <div className="w-full">
                  <label className="block text-xs text-base-content/70 font-semibold mb-1">
                    Idade
                  </label>
                  <div className="min-h-[2.5rem] flex items-center">
                    {calcularIdade(form.dtNascimento)}
                  </div>
                </div>
                {/* CPF com copiar */}
                {form.cpf && renderCopyableField({ label: "CPF", value: formatCPF(form.cpf) })}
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
                {/* Observações */}
                {form.observacoes && form.observacoes.length > 0 && (
                  <div className="w-full">
                    <label className="block text-xs text-base-content/70 font-semibold mb-1">
                      Observações
                    </label>
                    <div className="border rounded p-3 max-h-40 overflow-y-auto">
                      {form.observacoes.map((obs, index) => (
                        <div key={index} className="text-sm mb-2 p-2 bg-base-200 rounded">
                          {obs}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {/* Reservista - só aparece se for masculino */}
                {form.sexo === "MASCULINO" && (
                  <div className="w-full">
                    <label className="block text-xs text-base-content/70 font-semibold mb-1">
                      Reservista
                    </label>
                    <div className="min-h-[2.5rem] flex items-center">
                      {form.reservista === true ? "Sim" : form.reservista === false ? "Não" : "Não informado"}
                    </div>
                  </div>
                )}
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
                    autoComplete: "nope"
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
                  <label className="block text-xs text-base-content/70 font-semibold mb-1">
                    CPF (Opcional)
                  </label>
                  {renderInput({
                    id: "cpf",
                    label: undefined,
                    placeholder: "Digite o CPF (somente números)...",
                    value: formatCPF(form.cpf),
                    onChange: (e) => handleChange("cpf", e.target.value),
                    required: false,
                    maxLength: 14,
                    inputMode: "numeric",
                    autoComplete: "new-password"
                  })}
                </div>
                <div>
                  <label className="block text-xs text-base-content/70 font-semibold mb-1">Telefone</label>
                  {renderInput({
                    id: "telefone1",
                    label: undefined,
                    placeholder: "Digite o telefone com DDD...",
                    value: form.telefone1,
                    onChange: (e) => handleChange("telefone1", e.target.value),
                    required: true,
                    maxLength: 15,
                    inputMode: "tel",
                    autoComplete: "nope",
                    className: validationErrors.telefone1 ? "input-error" : ""
                  })}
                  {validationErrors.telefone1 && (
                    <div className="text-error text-xs mt-1 flex items-center gap-1">
                      <FiAlertCircle size={14} />
                      {validationErrors.telefone1}
                    </div>
                  )}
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
                
                {/* Reservista - só aparece se for masculino */}
                {/* Reservista - só aparece se for masculino */}
                {form.sexo === "MASCULINO" && (
                  <div className="w-full flex items-center flex-col">
                    <label className="block text-xs text-base-content/70 font-semibold mb-1">
                      Reservista <span className="text-error">*</span>
                    </label>
                    <div className="flex gap-2 justify-center"> {/* Adicionei justify-center aqui */}
                      <button
                        type="button"
                        className={`btn btn-sm ${form.reservista === true ? 'btn-primary' : 'btn-outline'}`}
                        onClick={() => handleChange("reservista", true)}
                      >
                        Sim
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm ${form.reservista === false ? 'btn-primary' : 'btn-outline'}`}
                        onClick={() => handleChange("reservista", false)}
                      >
                        Não
                      </button>
                    </div>
                    {validationErrors.reservista && (
                      <div className="text-error text-xs mt-1 text-center"> {/* Adicionei text-center aqui */}
                        {validationErrors.reservista}
                      </div>
                    )}
                  </div>
                )}
                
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
                {/* Status - apenas exibição para novo candidato */}
                <div className="w-full flex items-center flex-col">
                  <label className="block text-xs text-base-content/70 font-semibold mb-1">Status</label>
                  <div className="min-h-[2.5rem] flex items-center justify-center">
                    {getStatusBadge(form.status)}
                  </div>
                </div>
                {/* Campo de observação para status que exigem observação */}
                {(form.status === "INTERVIEW_SCHEDULED" || form.status === "DECLINED" || 
                  form.status === "DECLASSIFIED_FOREVER" || form.status === "NO_PHONE" || 
                  form.status === "DOCUMENTATION" || form.status === "HIRED" || 
                  form.status === "DECLASSIFIED_TEMP" || form.status === "DATABASE") && (
                  <div className="w-full">
                    <label className="block text-xs text-base-content/70 font-semibold mb-1">
                      Observação <span className="text-error">*</span>
                    </label>
                    {renderInput({
                      label: undefined,
                      placeholder: "Digite uma observação...",
                      value: form.observacao,
                      onChange: (e) => handleChange("observacao", e.target.value),
                      required: true,
                      maxLength: 500,
                      autoComplete: "nope"
                    })}
                  </div>
                )}
                {/* Telefone 2 */}
                <div>
                  <label className="block text-xs text-base-content/70 font-semibold mb-1">Telefone 2 (Opcional)</label>
                  {renderInput({
                    label: undefined,
                    placeholder: "Digite outro telefone (opcional)...",
                    value: form.telefone2,
                    onChange: (e) => handleChange("telefone2", e.target.value),
                    required: false,
                    maxLength: 15,
                    inputMode: "tel",
                    autoComplete: "nope"
                  })}
                </div>
              </>
            )}
          </div>
          <div className="modal-action">
            {!viewId && (
              <button type="submit" className="btn btn-primary btn-sm">
                Salvar
              </button>
            )}
            {viewId && (
              <button
                type="button"
                className="btn btn-sm bg-red-100 text-red-700 border-none hover:bg-red-200"
                onClick={() => handleDelete(form.id)}
                tabIndex={0}
                title="Excluir"
              >
                <FiTrash2 size={16} />
              </button>
            )}
            <button type="button" className="btn btn-sm" onClick={closeModal}>
              {viewId ? "Fechar" : "Cancelar"}
            </button>
          </div>
        </form>
      </dialog>

      {/* Lista de candidatos cadastrados */}
      <div className="mt-8">
        <h2 className="text-xl font-semibold mb-2">Candidatos cadastrados</h2>
        
        {error && (
          <div className="alert alert-error mb-4">
            <span>{error}</span>
            <button className="btn btn-sm" onClick={fetchCandidatos}>Tentar Novamente</button>
          </div>
        )}
        
        {loading ? (
          <div className="text-base-content/60">Carregando...</div>
        ) : !Array.isArray(funcionarios) ? (
          <div className="text-base-content/60">Erro: Dados inválidos recebidos da API</div>
        ) : funcionarios.length === 0 ? (
          <div className="text-base-content/60">Nenhum candidato cadastrado.</div>
        ) : (
          <div className="bg-base-100 rounded-lg shadow">
            <Tabela
              data={tableData}
              columns={columns}
              enableRowSelection={false}
              enableFilters={true}
              enablePagination={true}
              enableSorting={true}
              enableColumnFilters={false}
              enableGlobalFilter={true}
              showColumnFilters={false}
              showToolbar={true}
              initialState={{
                density: 'compact'
              }}
              // CORREÇÃO: Passar as props de paginação corretamente
              manualPagination={true}
              pagination={pagination}
              onPaginationChange={handlePaginationChange}
              pageCount={pageCount}
              rowCount={totalCount}
            />
          </div>
        )}
      </div>
    </div>
  );
}