'use client';

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface KpiTrendChartProps {
  data: Array<{
    date: string;
    eficaciaLegislativa: number;
    responsabilidadeFiscal: number;
    lealdadePartidaria: number;
    presencaParticipacao: number;
  }>;
  title?: string;
  description?: string;
}

export function KpiTrendChart({ 
  data, 
  title = "Evolução dos KPIs", 
  description = "Evolução temporal dos indicadores de desempenho" 
}: KpiTrendChartProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={400}>
          <LineChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis domain={[0, 100]} />
            <Tooltip formatter={(value: number) => [`${value.toFixed(1)}%`, '']} />
            <Line 
              type="monotone" 
              dataKey="eficaciaLegislativa" 
              stroke="#8884d8" 
              strokeWidth={2}
              name="Eficácia Legislativa"
            />
            <Line 
              type="monotone" 
              dataKey="responsabilidadeFiscal" 
              stroke="#82ca9d" 
              strokeWidth={2}
              name="Responsabilidade Fiscal"
            />
            <Line 
              type="monotone" 
              dataKey="lealdadePartidaria" 
              stroke="#ffc658" 
              strokeWidth={2}
              name="Lealdade Partidária"
            />
            <Line 
              type="monotone" 
              dataKey="presencaParticipacao" 
              stroke="#ff7c7c" 
              strokeWidth={2}
              name="Presença e Participação"
            />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}