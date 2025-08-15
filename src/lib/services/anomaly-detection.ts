import { db } from '@/lib/db';

export interface Anomaly {
  id: number;
  parliamentarianId: number;
  parliamentarianType: 'deputado' | 'senador';
  type: 'expense' | 'vote' | 'presence' | 'proposition';
  severity: 'low' | 'medium' | 'high';
  description: string;
  detectedAt: Date;
  metadata?: {
    field: string;
    expectedValue: number;
    actualValue: number;
    deviation: number;
    threshold: number;
  };
}

export class AnomalyDetectionService {
  // Z-score calculation for statistical anomaly detection
  private calculateZScore(value: number, mean: number, stdDev: number): number {
    if (stdDev === 0) return 0;
    return Math.abs((value - mean) / stdDev);
  }

  // IQR (Interquartile Range) for outlier detection
  private calculateIQR(values: number[]): { q1: number; q3: number; iqr: number } {
    const sorted = [...values].sort((a, b) => a - b);
    const q1Index = Math.floor(sorted.length * 0.25);
    const q3Index = Math.floor(sorted.length * 0.75);
    
    const q1 = sorted[q1Index];
    const q3 = sorted[q3Index];
    const iqr = q3 - q1;
    
    return { q1, q3, iqr };
  }

  // Detect anomalies in deputy expenses
  async detectExpenseAnomaliesDeputado(deputadoId: number): Promise<Anomaly[]> {
    const anomalies: Anomaly[] = [];

    try {
      // Get all expenses for the deputy
      const despesas = await db.despesaDeputado.findMany({
        where: { deputadoId },
      });

      if (despesas.length === 0) return anomalies;

      // Group expenses by type
      const expensesByType: { [key: string]: number[] } = {};
      despesas.forEach(despesa => {
        if (!expensesByType[despesa.tipoDespesa]) {
          expensesByType[despesa.tipoDespesa] = [];
        }
        expensesByType[despesa.tipoDespesa].push(despesa.valor);
      });

      // Get average expenses for all deputies (for comparison)
      const todasDespesas = await db.despesaDeputado.findMany();
      const avgExpensesByType: { [key: string]: number[] } = {};
      todasDespesas.forEach(despesa => {
        if (!avgExpensesByType[despesa.tipoDespesa]) {
          avgExpensesByType[despesa.tipoDespesa] = [];
        }
        avgExpensesByType[despesa.tipoDespesa].push(despesa.valor);
      });

      // Check for anomalies in each expense type
      for (const [tipo, valores] of Object.entries(expensesByType)) {
        const avgValores = avgExpensesByType[tipo] || [];
        
        if (avgValores.length === 0) continue;

        // Calculate statistics
        const mean = avgValores.reduce((sum, val) => sum + val, 0) / avgValores.length;
        const variance = avgValores.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / avgValores.length;
        const stdDev = Math.sqrt(variance);

        // Check each expense for anomalies
        valores.forEach(valor => {
          const zScore = this.calculateZScore(valor, mean, stdDev);
          
          if (zScore > 2.5) { // High anomaly
            anomalies.push({
              id: Date.now() + Math.random(),
              parliamentarianId: deputadoId,
              parliamentarianType: 'deputado',
              type: 'expense',
              severity: zScore > 3 ? 'high' : 'medium',
              description: `Despesa anormal detectada: ${tipo} no valor de R$ ${valor.toFixed(2)} (${zScore.toFixed(1)} desvios padrão acima da média)`,
              detectedAt: new Date(),
              metadata: {
                field: tipo,
                expectedValue: mean,
                actualValue: valor,
                deviation: zScore,
                threshold: 2.5,
              },
            });
          }
        });
      }

      // Check for unusual frequency of expenses
      const monthlyExpenses: { [key: string]: number } = {};
      despesas.forEach(despesa => {
        const monthKey = `${despesa.ano}-${despesa.mes}`;
        monthlyExpenses[monthKey] = (monthlyExpenses[monthKey] || 0) + 1;
      });

      const avgMonthlyExpenses = Object.values(monthlyExpenses);
      if (avgMonthlyExpenses.length > 0) {
        const avgFrequency = avgMonthlyExpenses.reduce((sum, val) => sum + val, 0) / avgMonthlyExpenses.length;
        const freqVariance = avgMonthlyExpenses.reduce((sum, val) => sum + Math.pow(val - avgFrequency, 2), 0) / avgMonthlyExpenses.length;
        const freqStdDev = Math.sqrt(freqVariance);

        Object.entries(monthlyExpenses).forEach(([month, frequency]) => {
          const zScore = this.calculateZScore(frequency, avgFrequency, freqStdDev);
          
          if (zScore > 2) {
            anomalies.push({
              id: Date.now() + Math.random(),
              parliamentarianId: deputadoId,
              parliamentarianType: 'deputado',
              type: 'expense',
              severity: zScore > 2.5 ? 'high' : 'medium',
              description: `Frequência anormal de despesas em ${month}: ${frequency} despesas (${zScore.toFixed(1)} desvios padrão acima da média)`,
              detectedAt: new Date(),
              metadata: {
                field: 'frequency',
                expectedValue: avgFrequency,
                actualValue: frequency,
                deviation: zScore,
                threshold: 2,
              },
            });
          }
        });
      }

      return anomalies;
    } catch (error) {
      console.error(`Error detecting expense anomalies for deputy ${deputadoId}:`, error);
      return anomalies;
    }
  }

