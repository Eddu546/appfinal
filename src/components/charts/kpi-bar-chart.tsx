'use client';

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface KpiBarChartProps {
  data: Array<{
    name: string;
    eficaciaLegislativa: number;
    responsabilidadeFiscal: number;
    lealdadePartidaria: number;
    presencaParticipacao: number;
  }>;
  title?: string;
  description?: string;
}

export function KpiBarChart({ data, title = "Comparativo de KPIs", description = "Comparação dos indicadores de desempenho" }: KpiBarChartProps) {
  const chartData = data.map(item => ({
    name: item.name.length > 15 ? item.name.substring(0, 15) + '...' : item.name,
    'Eficácia Legislativa': item.eficaciaLegislativa,
    'Responsabilidade Fiscal': item.responsabilidadeFiscal,
    'Lealdade Partidária': item.lealdadePartidaria,
    'Presença e Participação': item.presencaParticipacao,
    fullName: item.name,
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={400}>
          <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis domain={[0, 100]} />
            <Tooltip 
              formatter={(value: number, name: string) => [`${value.toFixed(1)}%`, name]}
              labelFormatter={(label: string, payload: any) => {
                const fullName = payload?.[0]?.payload?.fullName || label;
                return fullName;
              }}
            />
            <Bar dataKey="Eficácia Legislativa" fill="#8884d8" />
            <Bar dataKey="Responsabilidade Fiscal" fill="#82ca9d" />
            <Bar dataKey="Lealdade Partidária" fill="#ffc658" />
            <Bar dataKey="Presença e Participação" fill="#ff7c7c" />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}