import axios from 'axios';
import { apiCache } from './cache';

const CAMARA_API_BASE_URL = 'https://dadosabertos.camara.leg.br/api/v2';

export interface DeputadoCamara {
  id: number;
  nome: string;
  uri: string;
  siglaPartido: string;
  uriPartido?: string;
  siglaUf: string;
  idLegislatura: number;
  urlFoto?: string;
  dataNascimento?: string;
  email?: string;
  dataFalecimento?: string;
  situacao: string;
  condicao: string;
  website?: string;
  redeSocial?: string;
  gabinete?: string;
  telefone?: string;
}

export interface DespesaCamara {
  id: number;
  deputadoId: number;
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

export interface ProposicaoCamara {
  id: number;
  tipo: string;
  numero: number;
  ano: number;
  ementa?: string;
  dataApresentacao?: string;
  situacao?: string;
  url?: string;
}

export interface VotoCamara {
  id: number;
  deputadoId: number;
  votacaoId: number;
  tipoVoto: string;
  dataVotacao: string;
  proposicaoId?: number;
}

export interface PresencaCamara {
  id: number;
  deputadoId: number;
  dataSessao: string;
  tipoSessao: string;
  presente: boolean;
  justificado?: boolean;
}

class CamaraService {
  private api = axios.create({
    baseURL: CAMARA_API_BASE_URL,
    timeout: 30000,
  });

  async getDeputados(): Promise<DeputadoCamara[]> {
    try {
      // Use cached version if available
      const cachedData = await apiCache.getDeputados({
        ordem: 'ASC',
        ordenarPor: 'nome',
      });

      return cachedData.dados || [];
    } catch (error) {
      console.error('Error fetching deputies from cache, falling back to API:', error);
      
      // Fallback to direct API call
      const response = await this.api.get('/deputados', {
        params: {
          ordem: 'ASC',
          ordenarPor: 'nome',
        },
      });

      return response.data.dados || [];
    }
  }

  async getDeputadoById(id: number): Promise<DeputadoCamara> {
    try {
      const response = await this.api.get(`/deputados/${id}`);
      return response.data.dados;
    } catch (error) {
      console.error(`Error fetching deputy ${id}:`, error);
      throw new Error(`Failed to fetch deputy ${id} from Câmara API`);
    }
  }

  async getDespesasDeputado(deputadoId: number, ano?: number, mes?: number): Promise<DespesaCamara[]> {
    try {
      // Use cached version if available
      const params: any = {
        ordem: 'DESC',
        ordenarPor: 'data',
      };

      if (ano) params.ano = ano;
      if (mes) params.mes = mes;

      const cachedData = await apiCache.getDeputadoExpenses(deputadoId, params);
      return cachedData.dados || [];
    } catch (error) {
      console.error(`Error fetching expenses for deputy ${deputadoId} from cache, falling back to API:`, error);
      
      // Fallback to direct API call
      const params: any = {
        ordem: 'DESC',
        ordenarPor: 'data',
      };

      if (ano) params.ano = ano;
      if (mes) params.mes = mes;

      const response = await this.api.get(`/deputados/${deputadoId}/despesas`, { params });
      return response.data.dados || [];
    }
  }

  async getProposicoesDeputado(deputadoId: number): Promise<ProposicaoCamara[]> {
    try {
      // Use cached version if available
      const cachedData = await apiCache.getDeputadoPropositions(deputadoId, {
        ordem: 'DESC',
        ordenarPor: 'dataApresentacao',
      });
      return cachedData.dados || [];
    } catch (error) {
      console.error(`Error fetching propositions for deputy ${deputadoId} from cache, falling back to API:`, error);
      
      // Fallback to direct API call
      const response = await this.api.get(`/deputados/${deputadoId}/proposicoes`, {
        params: {
          ordem: 'DESC',
          ordenarPor: 'dataApresentacao',
        },
      });
      return response.data.dados || [];
    }
  }

  async getVotacoesDeputado(deputadoId: number): Promise<VotoCamara[]> {
    try {
      // Use cached version if available
      const cachedData = await apiCache.getDeputadoVotes(deputadoId, {
        ordem: 'DESC',
        ordenarPor: 'data',
      });
      return cachedData.dados || [];
    } catch (error) {
      console.error(`Error fetching votes for deputy ${deputadoId} from cache, falling back to API:`, error);
      
      // Fallback to direct API call
      const response = await this.api.get(`/deputados/${deputadoId}/votacoes`, {
        params: {
          ordem: 'DESC',
          ordenarPor: 'data',
        },
      });
      return response.data.dados || [];
    }
  }

  async getPresencasDeputado(deputadoId: number): Promise<PresencaCamara[]> {
    try {
      // Use cached version if available
      const cachedData = await apiCache.getDeputadoPresences(deputadoId, {
        ordem: 'DESC',
        ordenarPor: 'dataInicio',
      });
      
      // Transform event data to presence format
      const eventos = cachedData.dados || [];
      return eventos.map((evento: any) => ({
        id: evento.id,
        deputadoId,
        dataSessao: evento.dataInicio,
        tipoSessao: evento.tipo,
        presente: evento.situacao === 'Confirmado',
        justificado: evento.situacao === 'Justificado',
      }));
    } catch (error) {
      console.error(`Error fetching presences for deputy ${deputadoId} from cache, falling back to API:`, error);
      
      // Fallback to direct API call
      const response = await this.api.get(`/deputados/${deputadoId}/eventos`, {
        params: {
          ordem: 'DESC',
          ordenarPor: 'dataInicio',
        },
      });
      
      // Transform event data to presence format
      const eventos = response.data.dados || [];
      return eventos.map((evento: any) => ({
        id: evento.id,
        deputadoId,
        dataSessao: evento.dataInicio,
        tipoSessao: evento.tipo,
        presente: evento.situacao === 'Confirmado',
        justificado: evento.situacao === 'Justificado',
      }));
    }
  }

  async syncDeputadoData(deputadoId: number): Promise<any> {
    try {
      // Get basic deputy info
      const deputado = await this.getDeputadoById(deputadoId);
      
      // Get all related data
      const [despesas, proposicoes, votacoes, presencas] = await Promise.all([
        this.getDespesasDeputado(deputadoId),
        this.getProposicoesDeputado(deputadoId),
        this.getVotacoesDeputado(deputadoId),
        this.getPresencasDeputado(deputadoId),
      ]);

      // Return all data for storage
      return {
        deputado,
        despesas,
        proposicoes,
        votacoes,
        presencas,
      };
    } catch (error) {
      console.error(`Error syncing data for deputy ${deputadoId}:`, error);
      throw new Error(`Failed to sync data for deputy ${deputadoId}`);
    }
  }

  async syncAllDeputados(): Promise<any[]> {
    try {
      const deputados = await this.getDeputados();
      const syncResults = [];

      for (const deputado of deputados) {
        try {
          const result = await this.syncDeputadoData(deputado.id);
          syncResults.push({ success: true, deputadoId: deputado.id, data: result });
        } catch (error) {
          syncResults.push({ success: false, deputadoId: deputado.id, error: error.message });
        }
      }

      return syncResults;
    } catch (error) {
      console.error('Error syncing all deputies:', error);
      throw new Error('Failed to sync all deputies from Câmara API');
    }
  }
}

export const camaraService = new CamaraService();