  // Detect anomalies in senator expenses
  async detectExpenseAnomaliesSenador(senadorId: number): Promise<Anomaly[]> {
    const anomalies: Anomaly[] = [];

    try {
      // Get all expenses for the senator
      const despesas = await db.despesaSenador.findMany({
        where: { senadorId },
      });

      if (despesas.length === 0) return anomalies;

      // Group expenses by type
      const expensesByType: { [key: string]: number[] } = {};
      despesas.forEach(despesa => {
        if (!expensesByType[despesa.tipoDespesa]) {
          expensesByType[despesa.tipoDespesa] = [];
        }
        expensesByType[despesa.tipoDespesa].push(despesa.valor);
      });

      // Get average expenses for all senators (for comparison)
      const todasDespesas = await db.despesaSenador.findMany();
      const avgExpensesByType: { [key: string]: number[] } = {};
      todasDespesas.forEach(despesa => {
        if (!avgExpensesByType[despesa.tipoDespesa]) {
          avgExpensesByType[despesa.tipoDespesa] = [];
        }
        avgExpensesByType[despesa.tipoDespesa].push(despesa.valor);
      });

      // Check for anomalies in each expense type
      for (const [tipo, valores] of Object.entries(expensesByType)) {
        const avgValores = avgExpensesByType[tipo] || [];
        
        if (avgValores.length === 0) continue;

        // Calculate statistics
        const mean = avgValores.reduce((sum, val) => sum + val, 0) / avgValores.length;
        const variance = avgValores.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / avgValores.length;
        const stdDev = Math.sqrt(variance);

        // Check each expense for anomalies
        valores.forEach(valor => {
          const zScore = this.calculateZScore(valor, mean, stdDev);
          
          if (zScore > 2.5) { // High anomaly
            anomalies.push({
              id: Date.now() + Math.random(),
              parliamentarianId: senadorId,
              parliamentarianType: 'senador',
              type: 'expense',
              severity: zScore > 3 ? 'high' : 'medium',
              description: `Despesa anormal detectada: ${tipo} no valor de R$ ${valor.toFixed(2)} (${zScore.toFixed(1)} desvios padrão acima da média)`,
              detectedAt: new Date(),
              metadata: {
                field: tipo,
                expectedValue: mean,
                actualValue: valor,
                deviation: zScore,
                threshold: 2.5,
              },
            });
          }
        });
      }

      return anomalies;
    } catch (error) {
      console.error(`Error detecting expense anomalies for senator ${senadorId}:`, error);
      return anomalies;
    }
  }

