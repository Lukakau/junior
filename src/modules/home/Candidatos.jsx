import { useState, useEffect, useCallback, useMemo } from "react";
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

const statusOptions = [
  { value: "NEW", label: "Novo Candidato", color: "primary" },
  { value: "INTERVIEW_SCHEDULED", label: "Entrevista Agendada", color: "warning" },
  { value: "CONTACTED", label: "Contato Inicial", color: "info" },
  { value: "DECLINED", label: "Vaga Rejeitada", color: "warning" },
  { value: "DECLASSIFIED_FOREVER", label: "Desclassificado Permanente", color: "error" },
  { value: "NO_PHONE", label: "Sem Contato", color: "neutral" },
  { value: "DOCUMENTATION", label: "Documentação", color: "info" },
  { value: "HIRED", label: "Contratado", color: "success" },
  { value: "DECLASSIFIED_TEMP", label: "Desclassificado", color: "error" },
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

const onlyNumbers = (str) => str ? str.replace(/\D/g, "") : "";

const formatPhone = (str) => {
  if (!str) return "";
  const nums = onlyNumbers(str).slice(0, 11);
  if (nums.length <= 2) return `(${nums}`;
  if (nums.length <= 7) return `(${nums.slice(0, 2)}) ${nums.slice(2)}`;
  return `(${nums.slice(0, 2)}) ${nums.slice(2, 7)}-${nums.slice(7)}`;
};

const formatCPF = (str) => {
  if (!str) return "";
  const nums = onlyNumbers(str).slice(0, 11);
  if (nums.length <= 3) return nums;
  if (nums.length <= 6) return `${nums.slice(0, 3)}.${nums.slice(3)}`;
  if (nums.length <= 9) return `${nums.slice(0, 3)}.${nums.slice(3, 6)}.${nums.slice(6)}`;
  return `${nums.slice(0, 3)}.${nums.slice(3, 6)}.${nums.slice(6, 9)}-${nums.slice(9)}`;
};

const calcularIdade = (dataNascimento) => {
  if (!dataNascimento || dataNascimento.length < 10) return "";
  const [dia, mes, ano] = dataNascimento.split('/').map(Number);
  const hoje = new Date();
  const dataNasc = new Date(ano, mes - 1, dia);
  let idade = hoje.getFullYear() - dataNasc.getFullYear();
  const mesAtual = hoje.getMonth();
  const diaAtual = hoje.getDate();
  if (mesAtual < mes - 1 || (mesAtual === mes - 1 && diaAtual < dia)) idade--;
  return `${idade} anos`;
};

const validarIdade = (dataNascimento) => {
  if (!dataNascimento || dataNascimento.length < 10) return { valida: false, erro: "" };
  
  const [dia, mes, ano] = dataNascimento.split('/').map(Number);
  const hoje = new Date();
  const dataNasc = new Date(ano, mes - 1, dia);
  
  if (isNaN(dataNasc.getTime())) return { valida: false, erro: "Data de nascimento inválida." };
  
  let idade = hoje.getFullYear() - dataNasc.getFullYear();
  const mesAtual = hoje.getMonth();
  const diaAtual = hoje.getDate();
  
  if (mesAtual < mes - 1 || (mesAtual === mes - 1 && diaAtual < dia)) idade--;
  
  if (idade < 0) return { valida: false, erro: "Data de nascimento não pode ser no futuro." };
  if (idade > 100) return { valida: false, erro: "Idade não pode ser superior a 100 anos." };
  
  return { valida: true, erro: "" };
};

const apiRequest = async (endpoint, options = {}) => {
  const url = `${API_BASE_URL}${endpoint}`;
  try {
    const response = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
      ...options
    });
    if (!response.ok) throw new Error(`Erro: ${response.status}`);
    return response.json();
  } catch (error) {
    console.error('Erro na requisição:', error);
    throw error;
  }
};

