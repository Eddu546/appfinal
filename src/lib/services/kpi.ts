import { db } from '@/lib/db';

export interface KpiCalculations {
  eficaciaLegislativa: number;
  responsabilidadeFiscal: number;
  lealdadePartidaria: number;
  presencaParticipacao: number;
}

export class KpiService {
  // Calculate KPIs for a specific deputy
  async calculateKpiDeputado(deputadoId: number): Promise<KpiCalculations> {
    try {
      const [
        eficaciaLegislativa,
        responsabilidadeFiscal,
        lealdadePartidaria,
        presencaParticipacao,
      ] = await Promise.all([
        this.calculateEficaciaLegislativaDeputado(deputadoId),
        this.calculateResponsabilidadeFiscalDeputado(deputadoId),
        this.calculateLealdadePartidariaDeputado(deputadoId),
        this.calculatePresencaParticipacaoDeputado(deputadoId),
      ]);

      return {
        eficaciaLegislativa,
        responsabilidadeFiscal,
        lealdadePartidaria,
        presencaParticipacao,
      };
    } catch (error) {
      console.error(`Error calculating KPIs for deputy ${deputadoId}:`, error);
      throw new Error(`Failed to calculate KPIs for deputy ${deputadoId}`);
    }
  }

  // Calculate KPIs for a specific senator
  async calculateKpiSenador(senadorId: number): Promise<KpiCalculations> {
    try {
      const [
        eficaciaLegislativa,
        responsabilidadeFiscal,
        lealdadePartidaria,
        presencaParticipacao,
      ] = await Promise.all([
        this.calculateEficaciaLegislativaSenador(senadorId),
        this.calculateResponsabilidadeFiscalSenador(senadorId),
        this.calculateLealdadePartidariaSenador(senadorId),
        this.calculatePresencaParticipacaoSenador(senadorId),
      ]);

      return {
        eficaciaLegislativa,
        responsabilidadeFiscal,
        lealdadePartidaria,
        presencaParticipacao,
      };
    } catch (error) {
      console.error(`Error calculating KPIs for senator ${senadorId}:`, error);
      throw new Error(`Failed to calculate KPIs for senator ${senadorId}`);
    }
  }

  // Legislative Effectiveness for Deputies: (proposicoes_aprovadas / proposicoes_totais) * 100
  private async calculateEficaciaLegislativaDeputado(deputadoId: number): Promise<number> {
    try {
      const proposicoes = await db.proposicaoDeputado.findMany({
        where: { deputadoId },
      });

      if (proposicoes.length === 0) return 0;

      const aprovadas = proposicoes.filter(p => 
        p.situacao?.toLowerCase().includes('aprovad') ||
        p.situacao?.toLowerCase().includes('aprov') ||
        p.situacao?.toLowerCase().includes('concluíd') ||
        p.situacao?.toLowerCase().includes('conclu')
      ).length;

      return (aprovadas / proposicoes.length) * 100;
    } catch (error) {
      console.error(`Error calculating legislative effectiveness for deputy ${deputadoId}:`, error);
      return 0;
    }
  }

  // Legislative Effectiveness for Senators: (proposicoes_aprovadas / proposicoes_totais) * 100
  private async calculateEficaciaLegislativaSenador(senadorId: number): Promise<number> {
    try {
      const proposicoes = await db.proposicaoSenador.findMany({
        where: { senadorId },
      });

      if (proposicoes.length === 0) return 0;

      const aprovadas = proposicoes.filter(p => 
        p.situacao?.toLowerCase().includes('aprovad') ||
        p.situacao?.toLowerCase().includes('aprov') ||
        p.situacao?.toLowerCase().includes('concluíd') ||
        p.situacao?.toLowerCase().includes('conclu')
      ).length;

      return (aprovadas / proposicoes.length) * 100;
    } catch (error) {
      console.error(`Error calculating legislative effectiveness for senator ${senadorId}:`, error);
      return 0;
    }
  }

  // Fiscal Responsibility for Deputies: (media_gastos_parlamentar / media_gastos_geral) * 100
  private async calculateResponsabilidadeFiscalDeputado(deputadoId: number): Promise<number> {
    try {
      // Get average expenses for this deputy
      const deputadoDespesas = await db.despesaDeputado.findMany({
        where: { deputadoId },
      });

      if (deputadoDespesas.length === 0) return 100; // No expenses, good fiscal responsibility

      const mediaGastosDeputado = deputadoDespesas.reduce((sum, despesa) => sum + despesa.valor, 0) / deputadoDespesas.length;

      // Get average expenses for all deputies
      const todasDespesas = await db.despesaDeputado.findMany();
      if (todasDespesas.length === 0) return 100;

      const mediaGastosGeral = todasDespesas.reduce((sum, despesa) => sum + despesa.valor, 0) / todasDespesas.length;

      // Calculate ratio (lower is better, so we invert it)
      const ratio = mediaGastosDeputado / mediaGastosGeral;
      
      // Convert to percentage where 100% is average or below, and decreases as expenses increase
      return Math.max(0, Math.min(100, (2 - ratio) * 50));
    } catch (error) {
      console.error(`Error calculating fiscal responsibility for deputy ${deputadoId}:`, error);
      return 0;
    }
  }