  // Detect anomalies in voting patterns
  async detectVoteAnomaliesDeputado(deputadoId: number): Promise<Anomaly[]> {
    const anomalies: Anomaly[] = [];

    try {
      // Get all votes for the deputy
      const votos = await db.votoDeputado.findMany({
        where: { deputadoId },
      });

      if (votos.length === 0) return anomalies;

      // Analyze voting patterns
      const voteTypes = votos.reduce((acc, voto) => {
        acc[voto.tipoVoto] = (acc[voto.tipoVoto] || 0) + 1;
        return acc;
      }, {} as { [key: string]: number });

      // Check for unusual abstention rate
      const totalVotes = votos.length;
      const abstencoes = voteTypes['Abstenção'] || 0;
      const abstentionRate = abstencoes / totalVotes;

      if (abstentionRate > 0.3) { // More than 30% abstentions
        anomalies.push({
          id: Date.now() + Math.random(),
          parliamentarianId: deputadoId,
          parliamentarianType: 'deputado',
          type: 'vote',
          severity: abstentionRate > 0.5 ? 'high' : 'medium',
          description: `Alta taxa de abstenções: ${(abstentionRate * 100).toFixed(1)}% (${abstencoes} de ${totalVotes} votos)`,
          detectedAt: new Date(),
          metadata: {
            field: 'abstention_rate',
            expectedValue: 0.15, // 15% is considered normal
            actualValue: abstentionRate,
            deviation: abstentionRate - 0.15,
            threshold: 0.15,
          },
        });
      }

      // Check for unusual voting patterns (e.g., always voting the same way)
      const simVotes = voteTypes['Sim'] || 0;
      const naoVotes = voteTypes['Não'] || 0;
      const totalValidVotes = simVotes + naoVotes;

      if (totalValidVotes > 10) { // Only check if there are enough votes
        const simRate = simVotes / totalValidVotes;
        const naoRate = naoVotes / totalValidVotes;

        if (simRate > 0.95 || naoRate > 0.95) {
          anomalies.push({
            id: Date.now() + Math.random(),
            parliamentarianId: deputadoId,
            parliamentarianType: 'deputado',
            type: 'vote',
            severity: 'low',
            description: `Padrão de votação muito consistente: ${simRate > 0.95 ? 'Sim' : 'Não'} em ${(Math.max(simRate, naoRate) * 100).toFixed(1)}% dos votos`,
            detectedAt: new Date(),
            metadata: {
              field: 'voting_pattern',
              expectedValue: 0.7, // 70% is considered normal for party loyalty
              actualValue: Math.max(simRate, naoRate),
              deviation: Math.abs(Math.max(simRate, naoRate) - 0.7),
              threshold: 0.25,
            },
          });
        }
      }

      return anomalies;
    } catch (error) {
      console.error(`Error detecting vote anomalies for deputy ${deputadoId}:`, error);
      return anomalies;
    }
  }

  // Detect anomalies in senator voting patterns
  async detectVoteAnomaliesSenador(senadorId: number): Promise<Anomaly[]> {
    const anomalies: Anomaly[] = [];

    try {
      // Get all votes for the senator
      const votos = await db.votoSenador.findMany({
        where: { senadorId },
      });

      if (votos.length === 0) return anomalies;

      // Analyze voting patterns (same logic as deputies)
      const voteTypes = votos.reduce((acc, voto) => {
        acc[voto.tipoVoto] = (acc[voto.tipoVoto] || 0) + 1;
        return acc;
      }, {} as { [key: string]: number });

      // Check for unusual abstention rate
      const totalVotes = votos.length;
      const abstencoes = voteTypes['Abstenção'] || 0;
      const abstentionRate = abstencoes / totalVotes;

      if (abstentionRate > 0.3) {
        anomalies.push({
          id: Date.now() + Math.random(),
          parliamentarianId: senadorId,
          parliamentarianType: 'senador',
          type: 'vote',
          severity: abstentionRate > 0.5 ? 'high' : 'medium',
          description: `Alta taxa de abstenções: ${(abstentionRate * 100).toFixed(1)}% (${abstencoes} de ${totalVotes} votos)`,
          detectedAt: new Date(),
          metadata: {
            field: 'abstention_rate',
            expectedValue: 0.15,
            actualValue: abstentionRate,
            deviation: abstentionRate - 0.15,
            threshold: 0.15,
          },
        });
      }

      return anomalies;
    } catch (error) {
      console.error(`Error detecting vote anomalies for senator ${senadorId}:`, error);
      return anomalies;
    }
  }