const convertToApiFormat = (formData) => {
  const [day, month, year] = formData.dtNascimento.split('/');
  const apiData = {
    nome: formData.nome,
    telefone1: onlyNumbers(formData.telefone1),
    telefone2: onlyNumbers(formData.telefone2 || ""),
    dataNascimento: `${year}-${month}-${day}`,
    genero: formData.sexo,
    reservista: formData.reservista || false,
    escolaridade: escolaridadeOptions.find(opt => opt.value === formData.escolaridade)?.label || "",
    status: formData.status
  };

  const cpfNumbers = onlyNumbers(formData.cpf);
  if (cpfNumbers && cpfNumbers.length === 11) apiData.cpf = cpfNumbers;
  if (formData.observacao?.trim()) apiData.observacao = formData.observacao;

  return apiData;
};

const convertFromApiFormat = (apiData) => {
  // Se apiData for null ou undefined, retorna objeto vazio
  if (!apiData) {
    return {
      nome: "", 
      dtNascimento: "", 
      cpf: "", 
      telefone1: "", 
      telefone2: "",
      sexo: "", 
      escolaridade: "", 
      status: statusOptions[0].value, 
      reservista: null, 
      observacao: "",
      observacoes: []
    };
  }

  const [year, month, day] = apiData.dataNascimento ? apiData.dataNascimento.split('-') : ['', '', ''];
  const escolaridadeValue = escolaridadeOptions.find(opt => opt.label === apiData.escolaridade)?.value || "";
  
  return {
    id: apiData.id,
    nome: apiData.nome || "",
    dtNascimento: apiData.dataNascimento ? `${day}/${month}/${year}` : "",
    cpf: apiData.cpf || "",
    telefone1: formatPhone(apiData.telefone1 || ""),
    telefone2: formatPhone(apiData.telefone2 || ""),
    sexo: apiData.genero || "",
    escolaridade: escolaridadeValue,
    status: apiData.status || statusOptions[0].value,
    reservista: apiData.reservista || false,
    observacao: apiData.observacao || "",
    observacoes: apiData.observacoes || []
  };
};

const getStatusBadge = (status) => {
  const opt = statusOptions.find((s) => s.value === status);
  return <span className={`badge badge-${opt?.color || "outline"}`}>{opt?.label || status}</span>;
};

// Estilos customizados para centralizar o Select
const customStyles = {
  control: (provided) => ({
    ...provided,
    textAlign: 'center',
  }),
  singleValue: (provided) => ({
    ...provided,
    textAlign: 'center',
  }),
  placeholder: (provided) => ({
    ...provided,
    textAlign: 'center',
  }),
  menu: (provided) => ({
    ...provided,
    textAlign: 'center',
  }),
};

