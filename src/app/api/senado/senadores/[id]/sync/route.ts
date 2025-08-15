import { NextRequest, NextResponse } from 'next/server';
import { senadoService } from '@/lib/services/senado';
import { db } from '@/lib/db';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const senadorId = parseInt(params.id);
    
    if (isNaN(senadorId)) {
      return NextResponse.json(
        { error: 'Invalid senator ID' },
        { status: 400 }
      );
    }

    // Get data from Senado API
    const senadoData = await senadoService.syncSenadorData(senadorId);

    // Store data in database
    const { senador, despesas, proposicoes, votacoes, presencas } = senadoData;

    // Upsert senator
    await db.senador.upsert({
      where: { id: senador.id },
      update: {
        nome: senador.nome,
        siglaPartido: senador.siglaPartido,
        siglaUf: senador.siglaUf,
        codigoParlamentar: senador.codigoParlamentar,
        urlFoto: senador.urlFoto,
        dataNascimento: senador.dataNascimento ? new Date(senador.dataNascimento) : null,
        email: senador.email,
        telefone: senador.telefone,
        website: senador.website,
        redeSocial: senador.redeSocial,
        gabinete: senador.gabinete,
      },
      create: {
        id: senador.id,
        nome: senador.nome,
        siglaPartido: senador.siglaPartido,
        siglaUf: senador.siglaUf,
        codigoParlamentar: senador.codigoParlamentar,
        urlFoto: senador.urlFoto,
        dataNascimento: senador.dataNascimento ? new Date(senador.dataNascimento) : null,
        email: senador.email,
        telefone: senador.telefone,
        website: senador.website,
        redeSocial: senador.redeSocial,
        gabinete: senador.gabinete,
      },
    });

    // Upsert party
    await db.partido.upsert({
      where: { sigla: senador.siglaPartido },
      update: {
        nome: senador.siglaPartido, // We'll need to fetch party details separately
      },
      create: {
        sigla: senador.siglaPartido,
        nome: senador.siglaPartido, // Temporary, should fetch actual party name
      },
    });

    // Store expenses
    for (const despesa of despesas) {
      await db.despesaSenador.upsert({
        where: { id: despesa.id },
        update: {
          senadorId: despesa.senadorId,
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
          senadorId: despesa.senadorId,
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
      await db.proposicaoSenador.upsert({
        where: { id: proposicao.id },
        update: {
          senadorId: proposicao.senadorId,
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
          senadorId: proposicao.senadorId,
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
      await db.votoSenador.upsert({
        where: { id: voto.id },
        update: {
          senadorId: voto.senadorId,
          votacaoId: voto.votacaoId,
          tipoVoto: voto.tipoVoto,
          dataVotacao: new Date(voto.dataVotacao),
          proposicaoId: voto.proposicaoId,
        },
        create: {
          id: voto.id,
          senadorId: voto.senadorId,
          votacaoId: voto.votacaoId,
          tipoVoto: voto.tipoVoto,
          dataVotacao: new Date(voto.dataVotacao),
          proposicaoId: voto.proposicaoId,
        },
      });
    }

    // Store presences
    for (const presenca of presencas) {
      await db.presencaSenador.upsert({
        where: { id: presenca.id },
        update: {
          senadorId: presenca.senadorId,
          dataSessao: new Date(presenca.dataSessao),
          tipoSessao: presenca.tipoSessao,
          presente: presenca.presente,
          justificado: presenca.justificado,
        },
        create: {
          id: presenca.id,
          senadorId: presenca.senadorId,
          dataSessao: new Date(presenca.dataSessao),
          tipoSessao: presenca.tipoSessao,
          presente: presenca.presente,
          justificado: presenca.justificado,
        },
      });
    }

    return NextResponse.json({
      success: true,
      message: `Data synced successfully for senator ${senadorId}`,
      data: {
        senador: senador.nome,
        despesasCount: despesas.length,
        proposicoesCount: proposicoes.length,
        votacoesCount: votacoes.length,
        presencasCount: presencas.length,
      },
    });
  } catch (error) {
    console.error(`Error in POST /api/senado/senadores/${params.id}/sync:`, error);
    return NextResponse.json(
      { error: 'Failed to sync senator data' },
      { status: 500 }
    );
  }
}