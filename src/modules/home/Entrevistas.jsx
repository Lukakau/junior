import { useState, useEffect } from "react";
import {
  FiPlus,
  FiEdit,
  FiEye,
  FiTrash2,
  FiUser,
  FiCalendar,
  FiClock,
  FiX,
  FiSearch,
} from "react-icons/fi";
import Select from "@/components/Select";
import Input from "@/components/Input";

const API_BASE_URL = "http://172.32.1.74:3000";

// Função para formatar data no padrão DD/MM/AAAA
function formatarDataInput(str) {
  const nums = str.replace(/\D/g, "").slice(0, 8);
  if (nums.length <= 2) return nums;
  if (nums.length <= 4) return `${nums.slice(0, 2)}/${nums.slice(2)}`;
  return `${nums.slice(0, 2)}/${nums.slice(2, 4)}/${nums.slice(4)}`;
}

// Função para formatar hora no padrão HH:MM
function formatarHoraInput(str) {
  const nums = str.replace(/\D/g, "").slice(0, 4);
  if (nums.length <= 2) return nums;
  return `${nums.slice(0, 2)}:${nums.slice(2)}`;
}

// Função para validar data
function validarData(data) {
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(data)) return false;
  
  const [dia, mes, ano] = data.split('/').map(Number);
  const dataObj = new Date(ano, mes - 1, dia);
  
  return (
    dataObj.getFullYear() === ano &&
    dataObj.getMonth() === mes - 1 &&
    dataObj.getDate() === dia
  );
}

// Função para validar hora
function validarHora(hora) {
  return /^([0-1][0-9]|2[0-3]):([0-5][0-9])$/.test(hora);
}

// Função para formatar CPF
function formatCPF(str) {
  const nums = str.replace(/\D/g, "").slice(0, 11);
  if (nums.length === 0) return "";
  if (nums.length <= 3) return nums;
  if (nums.length <= 6) return `${nums.slice(0, 3)}.${nums.slice(3)}`;
  if (nums.length <= 9) return `${nums.slice(0, 3)}.${nums.slice(3, 6)}.${nums.slice(6)}`;
  return `${nums.slice(0, 3)}.${nums.slice(3, 6)}.${nums.slice(6, 9)}-${nums.slice(9)}`;
}