export default function Candidatos() {
  const [candidatos, setCandidatos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modals, setModals] = useState({
    visualizar: false,
    editar: false,
    status: false,
    entrevistas: false
  });
  const [selectedData, setSelectedData] = useState({
    candidato: null,
    entrevista: null,
    historico: []
  });
  const [formState, setFormState] = useState({
    form: {
      nome: "", dtNascimento: "", cpf: "", telefone1: "", telefone2: "",
      sexo: "", escolaridade: "", status: statusOptions[0].value, 
      reservista: null, observacao: ""
    },
    editId: null,
    newStatus: "",
    observacaoStatus: ""
  });
  const [validationErrors, setValidationErrors] = useState({});
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
  const [pageData, setPageData] = useState({ pageCount: 0, totalCount: 0 });

  const fetchCandidatos = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const { pageIndex, pageSize } = pagination;
      const data = await apiRequest(`/candidates?limit=${pageSize}&page=${pageIndex + 1}`);
      
      if (data?.data) {
        setCandidatos(data.data);
        setPageData({ pageCount: data.totalPages, totalCount: data.count });
      } else {
        setError('Formato de dados inválido');
        setCandidatos([]);
        setPageData({ pageCount: 0, totalCount: 0 });
      }
    } catch (error) {
      setError('Erro ao carregar candidatos');
      setCandidatos([]);
      setPageData({ pageCount: 0, totalCount: 0 });
    } finally {
      setLoading(false);
    }
  }, [pagination]);

  useEffect(() => { fetchCandidatos(); }, [fetchCandidatos]);

  const isPhoneDuplicate = useCallback((phone, currentId = null) => {
    const cleanPhone = onlyNumbers(phone);
    return candidatos.some(f => onlyNumbers(f.telefone1) === cleanPhone && f.id !== currentId);
  }, [candidatos]);

  const openEditModal = useCallback((candidato) => {
    setSelectedData(prev => ({ ...prev, candidato }));
    setFormState(prev => ({
      ...prev,
      form: convertFromApiFormat(candidato),
      editId: candidato?.id || null
    }));
    setValidationErrors({});
    setModals(prev => ({ ...prev, editar: true }));
  }, []);

  const openViewModal = async (candidato) => {
    setSelectedData(prev => ({ ...prev, candidato }));
    try {
      const history = await apiRequest(`/candidates/${candidato.id}/history`);
      setSelectedData(prev => ({ ...prev, historico: history }));
    } catch (error) {
      setSelectedData(prev => ({ ...prev, historico: [] }));
    }
    setModals(prev => ({ ...prev, visualizar: true }));
  };

  const closeModal = useCallback((modalName = null) => {
    if (modalName) {
      setModals(prev => ({ ...prev, [modalName]: false }));
    } else {
      setModals({ visualizar: false, editar: false, status: false, entrevistas: false });
    }
    setValidationErrors({});
  }, []);

  const handleChange = useCallback((field, value) => {
    if (field === "nome" && value.length > 60) return;
    if (field === "cpf") value = onlyNumbers(value).slice(0, 11);
    if (field === "telefone1" || field === "telefone2") value = formatPhone(value);
    
    if (validationErrors[field]) {
      setValidationErrors(prev => ({ ...prev, [field]: undefined }));
    }
    
    setFormState(prev => ({ 
      ...prev, 
      form: { ...prev.form, [field]: value } 
    }));
  }, [validationErrors]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const errors = {};
    const validacaoIdade = validarIdade(formState.form.dtNascimento);
    if (!validacaoIdade.valida) errors.dtNascimento = validacaoIdade.erro;
    
    if (formState.form.sexo === "MASCULINO" && formState.form.reservista === null) {
      errors.reservista = "Por favor, informe se possui reservista.";
    }

    const cpfNumbers = onlyNumbers(formState.form.cpf);
    if (cpfNumbers && cpfNumbers.length !== 11) errors.cpf = "CPF inválido.";

    if (onlyNumbers(formState.form.telefone1).length < 10) {
      errors.telefone1 = "Telefone deve ter DDD e número válido.";
    }
    
    if (isPhoneDuplicate(formState.form.telefone1, formState.editId)) {
      errors.telefone1 = "Já existe um candidato cadastrado com este telefone principal.";
    }
    
    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }
    
    try {
      const apiData = convertToApiFormat(formState.form);
      const url = formState.editId ? `/candidates/${formState.editId}` : '/candidates';
      const method = formState.editId ? 'PATCH' : 'POST';

      await apiRequest(url, { method, body: JSON.stringify(apiData) });
      await fetchCandidatos();
      closeModal();
    } catch (error) {
      if (error.message.includes("telefone") || error.message.includes("phone")) {
        setValidationErrors({ telefone1: "Telefone principal já cadastrado." });
      } else {
        alert('Erro ao salvar candidato: ' + error.message);
      }
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm("Tem certeza que deseja excluir este candidato?")) {
      try {
        await apiRequest(`/candidates/${id}`, { method: 'DELETE' });
        await fetchCandidatos();
        closeModal();
      } catch (error) {
        alert('Erro ao excluir candidato');
      }
    }
  };

  const abrirModalEntrevistas = async () => {
    try {
      const data = await apiRequest(`/interviews?page=1&limit=10`);
      setSelectedData(prev => ({ ...prev, entrevistas: Array.isArray(data) ? data : data.data || [] }));
    } catch (error) {
      console.error('Erro ao carregar entrevistas:', error);
    }
    setModals(prev => ({ ...prev, entrevistas: true, editar: false }));
  };

  const agendarEntrevista = async () => {
    if (!selectedData.candidato || !selectedData.entrevista) return;
    
    try {
      await apiRequest(`/interviews/${selectedData.entrevista.id}/schedule-candidate/${selectedData.candidato.id}`, {
        method: 'PATCH',
      });      
      await apiRequest(`/candidates/${selectedData.candidato.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: 'INTERVIEW_SCHEDULED',
          observacao: `Agendado para entrevista em ${selectedData.entrevista.data_hora}`
        }),
      });
      await fetchCandidatos();
      setModals(prev => ({ ...prev, entrevistas: false }));
      setSelectedData(prev => ({ ...prev, entrevista: null }));
    } catch (error) {
      alert('Erro ao agendar entrevista: ' + error.message);
    }
  };

  const openStatusModal = () => {
    setFormState(prev => ({ 
      ...prev, 
      newStatus: selectedData.candidato?.status || "", 
      observacaoStatus: "" 
    }));
    setModals(prev => ({ ...prev, status: true, editar: false }));
  };

  const handleStatusUpdate = async () => {
    if (!selectedData.candidato || !formState.newStatus) return;
    if (formState.newStatus === "INTERVIEW_SCHEDULED") {
      abrirModalEntrevistas();
      return;
    }
    
    try {
      await apiRequest(`/candidates/${selectedData.candidato.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: formState.newStatus,
          observacao: formState.observacaoStatus
        }),
      });
      await fetchCandidatos();
      setModals(prev => ({ ...prev, status: false }));
    } catch (error) {
      alert('Erro ao atualizar status: ' + error.message);
    }
  };

  const tableData = useMemo(() => candidatos.map(f => ({
    ...f,
    idade: f.dataNascimento ? calcularIdade(f.dataNascimento.split('-').reverse().join('/')) : '',
    cpfFormatado: formatCPF(f.cpf || ""),
    statusValue: f.status
  })), [candidatos]);

  const columns = useMemo(() => [
    {
      accessorKey: "nome",
      header: "Nome",
      size: 200,
      cell: (info) => (
        <div 
          className="cursor-pointer hover:bg-neutral-700 hover:rounded px-2 py-1 transition-colors duration-200"
          onClick={() => openEditModal(info.row.original)}
        >
          {info.getValue()}
        </div>
      )
    },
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
            <button className="btn btn-ghost btn-xs" onClick={() => openViewModal(candidato)} title="Visualizar">
              <FaEye size={14} />
            </button>
          </span>
        );
      },
      size: 80
    },
  ], [openEditModal]);

  const renderInput = (props) => (
    <Input {...props} autoFocus={false} className={`text-center ${props.className || ''}`} />
  );

  const renderSelect = (props) => (
    <Select 
      {...props} 
      styles={customStyles}
      className="text-center"
    />
  );

  return (
    <div className="bg-base-100 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-base-content">Cadastro de Candidatos</h1>
        <button className="btn btn-primary btn-sm" onClick={() => openEditModal(null)}>
          <FiPlus size={16} /> Novo Candidato
        </button>
      </div>

      {/* Modal de Visualizar */}
      <dialog className="modal" open={modals.visualizar} onClose={() => closeModal('visualizar')}>
        <div className="modal-box max-w-3xl">
          <h3 className="font-bold text-lg mb-4 text-center">Visualizar Candidato</h3>
          
          {selectedData.candidato && (
            <div className="space-y-6">
              {/* Dados do Candidato */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4 px-30">
                <div className="text-center">
                  <label className="block text-xs text-base-content/70 font-semibold mb-1">Nome</label>
                  <div className="min-h-[2.5rem] flex items-center justify-center">{selectedData.candidato.nome}</div>
                </div>
                <div className="text-center">
                  <label className="block text-xs text-base-content/70 font-semibold mb-1">Idade</label>
                  <div className="min-h-[2.5rem] flex items-center justify-center">
                    {calcularIdade(selectedData.candidato.dataNascimento.split('-').reverse().join('/'))}
                  </div>
                </div>
                {selectedData.candidato.cpf && (
                  <div className="text-center">
                    <label className="block text-xs text-base-content/70 font-semibold mb-1">CPF</label>
                    <div className="min-h-[2.5rem] flex items-center justify-center">{formatCPF(selectedData.candidato.cpf)}</div>
                  </div>
                )}
                <div className="text-center">
                  <label className="block text-xs text-base-content/70 font-semibold mb-1">Telefone</label>
                  <div className="min-h-[2.5rem] flex items-center justify-center">{formatPhone(selectedData.candidato.telefone1)}</div>
                </div>
                <div className="text-center">
                  <label className="block text-xs text-base-content/70 font-semibold mb-1">Sexo</label>
                  <div className="min-h-[2.5rem] flex items-center justify-center">
                    {sexoOptions.find((opt) => opt.value === selectedData.candidato.genero)?.label || ""}
                  </div>
                </div>
                <div className="text-center">
                  <label className="block text-xs text-base-content/70 font-semibold mb-1">Escolaridade</label>
                  <div className="min-h-[2.5rem] flex items-center justify-center">
                    {escolaridadeOptions.find((opt) => opt.label === selectedData.candidato.escolaridade)?.label || ""}
                  </div>
                </div>
                <div className="text-center">
                  <label className="block text-xs text-base-content/70 font-semibold mb-1">Status</label>
                  <div className="min-h-[2.5rem] flex items-center justify-center">
                    {getStatusBadge(selectedData.candidato.status)}
                  </div>
                </div>
                {selectedData.candidato.genero === "MASCULINO" && (
                  <div className="text-center">
                    <label className="block text-xs text-base-content/70 font-semibold mb-1">Reservista</label>
                    <div className="min-h-[2.5rem] flex items-center justify-center">
                      {selectedData.candidato.reservista ? "Sim" : "Não"}
                    </div>
                  </div>
                )}
              </div>

              {/* Histórico */}
              <div>
                <h4 className="font-bold text-md mb-3 flex items-center gap-2 justify-center">
                  <FiList /> Histórico de Alterações
                </h4>
                <div className="overflow-y-auto max-h-60 border rounded-lg p-3">
                  {selectedData.historico.length > 0 ? (
                    selectedData.historico.map((item) => (
                      <div key={item.id} className="border-b border-base-300 py-3 last:border-b-0 text-center">
                        <div className="flex justify-between items-start mb-2">
                          <strong className="text-sm">
                            {statusOptions.find(s => s.value === item.status)?.label || item.status}
                          </strong>
                          <span className="text-xs text-base-content/60">
                            {new Date(item.data_evento).toLocaleString('pt-BR')}
                          </span>
                        </div>
                        {item.observacao && (
                          <p className="text-sm"><strong>Observação:</strong> {item.observacao}</p>
                        )}
                        {item.responsavel && (
                          <p className="text-sm"><strong>Responsável:</strong> {item.responsavel}</p>
                        )}
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-4 text-base-content/60">Nenhum histórico encontrado.</div>
                  )}
                </div>
              </div>

              {/* Ações */}
              <div className="modal-action justify-center">
                <button
                  className="btn btn-sm bg-red-100 text-red-700 border-none hover:bg-red-200"
                  onClick={() => handleDelete(selectedData.candidato.id)}
                >
                  <FiTrash2 size={16} /> Excluir Candidato
                </button>
                <button className="btn btn-sm" onClick={() => closeModal('visualizar')}>
                  Fechar
                </button>
              </div>
            </div>
          )}
        </div>
      </dialog>

      {/* Modal de Status */}
      <dialog className="modal" open={modals.status} onClose={() => closeModal('status')}>
        <div className="modal-box">
          <h3 className="font-bold text-lg mb-4 text-center">Alterar Status</h3>
          <p className="mb-4 text-center">Alterando status para: {selectedData.candidato?.nome}</p>
          
          <div className="form-control w-full mb-4">
            <label className="label justify-center"><span className="label-text">Novo Status</span></label>
            <Select
              options={statusOptions}
              value={statusOptions.find(opt => opt.value === formState.newStatus) || null}
              onChange={(opt) => setFormState(prev => ({ ...prev, newStatus: opt.value }))}
              placeholder="Selecione o status"
              styles={customStyles}
            />
          </div>
          
          {formState.newStatus !== "INTERVIEW_SCHEDULED" && (
            <div className="form-control w-full mb-4">
              <label className="label justify-center">
                <span className="label-text">Observação</span>
                <span className="label-text-alt">obrigatória</span>
              </label>
              <textarea 
                className="textarea textarea-bordered h-24 text-center" 
                placeholder="Digite a observação"
                value={formState.observacaoStatus}
                onChange={(e) => setFormState(prev => ({ ...prev, observacaoStatus: e.target.value }))}
                required
              />
            </div>
          )}
          
          <div className="modal-action justify-center">
            <button 
              className="btn btn-primary btn-sm" 
              onClick={handleStatusUpdate}
              disabled={!formState.newStatus || (formState.newStatus !== "INTERVIEW_SCHEDULED" && !formState.observacaoStatus.trim())}
            >
              Confirmar
            </button>
            <button className="btn btn-sm" onClick={() => closeModal('status')}>Cancelar</button>
          </div>
        </div>
      </dialog>

      {/* Modal de Entrevistas */}
      <dialog className="modal" open={modals.entrevistas} onClose={() => closeModal('entrevistas')}>
        <div className="modal-box">
          <h3 className="font-bold text-lg mb-4 text-center">Selecionar Entrevista</h3>
          
          <div className="overflow-y-auto max-h-96">
            {selectedData.entrevistas?.length > 0 ? selectedData.entrevistas.map((entrevista) => (
              <div
                key={entrevista.id}
                className={`p-3 mb-2 border rounded-lg cursor-pointer text-center ${
                  selectedData.entrevista?.id === entrevista.id ? 'bg-primary text-primary-content' : 'hover:bg-base-200'
                }`}
                onClick={() => setSelectedData(prev => ({ ...prev, entrevista }))}
              >
                <div className="font-semibold">
                  {new Date(entrevista.data_hora).toLocaleDateString('pt-BR')} -{' '}
                  {new Date(entrevista.data_hora).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                </div>
                <div className="text-sm">{entrevista.observacao || 'Sem observação'}</div>
              </div>
            )) : <div className="text-center py-4 text-base-content/60">Nenhuma entrevista disponível</div>}
          </div>
          
          <div className="modal-action justify-center">
            <button className="btn btn-primary btn-sm" onClick={agendarEntrevista} disabled={!selectedData.entrevista}>
              Confirmar Agendamento
            </button>
            <button className="btn btn-sm" onClick={() => closeModal('entrevistas')}>Cancelar</button>
          </div>
        </div>
      </dialog>

      {/* Modal de Editar */}
      <dialog className="modal" open={modals.editar} onClose={() => closeModal('editar')}>
        <form className="modal-box" onSubmit={handleSubmit} autoComplete="off">
          <h3 className="font-bold text-lg mb-4 text-center">
            {formState.editId ? "Editar Candidato" : "Novo Candidato"}
          </h3>
          
          <div className="flex flex-col gap-4 p-5 overflow-y-auto max-h-[70vh]">
            <div className="w-full text-center">
              <label className="block text-xs text-base-content/70 font-semibold mb-1">Nome</label>
              {renderInput({
                placeholder: "Digite o nome...",
                value: formState.form.nome,
                onChange: (e) => handleChange("nome", e.target.value),
                required: true,
                maxLength: 60
              })}
            </div>
            <div className="w-full text-center">
              <label className="block text-xs text-base-content/70 font-semibold mb-1">Data de Nascimento</label>
              {renderInput({
                type: "text",
                placeholder: "DD/MM/AAAA",
                value: formState.form.dtNascimento,
                onChange: (e) => {
                  let v = e.target.value.replace(/\D/g, "").slice(0, 8);
                  if (v.length > 4) v = v.replace(/(\d{2})(\d{2})(\d{1,4})/, "$1/$2/$3");
                  else if (v.length > 2) v = v.replace(/(\d{2})(\d{1,2})/, "$1/$2");
                  handleChange("dtNascimento", v);
                },
                className: validationErrors.dtNascimento ? "input-error" : ""
              })}
              {validationErrors.dtNascimento && (
                <div className="text-error text-xs mt-1 flex items-center gap-1 justify-center">
                  <FiAlertCircle size={14} />{validationErrors.dtNascimento}
                </div>
              )}
            </div>
            <div className="w-full text-center">
              <label className="block text-xs text-base-content/70 font-semibold mb-1">CPF (Opcional)</label>
              {renderInput({
                placeholder: "Digite o CPF...",
                value: formatCPF(formState.form.cpf),
                onChange: (e) => handleChange("cpf", e.target.value),
                maxLength: 14
              })}
            </div>
            <div className="w-full text-center">
              <label className="block text-xs text-base-content/70 font-semibold mb-1">Telefone</label>
              {renderInput({
                placeholder: "Digite o telefone com DDD...",
                value: formState.form.telefone1,
                onChange: (e) => handleChange("telefone1", e.target.value),
                required: true,
                maxLength: 15,
                className: validationErrors.telefone1 ? "input-error" : ""
              })}
              {validationErrors.telefone1 && (
                <div className="text-error text-xs mt-1 flex items-center gap-1 justify-center">
                  <FiAlertCircle size={14} />{validationErrors.telefone1}
                </div>
              )}
            </div>
            <div className="flex items-center flex-col w-full text-center">
              <label className="block text-xs text-base-content/70 font-semibold mb-1">Sexo</label>
              {renderSelect({
                options: sexoOptions,
                value: sexoOptions.find((opt) => opt.value === formState.form.sexo) || null,
                onChange: (opt) => handleChange("sexo", opt?.value || ""),
                placeholder: "Selecione o sexo",
                required: true,
              })}
            </div>
            {formState.form.sexo === "MASCULINO" && (
              <div className="w-full text-center">
                <label className="block text-xs text-base-content/70 font-semibold mb-1">Reservista</label>
                <div className="flex gap-2 justify-center"> 
                  <button type="button" className={`btn btn-sm ${formState.form.reservista === true ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => handleChange("reservista", true)}>Sim</button>
                  <button type="button" className={`btn btn-sm ${formState.form.reservista === false ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => handleChange("reservista", false)}>Não</button>
                </div>
                {validationErrors.reservista && <div className="text-error text-xs mt-1 text-center">{validationErrors.reservista}</div>}
              </div>
            )}
            <div className="flex items-center flex-col w-full text-center">
              <label className="block text-xs text-base-content/70 font-semibold mb-1">Escolaridade</label>
              {renderSelect({
                options: escolaridadeOptions,
                value: escolaridadeOptions.find((opt) => opt.value === formState.form.escolaridade) || null,
                onChange: (opt) => handleChange("escolaridade", opt?.value || ""),
                placeholder: "Selecione a escolaridade",
                required: true,
              })}
            </div>
            <div className="flex items-center flex-col w-full text-center">
              <label className="block text-xs text-base-content/70 font-semibold mb-1">Status</label>
              {renderSelect({
                options: statusOptions,
                value: statusOptions.find((opt) => opt.value === formState.form.status) || null,
                onChange: (opt) => handleChange("status", opt?.value || ""),
                placeholder: "Selecione o status",
                required: true,
              })}
            </div>
          </div>
          
          <div className="modal-action flex-wrap gap-2 justify-center">
            <button type="submit" className="btn btn-primary btn-sm">Salvar</button>
            <button
              type="button"
              className="btn btn-sm btn-success"
              onClick={openStatusModal}
            >
              <FiCalendar size={16} /> Alterar Status
            </button>
            <button
              type="button"
              className="btn btn-sm btn-info"
              onClick={abrirModalEntrevistas}
            >
              <FiCalendar size={16} /> Agendar Entrevista
            </button>
            <button
              type="button"
              className="btn btn-sm bg-red-100 text-red-700 border-none hover:bg-red-200"
              onClick={() => handleDelete(formState.editId)}
            >
              <FiTrash2 size={16} /> Excluir
            </button>
            <button type="button" className="btn btn-sm" onClick={() => closeModal('editar')}>Cancelar</button>
          </div>
        </form>
      </dialog>

      <div className="mt-8">
        <h2 className="text-xl font-semibold mb-2">Candidatos cadastrados</h2>
        
        {error && (
          <div className="alert alert-error mb-4">
            <span>{error}</span>
            <button className="btn btn-sm" onClick={fetchCandidatos}>Tentar Novamente</button>
          </div>
        )}
        
        {loading ? <div className="text-base-content/60">Carregando...</div> : 
         !Array.isArray(candidatos) ? <div className="text-base-content/60">Erro: Dados inválidos</div> :
         candidatos.length === 0 ? <div className="text-base-content/60">Nenhum candidato cadastrado.</div> : (
          <div className="bg-base-100 rounded-lg shadow">
            <Tabela
              data={tableData}
              columns={columns}
              enableRowSelection={false}
              enableFilters={true}
              enablePagination={true}
              enableSorting={true}
              enableGlobalFilter={true}
              manualPagination={true}
              pagination={pagination}
              onPaginationChange={setPagination}
              pageCount={pageData.pageCount}
              rowCount={pageData.totalCount}
              initialState={{ density: 'compact' }}
            />
          </div>
        )}
      </div>
    </div>
  );
}