import { NextRequest, NextResponse } from 'next/server';
import { senadoService } from '@/lib/services/senado';
import { db } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const batchSize = parseInt(searchParams.get('batchSize') || '5');
    const delay = parseInt(searchParams.get('delay') || '1000');

    const senadores = await senadoService.getSenadores();
    const results = [];

    // Process senators in batches to avoid overwhelming the API
    for (let i = 0; i < senadores.length; i += batchSize) {
      const batch = senadores.slice(i, i + batchSize);
      
      for (const senador of batch) {
        try {
          // Get data from Senado API
          const senadoData = await senadoService.syncSenadorData(senador.id);
          const { senador: senData, despesas, proposicoes, votacoes, presencas } = senadoData;

          // Upsert senator
          await db.senador.upsert({
            where: { id: senData.id },
            update: {
              nome: senData.nome,
              siglaPartido: senData.siglaPartido,
              siglaUf: senData.siglaUf,
              codigoParlamentar: senData.codigoParlamentar,
              urlFoto: senData.urlFoto,
              dataNascimento: senData.dataNascimento ? new Date(senData.dataNascimento) : null,
              email: senData.email,
              telefone: senData.telefone,
              website: senData.website,
              redeSocial: senData.redeSocial,
              gabinete: senData.gabinete,
            },
            create: {
              id: senData.id,
              nome: senData.nome,
              siglaPartido: senData.siglaPartido,
              siglaUf: senData.siglaUf,
              codigoParlamentar: senData.codigoParlamentar,
              urlFoto: senData.urlFoto,
              dataNascimento: senData.dataNascimento ? new Date(senData.dataNascimento) : null,
              email: senData.email,
              telefone: senData.telefone,
              website: senData.website,
              redeSocial: senData.redeSocial,
              gabinete: senData.gabinete,
            },
          });

          // Upsert party
          await db.partido.upsert({
            where: { sigla: senData.siglaPartido },
            update: {
              nome: senData.siglaPartido,
            },
            create: {
              sigla: senData.siglaPartido,
              nome: senData.siglaPartido,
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

          results.push({
            success: true,
            senadorId: senData.id,
            senadorNome: senData.nome,
            despesasCount: despesas.length,
            proposicoesCount: proposicoes.length,
            votacoesCount: votacoes.length,
            presencasCount: presencas.length,
          });
        } catch (error) {
          console.error(`Error syncing senator ${senador.id}:`, error);
          results.push({
            success: false,
            senadorId: senador.id,
            senadorNome: senador.nome,
            error: error.message,
          });
        }
      }

      // Add delay between batches to avoid rate limiting
      if (i + batchSize < senadores.length) {
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }

    const successCount = results.filter(r => r.success).length;
    const failureCount = results.filter(r => !r.success).length;

    return NextResponse.json({
      success: true,
      message: `Sync completed for ${senadores.length} senators`,
      summary: {
        total: senadores.length,
        success: successCount,
        failures: failureCount,
        successRate: (successCount / senadores.length) * 100,
      },
      results,
    });
  } catch (error) {
    console.error('Error in POST /api/senado/sync:', error);
    return NextResponse.json(
      { error: 'Failed to sync senators data' },
      { status: 500 }
    );
  }
}