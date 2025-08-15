import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = searchParams.get('page') || '1';
    const limit = searchParams.get('limit') || '50';
    const orderBy = searchParams.get('orderBy') || 'eficaciaLegislativa';
    const order = searchParams.get('order') || 'desc';

    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const startIndex = (pageNum - 1) * limitNum;

    // Get KPIs with senator information
    const kpis = await db.kpiSenador.findMany({
      include: {
        senador: {
          select: {
            id: true,
            nome: true,
            siglaPartido: true,
            siglaUf: true,
            urlFoto: true,
          },
        },
      },
      orderBy: {
        [orderBy]: order === 'desc' ? 'desc' : 'asc',
      },
      skip: startIndex,
      take: limitNum,
    });

    // Get total count for pagination
    const totalCount = await db.kpiSenador.count();

    return NextResponse.json({
      data: kpis,
      pagination: {
        currentPage: pageNum,
        totalPages: Math.ceil(totalCount / limitNum),
        totalItems: totalCount,
        itemsPerPage: limitNum,
      },
    });
  } catch (error) {
    console.error('Error in GET /api/kpi/senadores:', error);
    return NextResponse.json(
      { error: 'Failed to fetch senator KPIs' },
      { status: 500 }
    );
  }
}