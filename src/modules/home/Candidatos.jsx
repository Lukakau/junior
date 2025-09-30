import { useState, useEffect, useCallback, useMemo } from "react";
import { FiPlus, FiEdit, FiEye, FiTrash2, FiCopy, FiAlertCircle, FiList, FiCalendar, FiRefreshCw } from "react-icons/fi";
import Select from "@/components/Select";
import Input from "@/components/Input";
import Tabela from "@/components/Tabela";
import { FaEye, FaPencilAlt, FaTrashAlt } from "react-icons/fa";

const ENDERECO_API = "http://172.32.1.74:3000";

const opcoesStatus = [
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

const opcoesSexo = [
  { value: "MASCULINO", label: "Masculino" },
  { value: "FEMININO", label: "Feminino" },
  { value: "OUTRO", label: "Outro" },
];

const opcoesEscolaridade = [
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

function removerCaracteresNaoNumericos(texto) {
  return texto ? texto.replace(/\D/g, "") : "";
}

function formatarNumeroTelefone(numero) {
  if (!numero) return "";
  const numeros = removerCaracteresNaoNumericos(numero).slice(0, 11);
  if (numeros.length <= 2) return `(${numeros}`;
  if (numeros.length <= 7) return `(${numeros.slice(0, 2)}) ${numeros.slice(2)}`;
  return `(${numeros.slice(0, 2)}) ${numeros.slice(2, 7)}-${numeros.slice(7)}`;
}

function formatarCPF(cpf) {
  if (!cpf) return "";
  const numeros = removerCaracteresNaoNumericos(cpf).slice(0, 11);
  if (numeros.length <= 3) return numeros;
  if (numeros.length <= 6) return `${numeros.slice(0, 3)}.${numeros.slice(3)}`;
  if (numeros.length <= 9) return `${numeros.slice(0, 3)}.${numeros.slice(3, 6)}.${numeros.slice(6)}`;
  return `${numeros.slice(0, 3)}.${numeros.slice(3, 6)}.${numeros.slice(6, 9)}-${numeros.slice(9)}`;
}

function calcularIdadeAPartirDaData(dataNascimento) {
  if (!dataNascimento || dataNascimento.length < 10) return "";
  const [dia, mes, ano] = dataNascimento.split('/').map(Number);
  const hoje = new Date();
  const dataNasc = new Date(ano, mes - 1, dia);
  let idade = hoje.getFullYear() - dataNasc.getFullYear();
  const mesAtual = hoje.getMonth();
  const diaAtual = hoje.getDate();
  if (mesAtual < mes - 1 || (mesAtual === mes - 1 && diaAtual < dia)) idade--;
  return `${idade} anos`;
}

function validarDataNascimento(dataNascimento) {
  if (!dataNascimento || dataNascimento.length < 10) return { ehValida: false, mensagemErro: "" };
  
  const [dia, mes, ano] = dataNascimento.split('/').map(Number);
  const hoje = new Date();
  const dataNasc = new Date(ano, mes - 1, dia);
  
  if (isNaN(dataNasc.getTime())) return { ehValida: false, mensagemErro: "Data de nascimento inválida." };
  
  let idade = hoje.getFullYear() - dataNasc.getFullYear();
  const mesAtual = hoje.getMonth();
  const diaAtual = hoje.getDate();
  
  if (mesAtual < mes - 1 || (mesAtual === mes - 1 && diaAtual < dia)) idade--;
  
  if (idade < 0) return { ehValida: false, mensagemErro: "Data de nascimento não pode ser no futuro." };
  if (idade > 100) return { ehValida: false, mensagemErro: "Idade não pode ser superior a 100 anos." };
  
  return { ehValida: true, mensagemErro: "" };
}

async function fazerRequisicaoApi(endpoint, opcoes = {}) {
  const url = `${ENDERECO_API}${endpoint}`;
  try {
    const resposta = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
      ...opcoes
    });
    
    if (!resposta.ok) {
      const textoErro = await resposta.text();
      console.error('Erro da API:', resposta.status, textoErro);
      throw new Error(`Erro ${resposta.status}: ${textoErro}`);
    }
    
    return resposta.json();
  } catch (erro) {
    console.error('Erro na requisição:', erro);
    throw erro;
  }
}

