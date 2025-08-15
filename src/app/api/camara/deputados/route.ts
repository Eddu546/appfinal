import { NextRequest, NextResponse } from 'next/server';
import { camaraService } from '@/lib/services/camara';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = searchParams.get('page') || '1';
    const limit = searchParams.get('limit') || '50';

    const deputados = await camaraService.getDeputados();

    // Simple pagination
    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const startIndex = (pageNum - 1) * limitNum;
    const endIndex = startIndex + limitNum;

    const paginatedDeputados = deputados.slice(startIndex, endIndex);

    return NextResponse.json({
      data: paginatedDeputados,
      pagination: {
        currentPage: pageNum,
        totalPages: Math.ceil(deputados.length / limitNum),
        totalItems: deputados.length,
        itemsPerPage: limitNum,
      },
    });
  } catch (error) {
    console.error('Error in GET /api/camara/deputados:', error);
    return NextResponse.json(
      { error: 'Failed to fetch deputies' },
      { status: 500 }
    );
  }
}