  // Detect anomalies in presence patterns
  async detectPresenceAnomaliesDeputado(deputadoId: number): Promise<Anomaly[]> {
    const anomalies: Anomaly[] = [];

    try {
      // Get all presence records for the deputy
      const presencas = await db.presencaDeputado.findMany({
        where: { deputadoId },
      });

      if (presencas.length === 0) return anomalies;

      // Calculate presence rate
      const presentes = presencas.filter(p => p.presente).length;
      const justificados = presencas.filter(p => p.justificado).length;
      const totalPresencas = presencas.length;

      const presenceRate = presentes / totalPresencas;
      const justifiedRate = justificados / totalPresencas;

      // Check for low presence rate
      if (presenceRate < 0.5) { // Less than 50% presence
        anomalies.push({
          id: Date.now() + Math.random(),
          parliamentarianId: deputadoId,
          parliamentarianType: 'deputado',
          type: 'presence',
          severity: presenceRate < 0.3 ? 'high' : 'medium',
          description: `Baixa taxa de presença: ${(presenceRate * 100).toFixed(1)}% (${presentes} de ${totalPresencas} sessões)`,
          detectedAt: new Date(),
          metadata: {
            field: 'presence_rate',
            expectedValue: 0.8, // 80% is considered good
            actualValue: presenceRate,
            deviation: 0.8 - presenceRate,
            threshold: 0.3,
          },
        });
      }

      // Check for high justification rate
      if (justifiedRate > 0.4) { // More than 40% justified absences
        anomalies.push({
          id: Date.now() + Math.random(),
          parliamentarianId: deputadoId,
          parliamentarianType: 'deputado',
          type: 'presence',
          severity: justifiedRate > 0.6 ? 'high' : 'medium',
          description: `Alta taxa de justificativas: ${(justifiedRate * 100).toFixed(1)}% (${justificados} de ${totalPresencas} sessões)`,
          detectedAt: new Date(),
          metadata: {
            field: 'justification_rate',
            expectedValue: 0.1, // 10% is considered normal
            actualValue: justifiedRate,
            deviation: justifiedRate - 0.1,
            threshold: 0.3,
          },
        });
      }

      return anomalies;
    } catch (error) {
      console.error(`Error detecting presence anomalies for deputy ${deputadoId}:`, error);
      return anomalies;
    }
  }

