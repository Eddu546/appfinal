import { NextRequest, NextResponse } from 'next/server';
import { camaraService } from '@/lib/services/camara';
import { db } from '@/lib/db';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const deputadoId = parseInt(params.id);
    
    if (isNaN(deputadoId)) {
      return NextResponse.json(
        { error: 'Invalid deputy ID' },
        { status: 400 }
      );
    }

    // Get data from Câmara API
    const camaraData = await camaraService.syncDeputadoData(deputadoId);

    // Store data in database
    const { deputado, despesas, proposicoes, votacoes, presencas } = camaraData;

    // Upsert deputy
    await db.deputado.upsert({
      where: { id: deputado.id },
      update: {
        nome: deputado.nome,
        uri: deputado.uri,
        siglaPartido: deputado.siglaPartido,
        uriPartido: deputado.uriPartido,
        siglaUf: deputado.siglaUf,
        idLegislatura: deputado.idLegislatura,
        urlFoto: deputado.urlFoto,
        dataNascimento: deputado.dataNascimento ? new Date(deputado.dataNascimento) : null,
        email: deputado.email,
        dataFalecimento: deputado.dataFalecimento ? new Date(deputado.dataFalecimento) : null,
        situacao: deputado.situacao,
        condicao: deputado.condicao,
        website: deputado.website,
        redeSocial: deputado.redeSocial,
        gabinete: deputado.gabinete,
        telefone: deputado.telefone,
      },
      create: {
        id: deputado.id,
        nome: deputado.nome,
        uri: deputado.uri,
        siglaPartido: deputado.siglaPartido,
        uriPartido: deputado.uriPartido,
        siglaUf: deputado.siglaUf,
        idLegislatura: deputado.idLegislatura,
        urlFoto: deputado.urlFoto,
        dataNascimento: deputado.dataNascimento ? new Date(deputado.dataNascimento) : null,
        email: deputado.email,
        dataFalecimento: deputado.dataFalecimento ? new Date(deputado.dataFalecimento) : null,
        situacao: deputado.situacao,
        condicao: deputado.condicao,
        website: deputado.website,
        redeSocial: deputado.redeSocial,
        gabinete: deputado.gabinete,
        telefone: deputado.telefone,
      },
    });

    // Upsert party
    await db.partido.upsert({
      where: { sigla: deputado.siglaPartido },
      update: {
        nome: deputado.siglaPartido, // We'll need to fetch party details separately
      },
      create: {
        sigla: deputado.siglaPartido,
        nome: deputado.siglaPartido, // Temporary, should fetch actual party name
      },
    });

    // Store expenses
    for (const despesa of despesas) {
      await db.despesaDeputado.upsert({
        where: { id: despesa.id },
        update: {
          deputadoId: despesa.deputadoId,
          ano: despesa.ano,
          mes: despesa.mes,
          tipoDespesa: despesa.tipoDespesa,
          cnpjCpf: despesa.cnpjCpf,
          fornecedor: despesa.fornecedor,
          documento: despesa.documento,
          data: new Date(despesa.data),
          valor: despesa.valor,
          urlDocumento: despesa.urlDocumento,
        },
        create: {
          id: despesa.id,
          deputadoId: despesa.deputadoId,
          ano: despesa.ano,
          mes: despesa.mes,
          tipoDespesa: despesa.tipoDespesa,
          cnpjCpf: despesa.cnpjCpf,
          fornecedor: despesa.fornecedor,
          documento: despesa.documento,
          data: new Date(despesa.data),
          valor: despesa.valor,
          urlDocumento: despesa.urlDocumento,
        },
      });
    }

    // Store propositions
    for (const proposicao of proposicoes) {
      await db.proposicaoDeputado.upsert({
        where: { id: proposicao.id },
        update: {
          deputadoId: proposicao.deputadoId,
          tipo: proposicao.tipo,
          numero: proposicao.numero,
          ano: proposicao.ano,
          ementa: proposicao.ementa,
          dataApresentacao: proposicao.dataApresentacao ? new Date(proposicao.dataApresentacao) : null,
          situacao: proposicao.situacao,
          url: proposicao.url,
        },
        create: {
          id: proposicao.id,
          deputadoId: proposicao.deputadoId,
          tipo: proposicao.tipo,
          numero: proposicao.numero,
          ano: proposicao.ano,
          ementa: proposicao.ementa,
          dataApresentacao: proposicao.dataApresentacao ? new Date(proposicao.dataApresentacao) : null,
          situacao: proposicao.situacao,
          url: proposicao.url,
        },
      });
    }

    // Store votes
    for (const voto of votacoes) {
      await db.votoDeputado.upsert({
        where: { id: voto.id },
        update: {
          deputadoId: voto.deputadoId,
          votacaoId: voto.votacaoId,
          tipoVoto: voto.tipoVoto,
          dataVotacao: new Date(voto.dataVotacao),
          proposicaoId: voto.proposicaoId,
        },
        create: {
          id: voto.id,
          deputadoId: voto.deputadoId,
          votacaoId: voto.votacaoId,
          tipoVoto: voto.tipoVoto,
          dataVotacao: new Date(voto.dataVotacao),
          proposicaoId: voto.proposicaoId,
        },
      });
    }

    // Store presences
    for (const presenca of presencas) {
      await db.presencaDeputado.upsert({
        where: { id: presenca.id },
        update: {
          deputadoId: presenca.deputadoId,
          dataSessao: new Date(presenca.dataSessao),
          tipoSessao: presenca.tipoSessao,
          presente: presenca.presente,
          justificado: presenca.justificado,
        },
        create: {
          id: presenca.id,
          deputadoId: presenca.deputadoId,
          dataSessao: new Date(presenca.dataSessao),
          tipoSessao: presenca.tipoSessao,
          presente: presenca.presente,
          justificado: presenca.justificado,
        },
      });
    }

    return NextResponse.json({
      success: true,
      message: `Data synced successfully for deputy ${deputadoId}`,
      data: {
        deputado: deputado.nome,
        despesasCount: despesas.length,
        proposicoesCount: proposicoes.length,
        votacoesCount: votacoes.length,
        presencasCount: presencas.length,
      },
    });
  } catch (error) {
    console.error(`Error in POST /api/camara/deputados/${params.id}/sync:`, error);
    return NextResponse.json(
      { error: 'Failed to sync deputy data' },
      { status: 500 }
    );
  }
}