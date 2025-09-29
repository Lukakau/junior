import { useState, useEffect, useCallback } from "react";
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

const formatarDataInput = (str) => str.replace(/\D/g, "").slice(0, 8).replace(/(\d{2})(\d{0,2})(\d{0,4})/, (_, d, m, a) => [d, m, a].filter(Boolean).join('/'));
const formatarHoraInput = (str) => str.replace(/\D/g, "").slice(0, 4).replace(/(\d{2})(\d{0,2})/, (_, h, m) => [h, m].filter(Boolean).join(':'));
const formatCPF = (str) => str.replace(/\D/g, "").slice(0, 11).replace(/(\d{3})(\d{3})(\d{3})(\d{0,2})/, (_, a, b, c, d) => [a, b, c, d].filter(Boolean).join(d ? '.' : '-')).slice(0, 14);

const validarData = (data) => {
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(data)) return false;
  const [dia, mes, ano] = data.split('/').map(Number);
  const dataObj = new Date(ano, mes - 1, dia);
  return dataObj.getFullYear() === ano && dataObj.getMonth() === mes - 1 && dataObj.getDate() === dia;
};

const validarHora = (hora) => /^([0-1][0-9]|2[0-3]):([0-5][0-9])$/.test(hora);

export default function Entrevistas() {
  const [entrevistas, setEntrevistas] = useState([]);
  const [candidatos, setCandidatos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modalState, setModalState] = useState({ type: null, id: null });
  const [candidatosModals, setCandidatosModals] = useState({ selecao: false, visualizacao: null });
  const [candidatosSelecionados, setCandidatosSelecionados] = useState([]);
  const [pesquisaCandidato, setPesquisaCandidato] = useState("");
  const [candidatosSelecionadosModal, setCandidatosSelecionadosModal] = useState([]);
  const [validationErrors, setValidationErrors] = useState({});
  const [form, setForm] = useState({ data: "", hora: "", observacao: "" });

  const fetchEntrevistas = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch(`${API_BASE_URL}/interviews`);
      
      if (response.status === 404) {
        setEntrevistas([]);
        return;
      }
      
      if (!response.ok) throw new Error('Erro ao carregar entrevistas');
      
      const data = await response.json();
      const entrevistasData = Array.isArray(data) ? data : data.data || data.interviews || [];
      
      const entrevistasComCandidatos = await Promise.all(
        entrevistasData.map(async (entrevista) => {
          try {
            const responseCandidatos = await fetch(`${API_BASE_URL}/interviews/${entrevista.id}/candidates`);
            const candidatosData = responseCandidatos.ok ? await responseCandidatos.json() : [];
            return { ...entrevista, candidatos: candidatosData, candidateCount: candidatosData.length };
          } catch {
            return { ...entrevista, candidatos: [], candidateCount: 0 };
          }
        })
      );
      
      setEntrevistas(entrevistasComCandidatos);
    } catch (error) {
      if (!error.message.includes('404')) {
        setError('Erro ao carregar entrevistas. Verifique a conexão com a API.');
      }
      setEntrevistas([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchCandidatos = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/candidates`);
      if (response.status === 404) return setCandidatos([]);
      if (!response.ok) throw new Error('Erro ao carregar candidatos');
      
      const data = await response.json();
      const candidatosData = Array.isArray(data) ? data : data.data || [];
      setCandidatos(candidatosData.map((c, i) => ({ ...c, id: c.id || `temp-${i}` })));
    } catch (error) {
      console.error('Erro ao carregar candidatos:', error);
    }
  }, []);

  useEffect(() => { fetchEntrevistas(); fetchCandidatos(); }, [fetchEntrevistas, fetchCandidatos]);

  const filtrarCandidatos = useCallback(() => {
    if (!pesquisaCandidato) return candidatos;
    const termo = pesquisaCandidato.toLowerCase();
    return candidatos.filter(c => 
      c.nome.toLowerCase().includes(termo) || 
      (c.cpf && c.cpf.toLowerCase().includes(termo))
    );
  }, [candidatos, pesquisaCandidato]);

  const carregarEntrevista = useCallback(async (entrevista) => {
    let candidatosDaEntrevista = [];
    try {
      const response = await fetch(`${API_BASE_URL}/interviews/${entrevista.id}/candidates`);
      if (response.ok) candidatosDaEntrevista = await response.json();
    } catch (error) {
      console.error('Erro ao carregar candidatos:', error);
    }

    const dataHora = new Date(entrevista.data_hora);
    setForm({
      data: dataHora.toLocaleDateString('pt-BR'),
      hora: dataHora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', hour12: false }),
      observacao: entrevista.observacao || "",
    });
    setCandidatosSelecionados(candidatosDaEntrevista);
    return candidatosDaEntrevista;
  }, []);

  const openModal = useCallback(async (entrevista = null) => {
    if (entrevista) {
      await carregarEntrevista(entrevista);
      setModalState({ type: 'edit', id: entrevista.id });
    } else {
      setForm({ data: "", hora: "", observacao: "" });
      setCandidatosSelecionados([]);
      setModalState({ type: 'create', id: null });
    }
    setValidationErrors({});
  }, [carregarEntrevista]);

  const openViewModal = useCallback(async (entrevista) => {
    await carregarEntrevista(entrevista);
    setModalState({ type: 'view', id: entrevista.id });
  }, [carregarEntrevista]);

  const closeModal = useCallback(() => {
    setModalState({ type: null, id: null });
    setValidationErrors({});
  }, []);

  const handleChange = useCallback((field, value) => {
    if (field === "data") value = formatarDataInput(value);
    if (field === "hora") value = formatarHoraInput(value);
    
    setValidationErrors(prev => ({ ...prev, [field]: undefined }));
    setForm(prev => ({ ...prev, [field]: value }));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const errors = {};
    if (!form.data) errors.data = "Data é obrigatória";
    else if (!validarData(form.data)) errors.data = "Data inválida (DD/MM/AAAA)";
    
    if (!form.hora) errors.hora = "Hora é obrigatória";
    else if (!validarHora(form.hora)) errors.hora = "Hora inválida (HH:MM)";
    
    if (Object.keys(errors).length > 0) return setValidationErrors(errors);

    try {
      const [dia, mes, ano] = form.data.split('/');
      const [horas, minutos] = form.hora.split(':');
      const dataHoraISO = new Date(ano, mes - 1, dia, horas, minutos).toISOString();
      
      const url = modalState.type === 'edit' ? `${API_BASE_URL}/interviews/${modalState.id}` : `${API_BASE_URL}/interviews`;
      const method = modalState.type === 'edit' ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data_hora: dataHoraISO, observacao: form.observacao }),
      });

      if (!response.ok) throw new Error('Erro ao salvar entrevista');

      let entrevistaId = modalState.id;
      if (modalState.type === 'create') {
        const novaEntrevista = await response.json();
        entrevistaId = novaEntrevista.id;
      }

      // Sincronizar candidatos
      if (modalState.type === 'edit') {
        const entrevistaAtual = entrevistas.find(e => e.id === modalState.id);
        if (entrevistaAtual?.candidatos) {
          for (const candidato of entrevistaAtual.candidatos) {
            await fetch(`${API_BASE_URL}/schedules`, {
              method: 'DELETE',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ candidateId: candidato.id, interviewId: modalState.id })
            });
          }
        }
      }

      for (const candidato of candidatosSelecionados) {
        await fetch(`${API_BASE_URL}/schedules`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ candidateId: candidato.id, interviewId: entrevistaId })
        });
      }

      await fetchEntrevistas();
      closeModal();
    } catch (error) {
      console.error('Erro ao salvar entrevista:', error);
      alert('Erro ao salvar entrevista: ' + error.message);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm("Tem certeza que deseja excluir esta entrevista?")) {
      try {
        const response = await fetch(`${API_BASE_URL}/interviews/${id}`, { method: 'DELETE' });
        if (!response.ok) throw new Error('Erro ao excluir entrevista');
        await fetchEntrevistas();
        closeModal();
      } catch (error) {
        console.error('Erro ao excluir entrevista:', error);
        alert('Erro ao excluir entrevista');
      }
    }
  };

  const formatarDataExibicao = (dataISO) => new Date(dataISO).toLocaleDateString('pt-BR');
  const formatarHoraExibicao = (dataISO) => new Date(dataISO).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

  const isModalOpen = modalState.type !== null;
  const isViewMode = modalState.type === 'view';
  const isEditMode = modalState.type === 'edit';

  return (
    <div className="bg-base-100 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="flex text-3xl font-bold text-base-content">
          <FiCalendar className="mr-2" /> Agendamento de Entrevistas
        </h1>
        <button className="btn btn-primary" onClick={() => openModal()}>
          <FiPlus /> Nova Entrevista
        </button>
      </div>

      <dialog id="modal_entrevista" className="modal" open={isModalOpen} onClose={closeModal}>
        <form method="dialog" className="modal-box" onSubmit={handleSubmit}>
          <h3 className="font-bold text-lg mb-4 text-center">
            {isViewMode ? "Visualizar Entrevista" : isEditMode ? "Editar Entrevista" : "Nova Entrevista"}
          </h3>
          
          <div className="flex flex-col gap-4 p-5">
            {isViewMode ? (
              <>
                <div><label className="block text-xs text-base-content/70 font-semibold mb-1">Data</label><div>{form.data}</div></div>
                <div><label className="block text-xs text-base-content/70 font-semibold mb-1">Hora</label><div>{form.hora}</div></div>
                <div><label className="block text-xs text-base-content/70 font-semibold mb-1">Observação</label><div>{form.observacao || "Nenhuma"}</div></div>
                <div>
                  <label className="block text-xs text-base-content/70 font-semibold mb-1">Candidatos</label>
                  <div className="border rounded-lg p-3 mt-1">
                    {candidatosSelecionados.length > 0 ? (
                      <table className="table table-zebra table-sm">
                        <thead><tr><th>Nome</th><th className="w-10">Ações</th></tr></thead>
                        <tbody>
                          {candidatosSelecionados.map(candidato => (
                            <tr key={candidato.id}>
                              <td>{candidato.nome}</td>
                              <td>
                                <button type="button" className="btn btn-ghost btn-xs" onClick={() => setCandidatosModals({ ...candidatosModals, visualizacao: candidato })}>
                                  <FiEye />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    ) : <div className="text-base-content/60 text-center py-4">Nenhum candidato adicionado</div>}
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
                  {validationErrors.data && <div className="text-error text-xs mt-1">{validationErrors.data}</div>}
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
                  {validationErrors.hora && <div className="text-error text-xs mt-1">{validationErrors.hora}</div>}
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
                        <thead><tr><th>Nome</th><th className="w-20">Ações</th></tr></thead>
                        <tbody>
                          {candidatosSelecionados.map(candidato => (
                            <tr key={candidato.id}>
                              <td>{candidato.nome}</td>
                              <td>
                                <div className="flex gap-1">
                                  <button type="button" className="btn btn-ghost btn-xs" onClick={() => setCandidatosModals({ ...candidatosModals, visualizacao: candidato })}>
                                    <FiEye />
                                  </button>
                                  <button type="button" className="btn btn-ghost btn-xs text-error" onClick={() => setCandidatosSelecionados(candidatosSelecionados.filter(c => c.id !== candidato.id))}>
                                    <FiX />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    ) : <div className="text-base-content/60 text-center py-4">Nenhum candidato adicionado</div>}
                    <button type="button" className="btn btn-sm btn-outline mt-3" onClick={() => setCandidatosModals({ ...candidatosModals, selecao: true })}>
                      <FiPlus /> Adicionar Candidato
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
          
          <div className="modal-action">
            {!isViewMode && <button type="submit" className="btn btn-primary">Salvar</button>}
            {isViewMode && (
              <button type="button" className="btn bg-red-100 text-red-700 border-none hover:bg-red-200" onClick={() => handleDelete(modalState.id)}>
                <FiTrash2 /> Excluir
              </button>
            )}
            <button type="button" className="btn" onClick={closeModal}>
              {isViewMode ? "Fechar" : "Cancelar"}
            </button>
          </div>
        </form>
      </dialog>

      <dialog id="modal_candidatos" className="modal" open={candidatosModals.selecao} onClose={() => setCandidatosModals({ ...candidatosModals, selecao: false })}>
        <div className="modal-box">
          <h3 className="font-bold text-lg mb-4">Selecionar Candidatos</h3>
          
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
              <thead><tr><th></th><th>Nome</th><th>CPF</th></tr></thead>
              <tbody>
                {filtrarCandidatos().length > 0 ? filtrarCandidatos().map(candidato => (
                  <tr key={candidato.id}>
                    <td>
                      <input
                        type="checkbox"
                        className="checkbox"
                        checked={candidatosSelecionadosModal.some(c => c.id === candidato.id)}
                        onChange={() => setCandidatosSelecionadosModal(prev => 
                          prev.some(c => c.id === candidato.id) 
                            ? prev.filter(c => c.id !== candidato.id)
                            : [...prev, candidato]
                        )}
                      />
                    </td>
                    <td>{candidato.nome}</td>
                    <td>{candidato.cpf ? formatCPF(candidato.cpf) : 'N/A'}</td>
                  </tr>
                )) : (
                  <tr><td colSpan={3} className="text-center py-4 text-base-content/60">Nenhum candidato encontrado</td></tr>
                )}
              </tbody>
            </table>
          </div>
          
          <div className="modal-action">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setCandidatosSelecionados(prev => [...prev, ...candidatosSelecionadosModal.filter(c => !prev.some(p => p.id === c.id))]);
                setCandidatosModals({ ...candidatosModals, selecao: false });
              }}
              disabled={candidatosSelecionadosModal.length === 0}
            >
              Adicionar Selecionados ({candidatosSelecionadosModal.length})
            </button>
            <button type="button" className="btn" onClick={() => setCandidatosModals({ ...candidatosModals, selecao: false })}>
              Fechar
            </button>
          </div>
        </div>
      </dialog>

      <dialog id="modal_visualizar_candidato" className="modal" open={!!candidatosModals.visualizacao} onClose={() => setCandidatosModals({ ...candidatosModals, visualizacao: null })}>
        <div className="modal-box">
          <h3 className="font-bold text-lg mb-4">Informações do Candidato</h3>
          
          {candidatosModals.visualizacao && (
            <div className="space-y-4">
              <div><label className="block text-xs text-base-content/70 font-semibold mb-1">Nome</label><div>{candidatosModals.visualizacao.nome}</div></div>
              <div><label className="block text-xs text-base-content/70 font-semibold mb-1">CPF</label><div>{candidatosModals.visualizacao.cpf ? formatCPF(candidatosModals.visualizacao.cpf) : 'N/A'}</div></div>
              <div><label className="block text-xs text-base-content/70 font-semibold mb-1">Telefone</label><div>{candidatosModals.visualizacao.telefone1 || 'N/A'}</div></div>
              <div><label className="block text-xs text-base-content/70 font-semibold mb-1">Data de Nascimento</label><div>{candidatosModals.visualizacao.dataNascimento || 'N/A'}</div></div>
            </div>
          )}
          
          <div className="modal-action">
            <button type="button" className="btn" onClick={() => setCandidatosModals({ ...candidatosModals, visualizacao: null })}>
              Fechar
            </button>
          </div>
        </div>
      </dialog>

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
          <div className="text-base-content/60">Erro: Dados inválidos</div>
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
                {entrevistas.map(entrevista => (
                  <tr key={entrevista.id} className="hover:bg-base-200 cursor-pointer" onClick={() => openViewModal(entrevista)}>
                    <td>{formatarDataExibicao(entrevista.data_hora)}</td>
                    <td>{formatarHoraExibicao(entrevista.data_hora)}</td>
                    <td>{entrevista.candidateCount || 0} candidato(s)</td>
                    <td>
                      <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                        <button className="btn btn-ghost btn-xs" onClick={() => openModal(entrevista)}><FiEdit /></button>
                        <button className="btn btn-ghost btn-xs" onClick={() => openViewModal(entrevista)}><FiEye /></button>
                        <button className="btn btn-xs bg-red-100 text-red-700 border-none hover:bg-red-200" onClick={() => handleDelete(entrevista.id)}><FiTrash2 /></button>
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