function converterDadosParaFormatoApi(dadosFormulario) {
  let dataNascimentoFormatadaApi = "";
  if (dadosFormulario.dtNascimento && dadosFormulario.dtNascimento.length === 10) {
    const [dia, mes, ano] = dadosFormulario.dtNascimento.split('/');
    if (!isNaN(dia) && !isNaN(mes) && !isNaN(ano)) {
      dataNascimentoFormatadaApi = `${ano}-${mes.padStart(2, '0')}-${dia.padStart(2, '0')}`;
    }
  }

  const dadosParaApi = {
    nome: dadosFormulario.nome,
    telefone1: removerCaracteresNaoNumericos(dadosFormulario.telefone1),
    telefone2: removerCaracteresNaoNumericos(dadosFormulario.telefone2 || ""),
    dataNascimento: dataNascimentoFormatadaApi,
    genero: dadosFormulario.sexo,
    reservista: dadosFormulario.reservista === null ? false : dadosFormulario.reservista,
    escolaridade: opcoesEscolaridade.find(opcao => opcao.value === dadosFormulario.escolaridade)?.label || "",
    status: dadosFormulario.status
  };

  const cpfNumeros = removerCaracteresNaoNumericos(dadosFormulario.cpf);
  if (cpfNumeros && cpfNumeros.length === 11) dadosParaApi.cpf = cpfNumeros;
  if (dadosFormulario.observacao?.trim()) dadosParaApi.observacao = dadosFormulario.observacao;

  return dadosParaApi;
}

function converterDadosDoApi(dadosApi) {
  if (!dadosApi) {
    return {
      nome: "", 
      dtNascimento: "", 
      cpf: "", 
      telefone1: "", 
      telefone2: "",
      sexo: "", 
      escolaridade: "", 
      status: opcoesStatus[0].value, 
      reservista: false, 
      observacao: "",
      observacoes: []
    };
  }

  let dataFormatada = "";
  if (dadosApi.dataNascimento) {
    const [ano, mes, dia] = dadosApi.dataNascimento.split('-');
    dataFormatada = `${dia}/${mes}/${ano}`;
  }

  const valorEscolaridade = opcoesEscolaridade.find(opcao => opcao.label === dadosApi.escolaridade)?.value || "";
  
  return {
    id: dadosApi.id,
    nome: dadosApi.nome || "",
    dtNascimento: dataFormatada,
    cpf: dadosApi.cpf || "",
    telefone1: formatarNumeroTelefone(dadosApi.telefone1 || ""),
    telefone2: formatarNumeroTelefone(dadosApi.telefone2 || ""),
    sexo: dadosApi.genero || "",
    escolaridade: valorEscolaridade,
    status: dadosApi.status || opcoesStatus[0].value,
    reservista: dadosApi.reservista || false,
    observacao: dadosApi.observacao || "",
    observacoes: dadosApi.observacoes || []
  };
}

function ObterEtiquetaStatus(status) {
  const opcao = opcoesStatus.find((s) => s.value === status);
  return <span className={`badge badge-${opcao?.color || "outline"}`}>{opcao?.label || status}</span>;
}

const estilosPersonalizadosSelect = {
  control: (fornecido) => ({
    ...fornecido,
    textAlign: 'center',
  }),
  singleValue: (fornecido) => ({
    ...fornecido,
    textAlign: 'center',
  }),
  placeholder: (fornecido) => ({
    ...fornecido,
    textAlign: 'center',
  }),
  menu: (fornecido) => ({
    ...fornecido,
    textAlign: 'center',
  }),
};

