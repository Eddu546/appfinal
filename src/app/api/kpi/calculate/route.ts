import { NextRequest, NextResponse } from 'next/server';
import { kpiService } from '@/lib/services/kpi';

export async function POST(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type'); // 'deputados' or 'senadores' or 'all'
    const id = searchParams.get('id'); // specific parliamentarian ID

    if (id) {
      // Calculate KPIs for specific parliamentarian
      const parliamentarianId = parseInt(id);
      
      if (isNaN(parliamentarianId)) {
        return NextResponse.json(
          { error: 'Invalid parliamentarian ID' },
          { status: 400 }
        );
      }

      if (type === 'deputados') {
        await kpiService.storeKpiDeputado(parliamentarianId);
        return NextResponse.json({
          success: true,
          message: `KPIs calculated and stored for deputy ${parliamentarianId}`,
        });
      } else if (type === 'senadores') {
        await kpiService.storeKpiSenador(parliamentarianId);
        return NextResponse.json({
          success: true,
          message: `KPIs calculated and stored for senator ${parliamentarianId}`,
        });
      } else {
        return NextResponse.json(
          { error: 'Invalid type. Must be "deputados" or "senadores"' },
          { status: 400 }
        );
      }
    } else {
      // Calculate KPIs for all parliamentarians of specified type
      if (type === 'deputados') {
        await kpiService.calculateAndStoreAllKpisDeputados();
        return NextResponse.json({
          success: true,
          message: 'KPIs calculated and stored for all deputies',
        });
      } else if (type === 'senadores') {
        await kpiService.calculateAndStoreAllKpisSenadores();
        return NextResponse.json({
          success: true,
          message: 'KPIs calculated and stored for all senators',
        });
      } else if (type === 'all') {
        await Promise.all([
          kpiService.calculateAndStoreAllKpisDeputados(),
          kpiService.calculateAndStoreAllKpisSenadores(),
        ]);
        return NextResponse.json({
          success: true,
          message: 'KPIs calculated and stored for all parliamentarians',
        });
      } else {
        return NextResponse.json(
          { error: 'Invalid type. Must be "deputados", "senadores", or "all"' },
          { status: 400 }
        );
      }
    }
  } catch (error) {
    console.error('Error in POST /api/kpi:', error);
    return NextResponse.json(
      { error: 'Failed to calculate KPIs' },
      { status: 500 }
    );
  }
}