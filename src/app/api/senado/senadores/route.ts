import { NextRequest, NextResponse } from 'next/server';
import { senadoService } from '@/lib/services/senado';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = searchParams.get('page') || '1';
    const limit = searchParams.get('limit') || '50';

    const senadores = await senadoService.getSenadores();

    // Simple pagination
    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const startIndex = (pageNum - 1) * limitNum;
    const endIndex = startIndex + limitNum;

    const paginatedSenadores = senadores.slice(startIndex, endIndex);

    return NextResponse.json({
      data: paginatedSenadores,
      pagination: {
        currentPage: pageNum,
        totalPages: Math.ceil(senadores.length / limitNum),
        totalItems: senadores.length,
        itemsPerPage: limitNum,
      },
    });
  } catch (error) {
    console.error('Error in GET /api/senado/senadores:', error);
    return NextResponse.json(
      { error: 'Failed to fetch senators' },
      { status: 500 }
    );
  }
}