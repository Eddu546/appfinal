import { NextRequest, NextResponse } from 'next/server';
import { camaraService } from '@/lib/services/camara';
import { db } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const batchSize = parseInt(searchParams.get('batchSize') || '5');
    const delay = parseInt(searchParams.get('delay') || '1000');

    const deputados = await camaraService.getDeputados();
    const results = [];

    // Process deputies in batches to avoid overwhelming the API
    for (let i = 0; i < deputados.length; i += batchSize) {
      const batch = deputados.slice(i, i + batchSize);
      
      for (const deputado of batch) {
        try {
          // Get data from Câmara API
          const camaraData = await camaraService.syncDeputadoData(deputado.id);
          const { deputado: depData, despesas, proposicoes, votacoes, presencas } = camaraData;

          // Upsert deputy
          await db.deputado.upsert({
            where: { id: depData.id },
            update: {
              nome: depData.nome,
              uri: depData.uri,
              siglaPartido: depData.siglaPartido,
              uriPartido: depData.uriPartido,
              siglaUf: depData.siglaUf,
              idLegislatura: depData.idLegislatura,
              urlFoto: depData.urlFoto,
              dataNascimento: depData.dataNascimento ? new Date(depData.dataNascimento) : null,
              email: depData.email,
              dataFalecimento: depData.dataFalecimento ? new Date(depData.dataFalecimento) : null,
              situacao: depData.situacao,
              condicao: depData.condicao,
              website: depData.website,
              redeSocial: depData.redeSocial,
              gabinete: depData.gabinete,
              telefone: depData.telefone,
            },
            create: {
              id: depData.id,
              nome: depData.nome,
              uri: depData.uri,
              siglaPartido: depData.siglaPartido,
              uriPartido: depData.uriPartido,
              siglaUf: depData.siglaUf,
              idLegislatura: depData.idLegislatura,
              urlFoto: depData.urlFoto,
              dataNascimento: depData.dataNascimento ? new Date(depData.dataNascimento) : null,
              email: depData.email,
              dataFalecimento: depData.dataFalecimento ? new Date(depData.dataFalecimento) : null,
              situacao: depData.situacao,
              condicao: depData.condicao,
              website: depData.website,
              redeSocial: depData.redeSocial,
              gabinete: depData.gabinete,
              telefone: depData.telefone,
            },
          });

          // Upsert party
          await db.partido.upsert({
            where: { sigla: depData.siglaPartido },
            update: {
              nome: depData.siglaPartido,
            },
            create: {
              sigla: depData.siglaPartido,
              nome: depData.siglaPartido,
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

          results.push({
            success: true,
            deputadoId: depData.id,
            deputadoNome: depData.nome,
            despesasCount: despesas.length,
            proposicoesCount: proposicoes.length,
            votacoesCount: votacoes.length,
            presencasCount: presencas.length,
          });
        } catch (error) {
          console.error(`Error syncing deputy ${deputado.id}:`, error);
          results.push({
            success: false,
            deputadoId: deputado.id,
            deputadoNome: deputado.nome,
            error: error.message,
          });
        }
      }

      // Add delay between batches to avoid rate limiting
      if (i + batchSize < deputados.length) {
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }

    const successCount = results.filter(r => r.success).length;
    const failureCount = results.filter(r => !r.success).length;

    return NextResponse.json({
      success: true,
      message: `Sync completed for ${deputados.length} deputies`,
      summary: {
        total: deputados.length,
        success: successCount,
        failures: failureCount,
        successRate: (successCount / deputados.length) * 100,
      },
      results,
    });
  } catch (error) {
    console.error('Error in POST /api/camara/sync:', error);
    return NextResponse.json(
      { error: 'Failed to sync deputies data' },
      { status: 500 }
    );
  }
}