  // Fiscal Responsibility for Senators: (media_gastos_parlamentar / media_gastos_geral) * 100
  private async calculateResponsabilidadeFiscalSenador(senadorId: number): Promise<number> {
    try {
      // Get average expenses for this senator
      const senadorDespesas = await db.despesaSenador.findMany({
        where: { senadorId },
      });

      if (senadorDespesas.length === 0) return 100; // No expenses, good fiscal responsibility

      const mediaGastosSenador = senadorDespesas.reduce((sum, despesa) => sum + despesa.valor, 0) / senadorDespesas.length;

      // Get average expenses for all senators
      const todasDespesas = await db.despesaSenador.findMany();
      if (todasDespesas.length === 0) return 100;

      const mediaGastosGeral = todasDespesas.reduce((sum, despesa) => sum + despesa.valor, 0) / todasDespesas.length;

      // Calculate ratio (lower is better, so we invert it)
      const ratio = mediaGastosSenador / mediaGastosGeral;
      
      // Convert to percentage where 100% is average or below, and decreases as expenses increase
      return Math.max(0, Math.min(100, (2 - ratio) * 50));
    } catch (error) {
      console.error(`Error calculating fiscal responsibility for senator ${senadorId}:`, error);
      return 0;
    }
  }

  // Party Loyalty for Deputies: (votos_alinhados / total_votos) * 100
  private async calculateLealdadePartidariaDeputado(deputadoId: number): Promise<number> {
    try {
      const deputado = await db.deputado.findUnique({
        where: { id: deputadoId },
        include: { partido: true },
      });

      if (!deputado || !deputado.partido) return 0;

      const votos = await db.votoDeputado.findMany({
        where: { deputadoId },
      });

      if (votos.length === 0) return 100; // No votes, assume good loyalty

      // This is a simplified calculation
      // In a real implementation, you would need to compare with party orientation
      // For now, we'll use a heuristic based on vote patterns
      const votosSim = votos.filter(v => v.tipoVoto === 'Sim').length;
      const votosNao = votos.filter(v => v.tipoVoto === 'Não').length;
      const abstencoes = votos.filter(v => v.tipoVoto === 'Abstenção').length;

      // Simplified: assume that consistent voting (not many abstentions) shows loyalty
      const totalVotosValidos = votosSim + votosNao;
      const consistenciaVotos = totalVotosValidos / votos.length;

      return consistenciaVotos * 100;
    } catch (error) {
      console.error(`Error calculating party loyalty for deputy ${deputadoId}:`, error);
      return 0;
    }
  }

  // Party Loyalty for Senators: (votos_alinhados / total_votos) * 100
  private async calculateLealdadePartidariaSenador(senadorId: number): Promise<number> {
    try {
      const senador = await db.senador.findUnique({
        where: { id: senadorId },
        include: { partido: true },
      });

      if (!senador || !senador.partido) return 0;

      const votos = await db.votoSenador.findMany({
        where: { senadorId },
      });

      if (votos.length === 0) return 100; // No votes, assume good loyalty

      // This is a simplified calculation
      // In a real implementation, you would need to compare with party orientation
      // For now, we'll use a heuristic based on vote patterns
      const votosSim = votos.filter(v => v.tipoVoto === 'Sim').length;
      const votosNao = votos.filter(v => v.tipoVoto === 'Não').length;
      const abstencoes = votos.filter(v => v.tipoVoto === 'Abstenção').length;

      // Simplified: assume that consistent voting (not many abstentions) shows loyalty
      const totalVotosValidos = votosSim + votosNao;
      const consistenciaVotos = totalVotosValidos / votos.length;

      return consistenciaVotos * 100;
    } catch (error) {
      console.error(`Error calculating party loyalty for senator ${senadorId}:`, error);
      return 0;
    }
  }