export default function Entrevistas() {
  const [entrevistas, setEntrevistas] = useState([]);
  const [candidatos, setCandidatos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [viewId, setViewId] = useState(null);
  const [candidatosModalOpen, setCandidatosModalOpen] = useState(false);
  const [candidatosSelecionados, setCandidatosSelecionados] = useState([]);
  const [candidatoVisualizacao, setCandidatoVisualizacao] = useState(null);
  const [validationErrors, setValidationErrors] = useState({});
  const [pesquisaCandidato, setPesquisaCandidato] = useState("");
  const [candidatosSelecionadosModal, setCandidatosSelecionadosModal] = useState([]);
  const [form, setForm] = useState({
    data: "",
    hora: "",
    observacao: "",
  });

  // Carregar entrevistas e candidatos da API
  useEffect(() => {
    fetchEntrevistas();
    fetchCandidatos();
  }, []);

// ... (código anterior)

const fetchEntrevistas = async () => {
  try {
    setLoading(true);
    setError(null);
    const response = await fetch(`${API_BASE_URL}/interviews`);
    
    if (response.status === 404) {
      setEntrevistas([]);
      return;
    }
    
    if (!response.ok) {
      throw new Error('Erro ao carregar entrevistas');
    }
    
    const data = await response.json();
    
    // Verificar se a resposta é um array ou um objeto com propriedade data
    let entrevistasData = [];
    if (Array.isArray(data)) {
      entrevistasData = data;
    } else if (data.data && Array.isArray(data.data)) {
      entrevistasData = data.data;
    } else if (data.interviews && Array.isArray(data.interviews)) {
      entrevistasData = data.interviews;
    } else {
      console.error('Formato de resposta inesperado da API:', data);
      setEntrevistas([]);
      return;
    }
    
    // Para cada entrevista, buscar seus candidatos
    const entrevistasComCandidatos = await Promise.all(
      entrevistasData.map(async (entrevista) => {
        try {
          const responseCandidatos = await fetch(`${API_BASE_URL}/interviews/${entrevista.id}/candidates`);
          if (responseCandidatos.ok) {
            const candidatosData = await responseCandidatos.json();
            return {
              ...entrevista,
              candidatos: candidatosData,
              candidateCount: candidatosData.length
            };
          }
          return {
            ...entrevista,
            candidatos: [],
            candidateCount: 0
          };
        } catch (error) {
          console.error(`Erro ao carregar candidatos da entrevista ${entrevista.id}:`, error);
          return {
            ...entrevista,
            candidatos: [],
            candidateCount: 0
          };
        }
      })
    );
    
    setEntrevistas(entrevistasComCandidatos);
  } catch (error) {
    console.error('Erro ao carregar entrevistas:', error);
    if (!error.message.includes('404')) {
      setError('Erro ao carregar entrevistas. Verifique a conexão com a API.');
    }
    setEntrevistas([]);
  } finally {
    setLoading(false);
  }
};

  const fetchCandidatos = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/candidates`);
      
      if (response.status === 404) {
        setCandidatos([]);
        return;
      }
      
      if (!response.ok) {
        throw new Error('Erro ao carregar candidatos');
      }
      
      const data = await response.json();
      
      // Verificar se a resposta é um array ou tem uma propriedade data
      let candidatosData = [];
      if (Array.isArray(data)) {
        candidatosData = data;
      } else if (data.data && Array.isArray(data.data)) {
        candidatosData = data.data;
      }
      
      // Garantir que cada candidato tenha um id
      const candidatosComIds = candidatosData.map((candidato, index) => ({
        ...candidato,
        id: candidato.id || `temp-${index}`
      }));
      
      setCandidatos(candidatosComIds);
    } catch (error) {
      console.error('Erro ao carregar candidatos:', error);
    }
  };

  // Filtrar candidatos com base na pesquisa
  const filtrarCandidatos = () => {
    if (!pesquisaCandidato) return candidatos;
    
    const termo = pesquisaCandidato.toLowerCase();
    return candidatos.filter(candidato => 
      candidato.nome.toLowerCase().includes(termo) || 
      (candidato.cpf && candidato.cpf.toLowerCase().includes(termo))
    );
  };

  // Abrir modal para criar/editar entrevista
  const openModal = async (entrevista = null) => {
    if (entrevista) {
      // Buscar candidatos da entrevista
      let candidatosDaEntrevista = [];
      try {
        const response = await fetch(`${API_BASE_URL}/interviews/${entrevista.id}/candidates`);
        if (response.ok) {
          candidatosDaEntrevista = await response.json();
        }
      } catch (error) {
        console.error('Erro ao carregar candidatos da entrevista:', error);
      }
      
      // Converter a data/hora ISO para os campos separados
      const dataHora = new Date(entrevista.data_hora);
      const data = dataHora.toLocaleDateString('pt-BR');
      const hora = dataHora.toLocaleTimeString('pt-BR', { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: false 
      });
      
      setForm({
        data: data,
        hora: hora,
        observacao: entrevista.observacao || "",
      });
      setEditId(entrevista.id);
      setCandidatosSelecionados(candidatosDaEntrevista);
    } else {
      setForm({
        data: "",
        hora: "",
        observacao: "",
      });
      setEditId(null);
      setCandidatosSelecionados([]);
    }
    setValidationErrors({});
    setModalOpen(true);
    document.getElementById("modal_entrevista").showModal();
  };

  // Abrir modal somente visualização
  const openViewModal = async (entrevista) => {
    // Buscar candidatos da entrevista
    let candidatosDaEntrevista = [];
    try {
      const response = await fetch(`${API_BASE_URL}/interviews/${entrevista.id}/candidates`);
      if (response.ok) {
        candidatosDaEntrevista = await response.json();
      }
    } catch (error) {
      console.error('Erro ao carregar candidatos da entrevista:', error);
    }
    
    const dataHora = new Date(entrevista.data_hora);
    const data = dataHora.toLocaleDateString('pt-BR');
    const hora = dataHora.toLocaleTimeString('pt-BR', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: false 
    });
    
    setForm({
      data: data,
      hora: hora,
      observacao: entrevista.observacao || "",
    });
    setEditId(null);
    setViewId(entrevista.id);
    setCandidatosSelecionados(candidatosDaEntrevista);
    setModalOpen(true);
    document.getElementById("modal_entrevista").showModal();
  };

  // Fechar modal
  const closeModal = () => {
    setModalOpen(false);
    setEditId(null);
    setViewId(null);
    setValidationErrors({});
    document.getElementById("modal_entrevista").close();
  };

  // Abrir modal de seleção de candidatos
  const openCandidatosModal = () => {
    setPesquisaCandidato("");
    setCandidatosSelecionadosModal([]);
    setCandidatosModalOpen(true);
    document.getElementById("modal_candidatos").showModal();
  };

  // Fechar modal de seleção de candidatos
  const closeCandidatosModal = () => {
    setCandidatosModalOpen(false);
    document.getElementById("modal_candidatos").close();
  };

  // Selecionar/deselecionar candidato no modal
  const toggleSelecaoCandidato = (candidato) => {
    if (candidatosSelecionadosModal.some(c => c.id === candidato.id)) {
      setCandidatosSelecionadosModal(candidatosSelecionadosModal.filter(c => c.id !== candidato.id));
    } else {
      setCandidatosSelecionadosModal([...candidatosSelecionadosModal, candidato]);
    }
  };

  // Adicionar candidatos selecionados à entrevista
  const adicionarCandidatosSelecionados = () => {
    // Filtrar candidatos que ainda não foram adicionados
    const novosCandidatos = candidatosSelecionadosModal.filter(
      candidato => !candidatosSelecionados.some(c => c.id === candidato.id)
    );
    
    setCandidatosSelecionados([...candidatosSelecionados, ...novosCandidatos]);
    closeCandidatosModal();
  };

  // Remover candidato da entrevista
  const removerCandidato = (candidatoId) => {
    setCandidatosSelecionados(candidatosSelecionados.filter(c => c.id !== candidatoId));
  };

  // Visualizar candidato
  const visualizarCandidato = (candidato) => {
    setCandidatoVisualizacao(candidato);
    document.getElementById("modal_visualizar_candidato").showModal();
  };

  // Fechar visualização de candidato
  const fecharVisualizacaoCandidato = () => {
    setCandidatoVisualizacao(null);
    document.getElementById("modal_visualizar_candidato").close();
  };

  // Manipular mudanças no formulário
  const handleChange = (field, value) => {
    // Aplicar formatação específica para cada campo
    if (field === "data") {
      value = formatarDataInput(value);
    } else if (field === "hora") {
      value = formatarHoraInput(value);
    }
    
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

  // Enviar formulário (criar/editar entrevista)
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validação dos campos
    const errors = {};
    
    if (!form.data) {
      errors.data = "Data é obrigatória";
    } else if (!validarData(form.data)) {
      errors.data = "Data inválida. Use o formato DD/MM/AAAA";
    }
    
    if (!form.hora) {
      errors.hora = "Hora é obrigatória";
    } else if (!validarHora(form.hora)) {
      errors.hora = "Hora inválida. Use o formato HH:MM";
    }
    
    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }
    
    try {
      // Converter data e hora para o formato ISO esperado pela API
      const [dia, mes, ano] = form.data.split('/');
      const [horas, minutos] = form.hora.split(':');
      
      const dataHoraISO = new Date(
        parseInt(ano),
        parseInt(mes) - 1,
        parseInt(dia),
        parseInt(horas),
        parseInt(minutos)
      ).toISOString();
      
      if (editId) {
        // Atualizar entrevista existente
        const response = await fetch(`${API_BASE_URL}/interviews/${editId}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            data_hora: dataHoraISO,
            observacao: form.observacao
          }),
        });
        
        if (response.ok) {
          // Primeiro, remover todos os candidatos atuais
          const entrevistaAtual = entrevistas.find(e => e.id === editId);
          if (entrevistaAtual && entrevistaAtual.candidatos) {
            for (const candidato of entrevistaAtual.candidatos) {
              await fetch(`${API_BASE_URL}/schedules`, {
                method: 'DELETE',
                headers: {
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  candidateId: candidato.id,
                  interviewId: editId
                })
              });
            }
          }
          
          // Agendar os novos candidatos
          for (const candidato of candidatosSelecionados) {
            await fetch(`${API_BASE_URL}/schedules`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                candidateId: candidato.id,
                interviewId: editId
              })
            });
          }
          
          await fetchEntrevistas();
          closeModal();
        } else {
          throw new Error('Erro ao atualizar entrevista');
        }
      } else {
        // Criar nova entrevista
        const response = await fetch(`${API_BASE_URL}/interviews`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            data_hora: dataHoraISO,
            observacao: form.observacao
          }),
        });
        
        if (response.ok) {
          const novaEntrevista = await response.json();
          
          // Agendar cada candidato na nova entrevista
          for (const candidato of candidatosSelecionados) {
            await fetch(`${API_BASE_URL}/schedules`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                candidateId: candidato.id,
                interviewId: novaEntrevista.id
              })
            });
          }
          
          await fetchEntrevistas();
          closeModal();
        } else {
          throw new Error('Erro ao criar entrevista');
        }
      }
    } catch (error) {
      console.error('Erro ao salvar entrevista:', error);
      alert('Erro ao salvar entrevista: ' + error.message);
    }
  };

  // Excluir entrevista
  const handleDelete = async (id) => {
    if (window.confirm("Tem certeza que deseja excluir esta entrevista?")) {
      try {
        const response = await fetch(`${API_BASE_URL}/interviews/${id}`, {
          method: 'DELETE',
        });
        
        if (response.ok) {
          await fetchEntrevistas();
          closeModal();
        } else {
          throw new Error('Erro ao excluir entrevista');
        }
      } catch (error) {
        console.error('Erro ao excluir entrevista:', error);
        alert('Erro ao excluir entrevista');
      }
    }
  };

  // Formatar data para exibição
  const formatarDataExibicao = (dataISO) => {
    const data = new Date(dataISO);
    return data.toLocaleDateString('pt-BR');
  };

  // Formatar hora para exibição
  const formatarHoraExibicao = (dataISO) => {
    const data = new Date(dataISO);
    return data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="bg-base-100 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="flex text-3xl font-bold text-base-content">
          <FiCalendar className="mr-2" /> Agendamento de Entrevistas
        </h1>
        <button
          className="btn btn-primary"
          onClick={() => openModal()}
        >
          <FiPlus /> Nova Entrevista
        </button>
      </div>

      {/* Modal de Entrevista */}
      <dialog id="modal_entrevista" className="modal">
        <form
          method="dialog"
          className="modal-box"
          onSubmit={handleSubmit}
        >
          <h3 className="font-bold text-lg mb-4 text-center">
            {viewId
              ? "Visualizar Entrevista"
              : editId
              ? "Editar Entrevista"
              : "Nova Entrevista"}
          </h3>
          
          <div className="flex flex-col gap-4 p-5">
            {viewId ? (
              <>
                <div>
                  <label className="block text-xs text-base-content/70 font-semibold mb-1">Data</label>
                  <div className="min-h-[2.5rem] flex items-center">
                    {form.data}
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-base-content/70 font-semibold mb-1">Hora</label>
                  <div className="min-h-[2.5rem] flex items-center">
                    {form.hora}
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-base-content/70 font-semibold mb-1">Observação</label>
                  <div className="min-h-[2.5rem] flex items-center">
                    {form.observacao || "Nenhuma observação"}
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-base-content/70 font-semibold mb-1">Candidatos</label>
                  <div className="border rounded-lg p-3 mt-1">
                    {candidatosSelecionados.length > 0 ? (
                      <table className="table table-zebra table-sm">
                        <thead>
                          <tr>
                            <th>Nome</th>
                            <th className="w-10">Ações</th>
                          </tr>
                        </thead>
                        <tbody>
                          {candidatosSelecionados.map((candidato) => (
                            <tr key={candidato.id}>
                              <td>{candidato.nome}</td>
                              <td>
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-xs"
                                  onClick={() => visualizarCandidato(candidato)}
                                  title="Visualizar"
                                >
                                  <FiEye />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    ) : (
                      <div className="text-base-content/60 text-center py-4">
                        Nenhum candidato adicionado
                      </div>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className="block text-xs text-base-content/70 font-semibold mb-1">Data</label>
                  <Input
                    type="text"
                    placeholder="DD/MM/AAAA"
                    value={form.data}
                    onChange={(e) => handleChange("data", e.target.value)}
                    required
                    maxLength={10}
                    inputMode="numeric"
                    className={validationErrors.data ? "input-error" : ""}
                  />
                  {validationErrors.data && (
                    <div className="text-error text-xs mt-1">
                      {validationErrors.data}
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-xs text-base-content/70 font-semibold mb-1">Hora</label>
                  <Input
                    type="text"
                    placeholder="HH:MM"
                    value={form.hora}
                    onChange={(e) => handleChange("hora", e.target.value)}
                    required
                    maxLength={5}
                    inputMode="numeric"
                    className={validationErrors.hora ? "input-error" : ""}
                  />
                  {validationErrors.hora && (
                    <div className="text-error text-xs mt-1">
                      {validationErrors.hora}
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-xs text-base-content/70 font-semibold mb-1">Observação</label>
                  <textarea
                    className="textarea textarea-bordered w-full"
                    placeholder="Digite uma observação..."
                    value={form.observacao}
                    onChange={(e) => handleChange("observacao", e.target.value)}
                    rows={3}
                  />
                </div>
                <div>
                  <label className="block text-xs text-base-content/70 font-semibold mb-1">Candidatos</label>
                  <div className="border rounded-lg p-3 mt-1">
                    {candidatosSelecionados.length > 0 ? (
                      <table className="table table-zebra table-sm">
                        <thead>
                          <tr>
                            <th>Nome</th>
                            <th className="w-20">Ações</th>
                          </tr>
                        </thead>
                        <tbody>
                          {candidatosSelecionados.map((candidato) => (
                            <tr key={candidato.id}>
                              <td>{candidato.nome}</td>
                              <td>
                                <div className="flex gap-1">
                                  <button
                                    type="button"
                                    className="btn btn-ghost btn-xs"
                                    onClick={() => visualizarCandidato(candidato)}
                                    title="Visualizar"
                                  >
                                    <FiEye />
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-ghost btn-xs text-error"
                                    onClick={() => removerCandidato(candidato.id)}
                                    title="Remover"
                                  >
                                    <FiX />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    ) : (
                      <div className="text-base-content/60 text-center py-4">
                        Nenhum candidato adicionado
                      </div>
                    )}
                    <button
                      type="button"
                      className="btn btn-sm btn-outline mt-3"
                      onClick={openCandidatosModal}
                    >
                      <FiPlus /> Adicionar Candidato
                    </button>
                  </div>
                </div>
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
                onClick={() => handleDelete(viewId)}
              >
                <FiTrash2 /> Excluir
              </button>
            )}
            <button type="button" className="btn" onClick={closeModal}>
              {viewId ? "Fechar" : "Cancelar"}
            </button>
          </div>
        </form>
      </dialog>

      {/* Modal de Seleção de Candidatos */}
      <dialog id="modal_candidatos" className="modal">
        <div className="modal-box">
          <h3 className="font-bold text-lg mb-4">Selecionar Candidatos</h3>
          
          {/* Campo de pesquisa */}
          <div className="relative mb-4">
            <FiSearch className="absolute left-3 top-3 text-gray-400" />
            <input
              type="text"
              placeholder="Pesquisar por nome ou CPF..."
              className="input input-bordered pl-10 w-full"
              value={pesquisaCandidato}
              onChange={(e) => setPesquisaCandidato(e.target.value)}
            />
          </div>
          
          <div className="overflow-x-auto max-h-96">
            <table className="table table-zebra table-sm">
              <thead>
                <tr>
                  <th></th>
                  <th>Nome</th>
                  <th>CPF</th>
                </tr>
              </thead>
              <tbody>
                {filtrarCandidatos().length > 0 ? (
                  filtrarCandidatos().map((candidato) => (
                    <tr key={candidato.id}>
                      <td>
                        <input
                          type="checkbox"
                          className="checkbox"
                          checked={candidatosSelecionadosModal.some(c => c.id === candidato.id)}
                          onChange={() => toggleSelecaoCandidato(candidato)}
                        />
                      </td>
                      <td>{candidato.nome}</td>
                      <td>{candidato.cpf ? formatCPF(candidato.cpf) : 'N/A'}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={3} className="text-center py-4 text-base-content/60">
                      Nenhum candidato encontrado
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          
          <div className="modal-action">
            <button
              type="button"
              className="btn btn-primary"
              onClick={adicionarCandidatosSelecionados}
              disabled={candidatosSelecionadosModal.length === 0}
            >
              Adicionar Selecionados ({candidatosSelecionadosModal.length})
            </button>
            <button type="button" className="btn" onClick={closeCandidatosModal}>
              Fechar
            </button>
          </div>
        </div>
      </dialog>

      {/* Modal de Visualização de Candidato */}
      <dialog id="modal_visualizar_candidato" className="modal">
        <div className="modal-box">
          <h3 className="font-bold text-lg mb-4">Informações do Candidato</h3>
          
          {candidatoVisualizacao && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs text-base-content/70 font-semibold mb-1">Nome</label>
                <div className="min-h-[2.5rem] flex items-center">
                  {candidatoVisualizacao.nome}
                </div>
              </div>
              <div>
                <label className="block text-xs text-base-content/70 font-semibold mb-1">CPF</label>
                <div className="min-h-[2.5rem] flex items-center">
                  {candidatoVisualizacao.cpf ? formatCPF(candidatoVisualizacao.cpf) : 'N/A'}
                </div>
              </div>
              <div>
                <label className="block text-xs text-base-content/70 font-semibold mb-1">Telefone</label>
                <div className="min-h-[2.5rem] flex items-center">
                  {candidatoVisualizacao.telefone1 || 'N/A'}
                </div>
              </div>
              <div>
                <label className="block text-xs text-base-content/70 font-semibold mb-1">Data de Nascimento</label>
                <div className="min-h-[2.5rem] flex items-center">
                  {candidatoVisualizacao.dataNascimento || 'N/A'}
                </div>
              </div>
            </div>
          )}
          
          <div className="modal-action">
            <button type="button" className="btn" onClick={fecharVisualizacaoCandidato}>
              Fechar
            </button>
          </div>
        </div>
      </dialog>

      {/* Lista de entrevistas agendadas */}
      <div className="mt-8">
        <h2 className="text-xl font-semibold mb-2">Entrevistas agendadas</h2>
        
        {error && (
          <div className="alert alert-error mb-4">
            <span>{error}</span>
            <button className="btn btn-sm" onClick={fetchEntrevistas}>Tentar Novamente</button>
          </div>
        )}
        
        {loading ? (
          <div className="text-base-content/60">Carregando...</div>
        ) : !Array.isArray(entrevistas) ? (
          <div className="text-base-content/60">Erro: Dados inválidos recebidos da API</div>
        ) : entrevistas.length === 0 ? (
          <div className="text-base-content/60">Nenhuma entrevista agendada.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table w-full">
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Hora</th>
                  <th>Candidatos</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {entrevistas.map((entrevista) => (
                  <tr 
                    key={entrevista.id} 
                    className="hover:bg-base-200 cursor-pointer"
                    onClick={() => openViewModal(entrevista)}
                  >
                    <td>{formatarDataExibicao(entrevista.data_hora)}</td>
                    <td>{formatarHoraExibicao(entrevista.data_hora)}</td>
                    <td>{entrevista.candidateCount || 0} candidato(s)</td>
                    <td>
                      <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                        <button
                          className="btn btn-ghost btn-xs"
                          onClick={() => openModal(entrevista)}
                          title="Editar"
                        >
                          <FiEdit />
                        </button>
                        <button
                          className="btn btn-ghost btn-xs"
                          onClick={() => openViewModal(entrevista)}
                          title="Visualizar"
                        >
                          <FiEye />
                        </button>
                        <button
                          className="btn btn-xs bg-red-100 text-red-700 border-none hover:bg-red-200"
                          onClick={() => handleDelete(entrevista.id)}
                          title="Excluir"
                        >
                          <FiTrash2 />
                        </button>
                      </div>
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