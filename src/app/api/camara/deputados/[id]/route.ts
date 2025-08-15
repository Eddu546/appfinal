import { NextRequest, NextResponse } from 'next/server';
import { camaraService } from '@/lib/services/camara';

export async function GET(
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

    const deputado = await camaraService.getDeputadoById(deputadoId);

    return NextResponse.json({ data: deputado });
  } catch (error) {
    console.error(`Error in GET /api/camara/deputados/${params.id}:`, error);
    return NextResponse.json(
      { error: 'Failed to fetch deputy' },
      { status: 500 }
    );
  }
}