  // Presence and Participation for Deputies: (sessoes_presente / sessoes_totais) * 100
  private async calculatePresencaParticipacaoDeputado(deputadoId: number): Promise<number> {
    try {
      const presencas = await db.presencaDeputado.findMany({
        where: { deputadoId },
      });

      if (presencas.length === 0) return 100; // No sessions, assume perfect presence

      const presentes = presencas.filter(p => p.presente).length;
      const justificados = presencas.filter(p => p.justificado).length;

      // Count both present and justified as good attendance
      const boaPresenca = presentes + justificados;

      return (boaPresenca / presencas.length) * 100;
    } catch (error) {
      console.error(`Error calculating presence for deputy ${deputadoId}:`, error);
      return 0;
    }
  }

  // Presence and Participation for Senators: (sessoes_presente / sessoes_totais) * 100
  private async calculatePresencaParticipacaoSenador(senadorId: number): Promise<number> {
    try {
      const presencas = await db.presencaSenador.findMany({
        where: { senadorId },
      });

      if (presencas.length === 0) return 100; // No sessions, assume perfect presence

      const presentes = presencas.filter(p => p.presente).length;
      const justificados = presencas.filter(p => p.justificado).length;

      // Count both present and justified as good attendance
      const boaPresenca = presentes + justificados;

      return (boaPresenca / presencas.length) * 100;
    } catch (error) {
      console.error(`Error calculating presence for senator ${senadorId}:`, error);
      return 0;
    }
  }

  // Store KPIs for a deputy
  async storeKpiDeputado(deputadoId: number): Promise<void> {
    try {
      const kpis = await this.calculateKpiDeputado(deputadoId);

      await db.kpiDeputado.upsert({
        where: { deputadoId },
        update: {
          eficaciaLegislativa: kpis.eficaciaLegislativa,
          responsabilidadeFiscal: kpis.responsabilidadeFiscal,
          lealdadePartidaria: kpis.lealdadePartidaria,
          presencaParticipacao: kpis.presencaParticipacao,
          dataCalculo: new Date(),
        },
        create: {
          deputadoId,
          eficaciaLegislativa: kpis.eficaciaLegislativa,
          responsabilidadeFiscal: kpis.responsabilidadeFiscal,
          lealdadePartidaria: kpis.lealdadePartidaria,
          presencaParticipacao: kpis.presencaParticipacao,
          dataCalculo: new Date(),
        },
      });
    } catch (error) {
      console.error(`Error storing KPIs for deputy ${deputadoId}:`, error);
      throw new Error(`Failed to store KPIs for deputy ${deputadoId}`);
    }
  }

  // Store KPIs for a senator
  async storeKpiSenador(senadorId: number): Promise<void> {
    try {
      const kpis = await this.calculateKpiSenador(senadorId);

      await db.kpiSenador.upsert({
        where: { senadorId },
        update: {
          eficaciaLegislativa: kpis.eficaciaLegislativa,
          responsabilidadeFiscal: kpis.responsabilidadeFiscal,
          lealdadePartidaria: kpis.lealdadePartidaria,
          presencaParticipacao: kpis.presencaParticipacao,
          dataCalculo: new Date(),
        },
        create: {
          senadorId,
          eficaciaLegislativa: kpis.eficaciaLegislativa,
          responsabilidadeFiscal: kpis.responsabilidadeFiscal,
          lealdadePartidaria: kpis.lealdadePartidaria,
          presencaParticipacao: kpis.presencaParticipacao,
          dataCalculo: new Date(),
        },
      });
    } catch (error) {
      console.error(`Error storing KPIs for senator ${senadorId}:`, error);
      throw new Error(`Failed to store KPIs for senator ${senadorId}`);
    }
  }

  // Calculate and store KPIs for all deputies
  async calculateAndStoreAllKpisDeputados(): Promise<void> {
    try {
      const deputados = await db.deputado.findMany();
      
      for (const deputado of deputados) {
        try {
          await this.storeKpiDeputado(deputado.id);
        } catch (error) {
          console.error(`Error processing KPIs for deputy ${deputado.id}:`, error);
        }
      }
    } catch (error) {
      console.error('Error calculating KPIs for all deputies:', error);
      throw new Error('Failed to calculate KPIs for all deputies');
    }
  }

  // Calculate and store KPIs for all senators
  async calculateAndStoreAllKpisSenadores(): Promise<void> {
    try {
      const senadores = await db.senador.findMany();
      
      for (const senador of senadores) {
        try {
          await this.storeKpiSenador(senador.id);
        } catch (error) {
          console.error(`Error processing KPIs for senator ${senador.id}:`, error);
        }
      }
    } catch (error) {
      console.error('Error calculating KPIs for all senators:', error);
      throw new Error('Failed to calculate KPIs for all senators');
    }
  }
}

export const kpiService = new KpiService();