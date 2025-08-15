import { NextRequest, NextResponse } from 'next/server';
import { senadoService } from '@/lib/services/senado';

export async function GET(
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

    const senador = await senadoService.getSenadorById(senadorId);

    return NextResponse.json({ data: senador });
  } catch (error) {
    console.error(`Error in GET /api/senado/senadores/${params.id}:`, error);
    return NextResponse.json(
      { error: 'Failed to fetch senator' },
      { status: 500 }
    );
  }
}