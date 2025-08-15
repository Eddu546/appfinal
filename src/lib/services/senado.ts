import axios from 'axios';
import { apiCache } from './cache';

const SENADO_API_BASE_URL = 'https://legis.senado.leg.br/dadosabertos';

export interface SenadorSenado {
  id: number;
  nome: string;
  siglaPartido: string;
  uriPartido?: string;
  siglaUf: string;
  codigoParlamentar: number;
  urlFoto?: string;
  dataNascimento?: string;
  email?: string;
  telefone?: string;
  website?: string;
  redeSocial?: string;
  gabinete?: string;
}

export interface DespesaSenado {
  id: number;
  senadorId: number;
  ano: number;
  mes: number;
  tipoDespesa: string;
  cnpjCpf?: string;
  fornecedor: string;
  documento?: string;
  data: string;
  valor: number;
  urlDocumento?: string;
}

export interface ProposicaoSenado {
  id: number;
  tipo: string;
  numero: number;
  ano: number;
  ementa?: string;
  dataApresentacao?: string;
  situacao?: string;
  url?: string;
}

export interface VotoSenado {
  id: number;
  senadorId: number;
  votacaoId: number;
  tipoVoto: string;
  dataVotacao: string;
  proposicaoId?: number;
}

export interface PresencaSenado {
  id: number;
  senadorId: number;
  dataSessao: string;
  tipoSessao: string;
  presente: boolean;
  justificado?: boolean;
}

class SenadoService {
  private api = axios.create({
    baseURL: SENADO_API_BASE_URL,
    timeout: 30000,
  });

  async getSenadores(): Promise<SenadorSenado[]> {
    try {
      // Use cached version if available
      const cachedData = await apiCache.getSenadores();
      
      // Transform Senado API response to our format
      const senadoresList = cachedData.ListaSenadores.Parlamentares.Parlamentar || [];
      
      return senadoresList.map((senador: any) => ({
        id: parseInt(senador.IdentificacaoParlamentar.CodigoParlamentar),
        nome: senador.IdentificacaoParlamentar.NomeCompleto,
        siglaPartido: senador.IdentificacaoParlamentar.SiglaPartido,
        siglaUf: senador.IdentificacaoParlamentar.UfParlamentar,
        codigoParlamentar: parseInt(senador.IdentificacaoParlamentar.CodigoParlamentar),
        urlFoto: senador.IdentificacaoParlamentar.UrlFotoParlamentar,
        dataNascimento: senador.IdentificacaoParlamentar.DataNascimento,
        email: senador.IdentificacaoParlamentar.Email,
        website: senador.IdentificacaoParlamentar.UrlPaginaPrincipal,
        redeSocial: senador.IdentificacaoParlamentar.RedesSociais,
        gabinete: senador.IdentificacaoParlamentar.Gabinete?.Telefone,
      }));
    } catch (error) {
      console.error('Error fetching senators from cache, falling back to API:', error);
      
      // Fallback to direct API call
      const response = await this.api.get('/senadores/lista/congresso');
      
      // Transform Senado API response to our format
      const senadoresList = response.data.ListaSenadores.Parlamentares.Parlamentar || [];
      
      return senadoresList.map((senador: any) => ({
        id: parseInt(senador.IdentificacaoParlamentar.CodigoParlamentar),
        nome: senador.IdentificacaoParlamentar.NomeCompleto,
        siglaPartido: senador.IdentificacaoParlamentar.SiglaPartido,
        siglaUf: senador.IdentificacaoParlamentar.UfParlamentar,
        codigoParlamentar: parseInt(senador.IdentificacaoParlamentar.CodigoParlamentar),
        urlFoto: senador.IdentificacaoParlamentar.UrlFotoParlamentar,
        dataNascimento: senador.IdentificacaoParlamentar.DataNascimento,
        email: senador.IdentificacaoParlamentar.Email,
        website: senador.IdentificacaoParlamentar.UrlPaginaPrincipal,
        redeSocial: senador.IdentificacaoParlamentar.RedesSociais,
        gabinete: senador.IdentificacaoParlamentar.Gabinete?.Telefone,
      }));
    }
  }

  async getSenadorById(id: number): Promise<SenadorSenado> {
    try {
      const response = await this.api.get(`/senadores/${id}`);
      const senador = response.data.Parlamentar;
      
      return {
        id: parseInt(senador.IdentificacaoParlamentar.CodigoParlamentar),
        nome: senador.IdentificacaoParlamentar.NomeCompleto,
        siglaPartido: senador.IdentificacaoParlamentar.SiglaPartido,
        siglaUf: senador.IdentificacaoParlamentar.UfParlamentar,
        codigoParlamentar: parseInt(senador.IdentificacaoParlamentar.CodigoParlamentar),
        urlFoto: senador.IdentificacaoParlamentar.UrlFotoParlamentar,
        dataNascimento: senador.IdentificacaoParlamentar.DataNascimento,
        email: senador.IdentificacaoParlamentar.Email,
        website: senador.IdentificacaoParlamentar.UrlPaginaPrincipal,
        redeSocial: senador.IdentificacaoParlamentar.RedesSociais,
        gabinete: senador.IdentificacaoParlamentar.Gabinete?.Telefone,
      };
    } catch (error) {
      console.error(`Error fetching senator ${id}:`, error);
      throw new Error(`Failed to fetch senator ${id} from Senado API`);
    }
  }

