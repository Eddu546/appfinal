'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { KpiBarChart } from '@/components/charts/kpi-bar-chart';
import { KpiPieChart } from '@/components/charts/kpi-pie-chart';
import { KpiRadarChart } from '@/components/charts/kpi-radar-chart';
import { KpiTrendChart } from '@/components/charts/kpi-trend-chart';

interface Parliamentarian {
  id: number;
  nome: string;
  siglaPartido: string;
  siglaUf: string;
  urlFoto?: string;
  eficaciaLegislativa: number;
  responsabilidadeFiscal: number;
  lealdadePartidaria: number;
  presencaParticipacao: number;
  dataCalculo: string;
}

export default function AnalyticsPage() {
  const [deputados, setDeputados] = useState<Parliamentarian[]>([]);
  const [senadores, setSenadores] = useState<Parliamentarian[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedType, setSelectedType] = useState<'deputados' | 'senadores'>('deputados');
  const [topPerformers, setTopPerformers] = useState<Parliamentarian[]>([]);
  const [bottomPerformers, setBottomPerformers] = useState<Parliamentarian[]>([]);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (deputados.length > 0 || senadores.length > 0) {
      calculateTopAndBottomPerformers();
    }
  }, [deputados, senadores, selectedType]);

  const fetchData = async () => {
    try {
      const [deputadosResponse, senadoresResponse] = await Promise.all([
        fetch('/api/kpi/deputados?limit=100'),
        fetch('/api/kpi/senadores?limit=100'),
      ]);

      const deputadosData = await deputadosResponse.json();
      const senadoresData = await senadoresResponse.json();

      setDeputados(deputadosData.data || []);
      setSenadores(senadoresData.data || []);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateTopAndBottomPerformers = () => {
    const data = selectedType === 'deputados' ? deputados : senadores;
    
    // Calculate overall score (average of all KPIs)
    const withScores = data.map(item => ({
      ...item,
      overallScore: (item.eficaciaLegislativa + item.responsabilidadeFiscal + item.lealdadePartidaria + item.presencaParticipacao) / 4
    }));

    const sorted = [...withScores].sort((a, b) => b.overallScore - a.overallScore);
    
    setTopPerformers(sorted.slice(0, 10));
    setBottomPerformers(sorted.slice(-10).reverse());
  };

  const getBarChartData = () => {
    const data = selectedType === 'deputados' ? deputados : senadores;
    return data.slice(0, 10).map(item => ({
      name: item.nome,
      eficaciaLegislativa: item.eficaciaLegislativa,
      responsabilidadeFiscal: item.responsabilidadeFiscal,
      lealdadePartidaria: item.lealdadePartidaria,
      presencaParticipacao: item.presencaParticipacao,
    }));
  };

  const getPieChartData = () => {
    const data = selectedType === 'deputados' ? deputados : senadores;
    
    const avgEficacia = data.reduce((sum, item) => sum + item.eficaciaLegislativa, 0) / data.length;
    const avgFiscal = data.reduce((sum, item) => sum + item.responsabilidadeFiscal, 0) / data.length;
    const avgLealdade = data.reduce((sum, item) => sum + item.lealdadePartidaria, 0) / data.length;
    const avgPresenca = data.reduce((sum, item) => sum + item.presencaParticipacao, 0) / data.length;

    return [
      { name: 'Eficácia Legislativa', value: avgEficacia, color: '#8884d8' },
      { name: 'Responsabilidade Fiscal', value: avgFiscal, color: '#82ca9d' },
      { name: 'Lealdade Partidária', value: avgLealdade, color: '#ffc658' },
      { name: 'Presença e Participação', value: avgPresenca, color: '#ff7c7c' },
    ];
  };

  const getRadarChartData = (parliamentarian: Parliamentarian) => {
    return [
      { subject: 'Eficácia Legislativa', value: parliamentarian.eficaciaLegislativa, fullMark: 100 },
      { subject: 'Responsabilidade Fiscal', value: parliamentarian.responsabilidadeFiscal, fullMark: 100 },
      { subject: 'Lealdade Partidária', value: parliamentarian.lealdadePartidaria, fullMark: 100 },
      { subject: 'Presença e Participação', value: parliamentarian.presencaParticipacao, fullMark: 100 },
    ];
  };

  const getTrendChartData = () => {
    // Mock trend data for the last 6 months
    const data = selectedType === 'deputados' ? deputados : senadores;
    const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun'];
    
    return months.map((month, index) => {
      const monthData = data.slice(0, 10); // Use first 10 for trend calculation
      const avgEficacia = monthData.reduce((sum, item) => sum + item.eficaciaLegislativa, 0) / monthData.length;
      const avgFiscal = monthData.reduce((sum, item) => sum + item.responsabilidadeFiscal, 0) / monthData.length;
      const avgLealdade = monthData.reduce((sum, item) => sum + item.lealdadePartidaria, 0) / monthData.length;
      const avgPresenca = monthData.reduce((sum, item) => sum + item.presencaParticipacao, 0) / monthData.length;

      return {
        date: month,
        eficaciaLegislativa: avgEficacia * (0.9 + Math.random() * 0.2), // Add some variation
        responsabilidadeFiscal: avgFiscal * (0.9 + Math.random() * 0.2),
        lealdadePartidaria: avgLealdade * (0.9 + Math.random() * 0.2),
        presencaParticipacao: avgPresenca * (0.9 + Math.random() * 0.2),
      };
    });
  };

  const renderPerformerCard = (performer: Parliamentarian, rank: number, isTop: boolean) => (
    <Card key={performer.id}>
      <CardContent className="p-4">
        <div className="flex items-center space-x-4">
          <div className="flex-shrink-0">
            <Badge variant={isTop ? "default" : "destructive"} className="w-8 h-8 rounded-full flex items-center justify-center">
              {rank}
            </Badge>
          </div>
          <Avatar className="w-12 h-12">
            <AvatarImage src={performer.urlFoto} alt={performer.nome} />
            <AvatarFallback>
              {performer.nome.split(' ').map(n => n[0]).join('').substring(0, 2)}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">
              {performer.nome}
            </p>
            <p className="text-sm text-gray-500">
              {performer.siglaPartido}/{performer.siglaUf}
            </p>
          </div>
          <div className="text-right">
            <div className="text-lg font-semibold text-gray-900">
              {((performer.eficaciaLegislativa + performer.responsabilidadeFiscal + performer.lealdadePartidaria + performer.presencaParticipacao) / 4).toFixed(1)}%
            </div>
            <div className="text-xs text-gray-500">Média Geral</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-lg">Carregando dados de análise...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 space-y-6">
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-3xl font-bold">Análise de Dados</CardTitle>
          <CardDescription className="text-lg">
            Visualização completa dos indicadores de desempenho parlamentar
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex justify-center">
            <Select value={selectedType} onValueChange={(value: 'deputados' | 'senadores') => setSelectedType(value)}>
              <SelectTrigger className="w-64">
                <SelectValue placeholder="Selecione o tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="deputados">Deputados Federais</SelectItem>
                <SelectItem value="senadores">Senadores</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Visão Geral</TabsTrigger>
          <TabsTrigger value="comparison">Comparativos</TabsTrigger>
          <TabsTrigger value="trends">Tendências</TabsTrigger>
          <TabsTrigger value="profiles">Perfis</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <KpiBarChart data={getBarChartData()} />
            <KpiPieChart data={getPieChartData()} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  🏆 Top 10 Performers
                </CardTitle>
                <CardDescription>
                  Os {selectedType === 'deputados' ? 'deputados' : 'senadores'} com melhores médias de KPIs
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {topPerformers.map((performer, index) => renderPerformerCard(performer, index + 1, true))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  ⚠️ Precisam de Atenção
                </CardTitle>
                <CardDescription>
                  Os {selectedType === 'deputados' ? 'deputados' : 'senadores'} com menores médias de KPIs
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {bottomPerformers.map((performer, index) => renderPerformerCard(performer, index + 1, false))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="comparison" className="space-y-6">
          <KpiBarChart 
            data={getBarChartData()} 
            title="Comparativo Detalhado"
            description="Comparação lado a lado dos 10 primeiros parlamentares"
          />
        </TabsContent>

        <TabsContent value="trends" className="space-y-6">
          <KpiTrendChart 
            data={getTrendChartData()}
            title="Evolução Temporal"
            description="Tendências dos KPIs ao longo do tempo (dados simulados)"
          />
        </TabsContent>

        <TabsContent value="profiles" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {topPerformers.slice(0, 4).map((performer, index) => (
              <KpiRadarChart
                key={performer.id}
                data={getRadarChartData(performer)}
                title={`Perfil: ${performer.nome}`}
                description={`${performer.siglaPartido}/${performer.siglaUf} - Rank ${index + 1}`}
              />
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}