export default function Candidatos() {
  const [listaCandidatos, setListaCandidatos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);
  const [modaisAbertos, setModaisAbertos] = useState({
    visualizar: false,
    editar: false,
    status: false,
    entrevistas: false,
    alterarStatus: false
  });
  const [dadosSelecionados, setDadosSelecionados] = useState({
    candidato: null,
    entrevista: null,
    historico: []
  });
  const [estadoFormulario, setEstadoFormulario] = useState({
    form: {
      nome: "", dtNascimento: "", cpf: "", telefone1: "", telefone2: "",
      sexo: "", escolaridade: "", status: opcoesStatus[0].value, 
      reservista: false, observacao: ""
    },
    idEdicao: null,
    novoStatus: "",
    observacaoStatus: ""
  });
  const [errosValidacao, setErrosValidacao] = useState({});
  const [paginacao, setPaginacao] = useState({ pageIndex: 0, pageSize: 10 });
  const [dadosPagina, setDadosPagina] = useState({ pageCount: 0, totalCount: 0 });

  const buscarCandidatos = useCallback(async () => {
    try {
      setCarregando(true);
      setErro(null);
      const { pageIndex, pageSize } = paginacao;
      const dados = await fazerRequisicaoApi(`/candidates?limit=${pageSize}&page=${pageIndex + 1}`);
      
      if (dados?.data) {
        setListaCandidatos(dados.data);
        setDadosPagina({ pageCount: dados.totalPages, totalCount: dados.count });
      } else {
        setErro('Formato de dados inválido');
        setListaCandidatos([]);
        setDadosPagina({ pageCount: 0, totalCount: 0 });
      }
    } catch (erro) {
      setErro('Erro ao carregar candidatos');
      setListaCandidatos([]);
      setDadosPagina({ pageCount: 0, totalCount: 0 });
    } finally {
      setCarregando(false);
    }
  }, [paginacao]);

  useEffect(() => { buscarCandidatos(); }, [buscarCandidatos]);

  const verificarTelefoneDuplicado = useCallback((telefone, idAtual = null) => {
    const telefoneLimpo = removerCaracteresNaoNumericos(telefone);
    return listaCandidatos.some(candidato => removerCaracteresNaoNumericos(candidato.telefone1) === telefoneLimpo && candidato.id !== idAtual);
  }, [listaCandidatos]);

  const abrirModalEdicao = useCallback((candidato) => {
    setDadosSelecionados(prev => ({ ...prev, candidato }));
    setEstadoFormulario(prev => ({
      ...prev,
      form: converterDadosDoApi(candidato),
      idEdicao: candidato?.id || null
    }));
    setErrosValidacao({});
    setModaisAbertos(prev => ({ ...prev, editar: true }));
  }, []);

  const abrirModalVisualizacao = async (candidato) => {
    setDadosSelecionados(prev => ({ ...prev, candidato }));
    try {
      const historico = await fazerRequisicaoApi(`/candidates/${candidato.id}/history`);
      setDadosSelecionados(prev => ({ ...prev, historico: historico }));
    } catch (erro) {
      setDadosSelecionados(prev => ({ ...prev, historico: [] }));
    }
    setModaisAbertos(prev => ({ ...prev, visualizar: true }));
  };

  const fecharModal = useCallback((nomeModal = null) => {
    if (nomeModal) {
      setModaisAbertos(prev => ({ ...prev, [nomeModal]: false }));
    } else {
      setModaisAbertos({ visualizar: false, editar: false, status: false, entrevistas: false, alterarStatus: false });
    }
    setErrosValidacao({});
  }, []);

  const alterarCampoFormulario = useCallback((campo, valor) => {
    if (campo === "nome" && valor.length > 60) return;
    if (campo === "cpf") valor = removerCaracteresNaoNumericos(valor).slice(0, 11);
    if (campo === "telefone1" || campo === "telefone2") valor = formatarNumeroTelefone(valor);
    
    if (errosValidacao[campo]) {
      setErrosValidacao(prev => ({ ...prev, [campo]: undefined }));
    }
    
    setEstadoFormulario(prev => ({ 
      ...prev, 
      form: { ...prev.form, [campo]: valor } 
    }));
  }, [errosValidacao]);

  const enviarFormulario = async (e) => {
    e.preventDefault();
    
    const erros = {};
    const validacaoIdade = validarDataNascimento(estadoFormulario.form.dtNascimento);
    if (!validacaoIdade.ehValida) erros.dtNascimento = validacaoIdade.mensagemErro;
    
    if (estadoFormulario.form.sexo === "MASCULINO" && estadoFormulario.form.reservista === null) {
      erros.reservista = "Por favor, informe se possui reservista.";
    }

    const cpfNumeros = removerCaracteresNaoNumericos(estadoFormulario.form.cpf);
    if (cpfNumeros && cpfNumeros.length !== 11) erros.cpf = "CPF inválido.";

    if (removerCaracteresNaoNumericos(estadoFormulario.form.telefone1).length < 10) {
      erros.telefone1 = "Telefone deve ter DDD e número válido.";
    }
    
    if (verificarTelefoneDuplicado(estadoFormulario.form.telefone1, estadoFormulario.idEdicao)) {
      erros.telefone1 = "Já existe um candidato cadastrado com este telefone principal.";
    }
    
    if (Object.keys(erros).length > 0) {
      setErrosValidacao(erros);
      return;
    }
    
    try {
      const dadosParaApi = converterDadosParaFormatoApi(estadoFormulario.form);
      
      const url = estadoFormulario.idEdicao ? `/candidates/${estadoFormulario.idEdicao}` : '/candidates';
      const metodo = estadoFormulario.idEdicao ? 'PATCH' : 'POST';
      
      await fazerRequisicaoApi(url, { method: metodo, body: JSON.stringify(dadosParaApi) });
      await buscarCandidatos();
      fecharModal();
    } catch (erro) {
      if (erro.message.includes("telefone") || erro.message.includes("phone")) {
        setErrosValidacao({ telefone1: "Telefone principal já cadastrado." });
      } else {
        alert('Erro ao salvar candidato: ' + erro.message);
      }
    }
  };

  const excluirCandidato = async (id) => {
    if (window.confirm("Tem certeza que deseja excluir este candidato?")) {
      try {
        await fazerRequisicaoApi(`/candidates/${id}`, { method: 'DELETE' });
        await buscarCandidatos();
        fecharModal();
      } catch (erro) {
        alert('Erro ao excluir candidato');
      }
    }
  };

  const abrirModalListaEntrevistas = async () => {
    try {
      const dados = await fazerRequisicaoApi(`/interviews?page=1&limit=10`);
      setDadosSelecionados(prev => ({ ...prev, entrevistas: Array.isArray(dados) ? dados : dados.data || [] }));
    } catch (erro) {
      console.error('Erro ao carregar entrevistas:', erro);
    }
    setModaisAbertos(prev => ({ ...prev, entrevistas: true, editar: false }));
  };

  const agendarEntrevistaParaCandidato = async () => {
    if (!dadosSelecionados.candidato || !dadosSelecionados.entrevista) return;
    
    try {
      await fazerRequisicaoApi(`/interviews/${dadosSelecionados.entrevista.id}/schedule-candidate/${dadosSelecionados.candidato.id}`, {
        method: 'PATCH',
      });      
      await fazerRequisicaoApi(`/candidates/${dadosSelecionados.candidato.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: 'INTERVIEW_SCHEDULED',
          observacao: `Agendado para entrevista em ${dadosSelecionados.entrevista.data_hora}`
        }),
      });
      await buscarCandidatos();
      setModaisAbertos(prev => ({ ...prev, entrevistas: false }));
      setDadosSelecionados(prev => ({ ...prev, entrevista: null }));
    } catch (erro) {
      alert('Erro ao agendar entrevista: ' + erro.message);
    }
  };

  const abrirModalMudancaStatus = () => {
    setEstadoFormulario(prev => ({ 
      ...prev, 
      novoStatus: dadosSelecionados.candidato?.status || "", 
      observacaoStatus: "" 
    }));
    setModaisAbertos(prev => ({ ...prev, alterarStatus: true, editar: false }));
  };

  const atualizarStatusCandidato = async () => {
    if (!dadosSelecionados.candidato || !estadoFormulario.novoStatus) return;
    
    if (!estadoFormulario.observacaoStatus.trim()) {
      alert("Por favor, preencha a observação obrigatória para alterar o status.");
      return;
    }
    
    const statusFoiAlterado = estadoFormulario.novoStatus !== dadosSelecionados.candidato?.status;
    
    if (statusFoiAlterado && estadoFormulario.novoStatus === "INTERVIEW_SCHEDULED") {
      setModaisAbertos(prev => ({ ...prev, alterarStatus: false }));
      abrirModalListaEntrevistas();
      return;
    }
    
    try {
      const dadosAtualizacao = {
        status: estadoFormulario.novoStatus,
        observacao: estadoFormulario.observacaoStatus.trim()
      };
      
      await fazerRequisicaoApi(`/candidates/${dadosSelecionados.candidato.id}`, {
        method: 'PATCH',
        body: JSON.stringify(dadosAtualizacao),
      });
      await buscarCandidatos();
      setModaisAbertos(prev => ({ ...prev, alterarStatus: false }));
      alert("Status alterado com sucesso!");
    } catch (erro) {
      alert('Erro ao atualizar status: ' + erro.message);
    }
  };

  const dadosTabela = useMemo(() => listaCandidatos.map(candidato => ({
    ...candidato,
    idade: candidato.dataNascimento ? calcularIdadeAPartirDaData(candidato.dataNascimento.split('-').reverse().join('/')) : '',
    cpfFormatado: formatarCPF(candidato.cpf || ""),
    statusValue: candidato.status
  })), [listaCandidatos]);

  const colunasTabela = useMemo(() => [
    {
      accessorKey: "nome",
      header: "Nome",
      size: 200,
      cell: (info) => (
        <div 
          className="cursor-pointer hover:bg-neutral-700 hover:rounded px-2 py-1 transition-colors duration-200"
          onClick={() => abrirModalEdicao(info.row.original)}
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
      cell: (info) => ObterEtiquetaStatus(info.getValue()),
      size: 180
    },
    {
      accessorKey: "actions",
      header: "Ações",
      cell: (info) => {
        const candidato = info.row.original;
        return (
          <span className="flex gap-1">
            <button className="btn btn-ghost btn-xs" onClick={() => abrirModalVisualizacao(candidato)} title="Visualizar">
              <FaEye size={14} />
            </button>
          </span>
        );
      },
      size: 80
    },
  ], [abrirModalEdicao]);

  const renderizarInput = (props) => (
    <Input {...props} autoFocus={false} className={`text-center ${props.className || ''}`} />
  );

  const renderizarSelect = (props) => (
    <Select 
      {...props} 
      styles={estilosPersonalizadosSelect}
      className="text-center"
    />
  );

  return (
    <div className="bg-base-100 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-base-content">Cadastro de Candidatos</h1>
        <button className="btn btn-primary btn-sm" onClick={() => abrirModalEdicao(null)}>
          <FiPlus size={16} /> Novo Candidato
        </button>
      </div>

      {/* Modal de Visualizar */}
      <dialog className="modal" open={modaisAbertos.visualizar} onClose={() => fecharModal('visualizar')}>
        <div className="modal-box max-w-3xl">
          <h3 className="font-bold text-lg mb-4 text-center">Visualizar Candidato</h3>
          
          {dadosSelecionados.candidato && (
            <div className="space-y-6">
              {/* Dados do Candidato */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4 px-30">
                <div className="text-center">
                  <label className="block text-xs text-base-content/70 font-semibold mb-1">Nome</label>
                  <div className="min-h-[2.5rem] flex items-center justify-center">{dadosSelecionados.candidato.nome}</div>
                </div>
                <div className="text-center">
                  <label className="block text-xs text-base-content/70 font-semibold mb-1">Idade</label>
                  <div className="min-h-[2.5rem] flex items-center justify-center">
                    {calcularIdadeAPartirDaData(dadosSelecionados.candidato.dataNascimento.split('-').reverse().join('/'))}
                  </div>
                </div>
                {dadosSelecionados.candidato.cpf && (
                  <div className="text-center">
                    <label className="block text-xs text-base-content/70 font-semibold mb-1">CPF</label>
                    <div className="min-h-[2.5rem] flex items-center justify-center">{formatarCPF(dadosSelecionados.candidato.cpf)}</div>
                  </div>
                )}
                <div className="text-center">
                  <label className="block text-xs text-base-content/70 font-semibold mb-1">Telefone</label>
                  <div className="min-h-[2.5rem] flex items-center justify-center">{formatarNumeroTelefone(dadosSelecionados.candidato.telefone1)}</div>
                </div>
                <div className="text-center">
                  <label className="block text-xs text-base-content/70 font-semibold mb-1">Sexo</label>
                  <div className="min-h-[2.5rem] flex items-center justify-center">
                    {opcoesSexo.find((opcao) => opcao.value === dadosSelecionados.candidato.genero)?.label || ""}
                  </div>
                </div>
                <div className="text-center">
                  <label className="block text-xs text-base-content/70 font-semibold mb-1">Escolaridade</label>
                  <div className="min-h-[2.5rem] flex items-center justify-center">
                    {opcoesEscolaridade.find((opcao) => opcao.label === dadosSelecionados.candidato.escolaridade)?.label || ""}
                  </div>
                </div>
                <div className="text-center">
                  <label className="block text-xs text-base-content/70 font-semibold mb-1">Status</label>
                  <div className="min-h-[2.5rem] flex items-center justify-center">
                    {ObterEtiquetaStatus(dadosSelecionados.candidato.status)}
                  </div>
                </div>
                {dadosSelecionados.candidato.genero === "MASCULINO" && (
                  <div className="text-center">
                    <label className="block text-xs text-base-content/70 font-semibold mb-1">Reservista</label>
                    <div className="min-h-[2.5rem] flex items-center justify-center">
                      {dadosSelecionados.candidato.reservista ? "Sim" : "Não"}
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
                  {dadosSelecionados.historico.length > 0 ? (
                    dadosSelecionados.historico.map((item) => (
                      <div key={item.id} className="border-b border-base-300 py-3 last:border-b-0 text-center">
                        <div className="flex justify-between items-start mb-2">
                          <strong className="text-sm">
                            {opcoesStatus.find(s => s.value === item.status)?.label || item.status}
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
                  onClick={() => excluirCandidato(dadosSelecionados.candidato.id)}
                >
                  <FiTrash2 size={16} /> Excluir Candidato
                </button>
                <button className="btn btn-sm" onClick={() => fecharModal('visualizar')}>
                  Fechar
                </button>
              </div>
            </div>
          )}
        </div>
      </dialog>

      {/* Modal de Alterar Status */}
      <dialog className="modal" open={modaisAbertos.alterarStatus} onClose={() => fecharModal('alterarStatus')}>
        <div className="modal-box">
          <h3 className="font-bold text-lg mb-4 text-center">Alterar Status</h3>
          <p className="mb-4 text-center">Alterando status para: <strong>{dadosSelecionados.candidato?.nome}</strong></p>
          
          <div className="form-control w-full mb-4">
            <label className="label justify-center">
              <span className="label-text">Status Atual</span>
            </label>
            <div className="text-center py-2">
              {ObterEtiquetaStatus(dadosSelecionados.candidato?.status)}
            </div>
          </div>
          
          <div className="form-control w-full mb-4">
            <label className="label justify-center">
              <span className="label-text">Novo Status</span>
            </label>
            <Select
              options={opcoesStatus}
              value={opcoesStatus.find(opcao => opcao.value === estadoFormulario.novoStatus) || null}
              onChange={(opcao) => setEstadoFormulario(prev => ({ ...prev, novoStatus: opcao.value }))}
              placeholder="Selecione o novo status"
              styles={estilosPersonalizadosSelect}
            />
          </div>
          
          <div className="form-control w-full mb-4">
            <label className="label justify-center">
              <span className="label-text">Observação</span>
              <span className="label-text-alt text-error">* obrigatória</span>
            </label>
            <textarea 
              className="textarea textarea-bordered h-24 text-center" 
              placeholder="Digite uma observação sobre a alteração de status..."
              value={estadoFormulario.observacaoStatus}
              onChange={(e) => setEstadoFormulario(prev => ({ ...prev, observacaoStatus: e.target.value }))}
              required
            />
            <div className="text-xs text-error mt-1 text-center">
              A observação é obrigatória para alterar o status
            </div>
          </div>
          
          <div className="modal-action justify-center">
            <button 
              className="btn btn-primary btn-sm" 
              onClick={atualizarStatusCandidato}
              disabled={!estadoFormulario.novoStatus || !estadoFormulario.observacaoStatus.trim()}
            >
              <FiRefreshCw size={16} /> Confirmar Alteração
            </button>
            <button className="btn btn-sm" onClick={() => fecharModal('alterarStatus')}>Cancelar</button>
          </div>
        </div>
      </dialog>

      {/* Modal de Entrevistas */}
      <dialog className="modal" open={modaisAbertos.entrevistas} onClose={() => fecharModal('entrevistas')}>
        <div className="modal-box">
          <h3 className="font-bold text-lg mb-4 text-center">Selecionar Entrevista</h3>
          
          <div className="overflow-y-auto max-h-96">
            {dadosSelecionados.entrevistas?.length > 0 ? dadosSelecionados.entrevistas.map((entrevista) => (
              <div
                key={entrevista.id}
                className={`p-3 mb-2 border rounded-lg cursor-pointer text-center ${
                  dadosSelecionados.entrevista?.id === entrevista.id ? 'bg-primary text-primary-content' : 'hover:bg-base-200'
                }`}
                onClick={() => setDadosSelecionados(prev => ({ ...prev, entrevista }))}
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
            <button className="btn btn-primary btn-sm" onClick={agendarEntrevistaParaCandidato} disabled={!dadosSelecionados.entrevista}>
              Confirmar Agendamento
            </button>
            <button className="btn btn-sm" onClick={() => fecharModal('entrevistas')}>Cancelar</button>
          </div>
        </div>
      </dialog>

      {/* Modal de Editar */}
      <dialog className="modal" open={modaisAbertos.editar} onClose={() => fecharModal('editar')}>
        <form className="modal-box" onSubmit={enviarFormulario} autoComplete="off">
          <h3 className="font-bold text-lg mb-4 text-center">
            {estadoFormulario.idEdicao ? "Editar Candidato" : "Novo Candidato"}
          </h3>
          
          <div className="flex flex-col gap-4 p-5 overflow-y-auto max-h-[70vh]">
            <div className="w-full text-center">
              <label className="block text-xs text-base-content/70 font-semibold mb-1">Nome</label>
              {renderizarInput({
                placeholder: "Digite o nome...",
                value: estadoFormulario.form.nome,
                onChange: (e) => alterarCampoFormulario("nome", e.target.value),
                required: true,
                maxLength: 60
              })}
            </div>
            <div className="w-full text-center">
              <label className="block text-xs text-base-content/70 font-semibold mb-1">Data de Nascimento</label>
              {renderizarInput({
                type: "text",
                placeholder: "DD/MM/AAAA",
                value: estadoFormulario.form.dtNascimento,
                onChange: (e) => {
                  let valor = e.target.value.replace(/\D/g, "").slice(0, 8);
                  if (valor.length > 4) valor = valor.replace(/(\d{2})(\d{2})(\d{1,4})/, "$1/$2/$3");
                  else if (valor.length > 2) valor = valor.replace(/(\d{2})(\d{1,2})/, "$1/$2");
                  alterarCampoFormulario("dtNascimento", valor);
                },
                className: errosValidacao.dtNascimento ? "input-error" : ""
              })}
              {errosValidacao.dtNascimento && (
                <div className="text-error text-xs mt-1 flex items-center gap-1 justify-center">
                  <FiAlertCircle size={14} />{errosValidacao.dtNascimento}
                </div>
              )}
            </div>
            <div className="w-full text-center">
              <label className="block text-xs text-base-content/70 font-semibold mb-1">CPF (Opcional)</label>
              {renderizarInput({
                placeholder: "Digite o CPF...",
                value: formatarCPF(estadoFormulario.form.cpf),
                onChange: (e) => alterarCampoFormulario("cpf", e.target.value),
                maxLength: 14
              })}
            </div>
            <div className="w-full text-center">
              <label className="block text-xs text-base-content/70 font-semibold mb-1">Telefone</label>
              {renderizarInput({
                placeholder: "Digite o telefone com DDD...",
                value: estadoFormulario.form.telefone1,
                onChange: (e) => alterarCampoFormulario("telefone1", e.target.value),
                required: true,
                maxLength: 15,
                className: errosValidacao.telefone1 ? "input-error" : ""
              })}
              {errosValidacao.telefone1 && (
                <div className="text-error text-xs mt-1 flex items-center gap-1 justify-center">
                  <FiAlertCircle size={14} />{errosValidacao.telefone1}
                </div>
              )}
            </div>
            <div className="flex items-center flex-col w-full text-center">
              <label className="block text-xs text-base-content/70 font-semibold mb-1">Sexo</label>
              {renderizarSelect({
                options: opcoesSexo,
                value: opcoesSexo.find((opcao) => opcao.value === estadoFormulario.form.sexo) || null,
                onChange: (opcao) => alterarCampoFormulario("sexo", opcao?.value || ""),
                placeholder: "Selecione o sexo",
                required: true,
              })}
            </div>
            {estadoFormulario.form.sexo === "MASCULINO" && (
              <div className="w-full text-center">
                <label className="block text-xs text-base-content/70 font-semibold mb-1">Reservista</label>
                <div className="flex gap-2 justify-center"> 
                  <button type="button" className={`btn btn-sm ${estadoFormulario.form.reservista === true ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => alterarCampoFormulario("reservista", true)}>Sim</button>
                  <button type="button" className={`btn btn-sm ${estadoFormulario.form.reservista === false ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => alterarCampoFormulario("reservista", false)}>Não</button>
                </div>
                {errosValidacao.reservista && <div className="text-error text-xs mt-1 text-center">{errosValidacao.reservista}</div>}
              </div>
            )}
            <div className="flex items-center flex-col w-full text-center">
              <label className="block text-xs text-base-content/70 font-semibold mb-1">Escolaridade</label>
              {renderizarSelect({
                options: opcoesEscolaridade,
                value: opcoesEscolaridade.find((opcao) => opcao.value === estadoFormulario.form.escolaridade) || null,
                onChange: (opcao) => alterarCampoFormulario("escolaridade", opcao?.value || ""),
                placeholder: "Selecione a escolaridade",
                required: true,
              })}
            </div>
          </div>
          
          <div className="modal-action flex-wrap gap-2 justify-center">
            <button type="submit" className="btn btn-primary btn-sm">Salvar</button>
            <button
              type="button"
              className="btn btn-sm btn-warning"
              onClick={abrirModalListaEntrevistas}
            >
              <FiCalendar size={16} /> Agendar Entrevista
            </button>
            <button
              type="button"
              className="btn btn-sm btn-info"
              onClick={abrirModalMudancaStatus}
            >
              <FiRefreshCw size={16} /> Alterar Status
            </button>
            <button
              type="button"
              className="btn btn-sm bg-red-100 text-red-700 border-none hover:bg-red-200"
              onClick={() => excluirCandidato(estadoFormulario.idEdicao)}
            >
              <FiTrash2 size={16} /> Excluir
            </button>
            <button type="button" className="btn btn-sm" onClick={() => fecharModal('editar')}>Cancelar</button>
          </div>
        </form>
      </dialog>

      <div className="mt-8">
        <h2 className="text-xl font-semibold mb-2">Candidatos cadastrados</h2>
        
        {erro && (
          <div className="alert alert-error mb-4">
            <span>{erro}</span>
            <button className="btn btn-sm" onClick={buscarCandidatos}>Tentar Novamente</button>
          </div>
        )}
        
        {carregando ? <div className="text-base-content/60">Carregando...</div> : 
         !Array.isArray(listaCandidatos) ? <div className="text-base-content/60">Erro: Dados inválidos</div> :
         listaCandidatos.length === 0 ? <div className="text-base-content/60">Nenhum candidato cadastrado.</div> : (
          <div className="bg-base-100 rounded-lg shadow">
            <Tabela
              data={dadosTabela}
              columns={colunasTabela}
              enableRowSelection={false}
              enableFilters={true}
              enablePagination={true}
              enableSorting={true}
              enableGlobalFilter={true}
              manualPagination={true}
              pagination={paginacao}
              onPaginationChange={setPaginacao}
              pageCount={dadosPagina.pageCount}
              rowCount={dadosPagina.totalCount}
              initialState={{ density: 'compact' }}
            />
          </div>
        )}
      </div>
    </div>
  );
}