  async getDespesasSenador(senadorId: number, ano?: number, mes?: number): Promise<DespesaSenado[]> {
    try {
      // Note: Senado API might have different structure for expenses
      // This is a placeholder implementation
      const response = await this.api.get(`/senadores/${senadorId}/gastos`);
      
      // Transform response to our format
      const gastos = response.data.Gastos?.Gasto || [];
      
      return gastos.map((gasto: any, index: number) => ({
        id: index + 1, // Generate ID since API might not provide one
        senadorId,
        ano: parseInt(gasto.Ano),
        mes: parseInt(gasto.Mes),
        tipoDespesa: gasto.TipoDespesa,
        cnpjCpf: gasto.CnpjCpf,
        fornecedor: gasto.Fornecedor,
        documento: gasto.Documento,
        data: gasto.Data,
        valor: parseFloat(gasto.Valor),
        urlDocumento: gasto.UrlDocumento,
      }));
    } catch (error) {
      console.error(`Error fetching expenses for senator ${senadorId}:`, error);
      throw new Error(`Failed to fetch expenses for senator ${senadorId} from Senado API`);
    }
  }

  async getProposicoesSenador(senadorId: number): Promise<ProposicaoSenado[]> {
    try {
      const response = await this.api.get(`/senadores/${senadorId}/proposicoes`);
      
      // Transform response to our format
      const proposicoes = response.data.Proposicoes?.Proposicao || [];
      
      return proposicoes.map((proposicao: any, index: number) => ({
        id: index + 1, // Generate ID since API might not provide one
        tipo: proposicao.Tipo,
        numero: parseInt(proposicao.Numero),
        ano: parseInt(proposicao.Ano),
        ementa: proposicao.Ementa,
        dataApresentacao: proposicao.DataApresentacao,
        situacao: proposicao.Situacao,
        url: proposicao.Url,
      }));
    } catch (error) {
      console.error(`Error fetching propositions for senator ${senadorId}:`, error);
      throw new Error(`Failed to fetch propositions for senator ${senadorId} from Senado API`);
    }
  }

  async getVotacoesSenador(senadorId: number): Promise<VotoSenado[]> {
    try {
      const response = await this.api.get(`/senadores/${senadorId}/votacoes`);
      
      // Transform response to our format
      const votacoes = response.data.Votacoes?.Votacao || [];
      
      return votacoes.map((votacao: any, index: number) => ({
        id: index + 1, // Generate ID since API might not provide one
        senadorId,
        votacaoId: parseInt(votacao.CodigoVotacao) || index + 1,
        tipoVoto: votacao.Voto,
        dataVotacao: votacao.DataVotacao,
        proposicaoId: votacao.CodigoProposicao ? parseInt(votacao.CodigoProposicao) : undefined,
      }));
    } catch (error) {
      console.error(`Error fetching votes for senator ${senadorId}:`, error);
      throw new Error(`Failed to fetch votes for senator ${senadorId} from Senado API`);
    }
  }

  async getPresencasSenador(senadorId: number): Promise<PresencaSenado[]> {
    try {
      const response = await this.api.get(`/senadores/${senadorId}/presencas`);
      
      // Transform response to our format
      const presencas = response.data.Presencas?.Presenca || [];
      
      return presencas.map((presenca: any, index: number) => ({
        id: index + 1, // Generate ID since API might not provide one
        senadorId,
        dataSessao: presenca.DataSessao,
        tipoSessao: presenca.TipoSessao,
        presente: presenca.Presente === 'Sim',
        justificado: presenca.Justificado === 'Sim',
      }));
    } catch (error) {
      console.error(`Error fetching presences for senator ${senadorId}:`, error);
      throw new Error(`Failed to fetch presences for senator ${senadorId} from Senado API`);
    }
  }

  async syncSenadorData(senadorId: number): Promise<any> {
    try {
      // Get basic senator info
      const senador = await this.getSenadorById(senadorId);
      
      // Get all related data
      const [despesas, proposicoes, votacoes, presencas] = await Promise.all([
        this.getDespesasSenador(senadorId),
        this.getProposicoesSenador(senadorId),
        this.getVotacoesSenador(senadorId),
        this.getPresencasSenador(senadorId),
      ]);

      // Return all data for storage
      return {
        senador,
        despesas,
        proposicoes,
        votacoes,
        presencas,
      };
    } catch (error) {
      console.error(`Error syncing data for senator ${senadorId}:`, error);
      throw new Error(`Failed to sync data for senator ${senadorId}`);
    }
  }

  async syncAllSenadores(): Promise<any[]> {
    try {
      const senadores = await this.getSenadores();
      const syncResults = [];

      for (const senador of senadores) {
        try {
          const result = await this.syncSenadorData(senador.id);
          syncResults.push({ success: true, senadorId: senador.id, data: result });
        } catch (error) {
          syncResults.push({ success: false, senadorId: senador.id, error: error.message });
        }
      }

      return syncResults;
    } catch (error) {
      console.error('Error syncing all senators:', error);
      throw new Error('Failed to sync all senators from Senado API');
    }
  }
}

export const senadoService = new SenadoService();