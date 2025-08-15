'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '@/components/ui/pagination';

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

export default function Home() {
  const [deputados, setDeputados] = useState<Parliamentarian[]>([]);
  const [senadores, setSenadores] = useState<Parliamentarian[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [orderBy, setOrderBy] = useState('eficaciaLegislativa');
  const [order, setOrder] = useState('desc');

  useEffect(() => {
    fetchData();
  }, []);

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

  const getKpiColor = (value: number) => {
    if (value >= 80) return 'text-green-600';
    if (value >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const filterAndSortData = (data: Parliamentarian[]) => {
    let filtered = data.filter(item =>
      item.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.siglaPartido.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.siglaUf.toLowerCase().includes(searchTerm.toLowerCase())
    );

    filtered.sort((a, b) => {
      const aValue = a[orderBy as keyof Parliamentarian] as number;
      const bValue = b[orderBy as keyof Parliamentarian] as number;
      return order === 'desc' ? bValue - aValue : aValue - bValue;
    });

    return filtered;
  };

  const paginateData = (data: Parliamentarian[]) => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return data.slice(startIndex, startIndex + itemsPerPage);
  };

  const renderParliamentarianTable = (data: Parliamentarian[], type: 'deputados' | 'senadores') => {
    const filteredData = filterAndSortData(data);
    const paginatedData = paginateData(filteredData);
    const totalPages = Math.ceil(filteredData.length / itemsPerPage);

    return (
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <Input
            placeholder={`Buscar ${type}...`}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1"
          />
          <Select value={orderBy} onValueChange={setOrderBy}>
            <SelectTrigger className="w-full sm:w-[200px]">
              <SelectValue placeholder="Ordenar por" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="eficaciaLegislativa">Eficácia Legislativa</SelectItem>
              <SelectItem value="responsabilidadeFiscal">Responsabilidade Fiscal</SelectItem>
              <SelectItem value="lealdadePartidaria">Lealdade Partidária</SelectItem>
              <SelectItem value="presencaParticipacao">Presença e Participação</SelectItem>
            </SelectContent>
          </Select>
          <Select value={order} onValueChange={setOrder}>
            <SelectTrigger className="w-full sm:w-[120px]">
              <SelectValue placeholder="Ordem" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="desc">Descendente</SelectItem>
              <SelectItem value="asc">Ascendente</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[100px]">Foto</TableHead>
                <TableHead>Nome</TableHead>
                <TableHead>Partido/UF</TableHead>
                <TableHead>Eficácia Legislativa</TableHead>
                <TableHead>Responsabilidade Fiscal</TableHead>
                <TableHead>Lealdade Partidária</TableHead>
                <TableHead>Presença e Participação</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedData.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <Avatar className="w-12 h-12">
                      <AvatarImage src={item.urlFoto} alt={item.nome} />
                      <AvatarFallback>
                        {item.nome.split(' ').map(n => n[0]).join('').substring(0, 2)}
                      </AvatarFallback>
                    </Avatar>
                  </TableCell>
                  <TableCell className="font-medium">{item.nome}</TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {item.siglaPartido}/{item.siglaUf}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <Progress value={item.eficaciaLegislativa} className="w-20" />
                      <span className={`text-sm ${getKpiColor(item.eficaciaLegislativa)}`}>
                        {item.eficaciaLegislativa.toFixed(1)}%
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <Progress value={item.responsabilidadeFiscal} className="w-20" />
                      <span className={`text-sm ${getKpiColor(item.responsabilidadeFiscal)}`}>
                        {item.responsabilidadeFiscal.toFixed(1)}%
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <Progress value={item.lealdadePartidaria} className="w-20" />
                      <span className={`text-sm ${getKpiColor(item.lealdadePartidaria)}`}>
                        {item.lealdadePartidaria.toFixed(1)}%
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <Progress value={item.presencaParticipacao} className="w-20" />
                      <span className={`text-sm ${getKpiColor(item.presencaParticipacao)}`}>
                        {item.presencaParticipacao.toFixed(1)}%
                      </span>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {totalPages > 1 && (
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  className={currentPage === 1 ? 'pointer-events-none opacity-50' : ''}
                />
              </PaginationItem>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                <PaginationItem key={page}>
                  <PaginationLink
                    onClick={() => setCurrentPage(page)}
                    isActive={currentPage === page}
                  >
                    {page}
                  </PaginationLink>
                </PaginationItem>
              ))}
              <PaginationItem>
                <PaginationNext
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  className={currentPage === totalPages ? 'pointer-events-none opacity-50' : ''}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        )}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-lg">Carregando dados dos parlamentares...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 space-y-6">
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-3xl font-bold">Fiscaliza, MBL!</CardTitle>
          <CardDescription className="text-lg">
            Plataforma interativa para fiscalização de deputados federais e senadores brasileiros
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-center">
            <div>
              <div className="text-2xl font-bold text-primary">{deputados.length}</div>
              <div className="text-sm text-muted-foreground">Deputados</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-primary">{senadores.length}</div>
              <div className="text-sm text-muted-foreground">Senadores</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-primary">
                {deputados.length + senadores.length}
              </div>
              <div className="text-sm text-muted-foreground">Total</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-primary">4</div>
              <div className="text-sm text-muted-foreground">KPIs</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="deputados" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="deputados">Deputados Federais</TabsTrigger>
          <TabsTrigger value="senadores">Senadores</TabsTrigger>
        </TabsList>
        
        <TabsContent value="deputados" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Deputados Federais - Indicadores de Desempenho</CardTitle>
              <CardDescription>
                Acompanhe os KPIs (Indicadores Chave de Desempenho) dos deputados federais
              </CardDescription>
            </CardHeader>
            <CardContent>
              {renderParliamentarianTable(deputados, 'deputados')}
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="senadores" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Senadores - Indicadores de Desempenho</CardTitle>
              <CardDescription>
                Acompanhe os KPIs (Indicadores Chave de Desempenho) dos senadores
              </CardDescription>
            </CardHeader>
            <CardContent>
              {renderParliamentarianTable(senadores, 'senadores')}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Card>
        <CardHeader>
          <CardTitle>Legenda dos KPIs</CardTitle>
          <CardDescription>Entenda os indicadores de desempenho</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-2">
              <h4 className="font-semibold">Eficácia Legislativa</h4>
              <p className="text-sm text-muted-foreground">
                Percentual de proposições apresentadas que avançaram ou foram aprovadas
              </p>
              <div className="flex gap-1">
                <Badge variant="destructive">0-59%</Badge>
                <Badge variant="secondary">60-79%</Badge>
                <Badge variant="default">80-100%</Badge>
              </div>
            </div>
            <div className="space-y-2">
              <h4 className="font-semibold">Responsabilidade Fiscal</h4>
              <p className="text-sm text-muted-foreground">
                Comparação de gastos com a média geral dos parlamentares
              </p>
              <div className="flex gap-1">
                <Badge variant="destructive">0-59%</Badge>
                <Badge variant="secondary">60-79%</Badge>
                <Badge variant="default">80-100%</Badge>
              </div>
            </div>
            <div className="space-y-2">
              <h4 className="font-semibold">Lealdade Partidária</h4>
              <p className="text-sm text-muted-foreground">
                Percentual de votos alinhados à orientação do partido
              </p>
              <div className="flex gap-1">
                <Badge variant="destructive">0-59%</Badge>
                <Badge variant="secondary">60-79%</Badge>
                <Badge variant="default">80-100%</Badge>
              </div>
            </div>
            <div className="space-y-2">
              <h4 className="font-semibold">Presença e Participação</h4>
              <p className="text-sm text-muted-foreground">
                Percentual de presença em sessões e votações nominais
              </p>
              <div className="flex gap-1">
                <Badge variant="destructive">0-59%</Badge>
                <Badge variant="secondary">60-79%</Badge>
                <Badge variant="default">80-100%</Badge>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}