  // Detect anomalies in senator presence patterns
  async detectPresenceAnomaliesSenador(senadorId: number): Promise<Anomaly[]> {
    const anomalies: Anomaly[] = [];

    try {
      // Get all presence records for the senator
      const presencas = await db.presencaSenador.findMany({
        where: { senadorId },
      });

      if (presencas.length === 0) return anomalies;

      // Calculate presence rate (same logic as deputies)
      const presentes = presencas.filter(p => p.presente).length;
      const justificados = presencas.filter(p => p.justificado).length;
      const totalPresencas = presencas.length;

      const presenceRate = presentes / totalPresencas;
      const justifiedRate = justificados / totalPresencas;

      // Check for low presence rate
      if (presenceRate < 0.5) {
        anomalies.push({
          id: Date.now() + Math.random(),
          parliamentarianId: senadorId,
          parliamentarianType: 'senador',
          type: 'presence',
          severity: presenceRate < 0.3 ? 'high' : 'medium',
          description: `Baixa taxa de presença: ${(presenceRate * 100).toFixed(1)}% (${presentes} de ${totalPresencas} sessões)`,
          detectedAt: new Date(),
          metadata: {
            field: 'presence_rate',
            expectedValue: 0.8,
            actualValue: presenceRate,
            deviation: 0.8 - presenceRate,
            threshold: 0.3,
          },
        });
      }

      // Check for high justification rate
      if (justifiedRate > 0.4) {
        anomalies.push({
          id: Date.now() + Math.random(),
          parliamentarianId: senadorId,
          parliamentarianType: 'senador',
          type: 'presence',
          severity: justifiedRate > 0.6 ? 'high' : 'medium',
          description: `Alta taxa de justificativas: ${(justifiedRate * 100).toFixed(1)}% (${justificados} de ${totalPresencas} sessões)`,
          detectedAt: new Date(),
          metadata: {
            field: 'justification_rate',
            expectedValue: 0.1,
            actualValue: justifiedRate,
            deviation: justifiedRate - 0.1,
            threshold: 0.3,
          },
        });
      }

      return anomalies;
    } catch (error) {
      console.error(`Error detecting presence anomalies for senator ${senadorId}:`, error);
      return anomalies;
    }
  }

  // Comprehensive anomaly detection for a deputy
  async detectAllAnomaliesDeputado(deputadoId: number): Promise<Anomaly[]> {
    const [expenseAnomalies, voteAnomalies, presenceAnomalies] = await Promise.all([
      this.detectExpenseAnomaliesDeputado(deputadoId),
      this.detectVoteAnomaliesDeputado(deputadoId),
      this.detectPresenceAnomaliesDeputado(deputadoId),
    ]);

    return [...expenseAnomalies, ...voteAnomalies, ...presenceAnomalies];
  }

  // Comprehensive anomaly detection for a senator
  async detectAllAnomaliesSenador(senadorId: number): Promise<Anomaly[]> {
    const [expenseAnomalies, voteAnomalies, presenceAnomalies] = await Promise.all([
      this.detectExpenseAnomaliesSenador(senadorId),
      this.detectVoteAnomaliesSenador(senadorId),
      this.detectPresenceAnomaliesSenador(senadorId),
    ]);

    return [...expenseAnomalies, ...voteAnomalies, ...presenceAnomalies];
  }

  // Detect anomalies for all parliamentarians
  async detectAllAnomalies(): Promise<{ deputies: Anomaly[]; senators: Anomaly[] }> {
    try {
      const [deputados, senadores] = await Promise.all([
        db.deputado.findMany(),
        db.senador.findMany(),
      ]);

      const deputyAnomalies: Anomaly[] = [];
      const senatorAnomalies: Anomaly[] = [];

      // Process deputies in batches
      for (let i = 0; i < deputados.length; i += 10) {
        const batch = deputados.slice(i, i + 10);
        const batchAnomalies = await Promise.all(
          batch.map(deputado => this.detectAllAnomaliesDeputado(deputado.id))
        );
        deputyAnomalies.push(...batchAnomalies.flat());
      }

      // Process senators in batches
      for (let i = 0; i < senadores.length; i += 10) {
        const batch = senadores.slice(i, i + 10);
        const batchAnomalies = await Promise.all(
          batch.map(senador => this.detectAllAnomaliesSenador(senador.id))
        );
        senatorAnomalies.push(...batchAnomalies.flat());
      }

      return {
        deputies: deputyAnomalies,
        senators: senatorAnomalies,
      };
    } catch (error) {
      console.error('Error detecting all anomalies:', error);
      return { deputies: [], senators: [] };
    }
  }
}

export const anomalyDetectionService = new AnomalyDetectionService();