import { NextRequest, NextResponse } from 'next/server';
import { anomalyDetectionService } from '@/lib/services/anomaly-detection';

export async function POST(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type'); // 'deputados', 'senadores', or 'all'
    const id = searchParams.get('id'); // specific parliamentarian ID

    if (id) {
      // Detect anomalies for specific parliamentarian
      const parliamentarianId = parseInt(id);
      
      if (isNaN(parliamentarianId)) {
        return NextResponse.json(
          { error: 'Invalid parliamentarian ID' },
          { status: 400 }
        );
      }

      if (type === 'deputados') {
        const anomalies = await anomalyDetectionService.detectAllAnomaliesDeputado(parliamentarianId);
        return NextResponse.json({
          success: true,
          message: `Anomaly detection completed for deputy ${parliamentarianId}`,
          data: anomalies,
          summary: {
            total: anomalies.length,
            bySeverity: {
              high: anomalies.filter(a => a.severity === 'high').length,
              medium: anomalies.filter(a => a.severity === 'medium').length,
              low: anomalies.filter(a => a.severity === 'low').length,
            },
            byType: {
              expense: anomalies.filter(a => a.type === 'expense').length,
              vote: anomalies.filter(a => a.type === 'vote').length,
              presence: anomalies.filter(a => a.type === 'presence').length,
            },
          },
        });
      } else if (type === 'senadores') {
        const anomalies = await anomalyDetectionService.detectAllAnomaliesSenador(parliamentarianId);
        return NextResponse.json({
          success: true,
          message: `Anomaly detection completed for senator ${parliamentarianId}`,
          data: anomalies,
          summary: {
            total: anomalies.length,
            bySeverity: {
              high: anomalies.filter(a => a.severity === 'high').length,
              medium: anomalies.filter(a => a.severity === 'medium').length,
              low: anomalies.filter(a => a.severity === 'low').length,
            },
            byType: {
              expense: anomalies.filter(a => a.type === 'expense').length,
              vote: anomalies.filter(a => a.type === 'vote').length,
              presence: anomalies.filter(a => a.type === 'presence').length,
            },
          },
        });
      } else {
        return NextResponse.json(
          { error: 'Invalid type. Must be "deputados" or "senadores"' },
          { status: 400 }
        );
      }
    } else {
      // Detect anomalies for all parliamentarians of specified type
      if (type === 'deputados' || type === 'all') {
        const anomalies = await anomalyDetectionService.detectAllAnomalies();
        return NextResponse.json({
          success: true,
          message: 'Anomaly detection completed for all parliamentarians',
          data: {
            deputies: anomalies.deputies,
            senators: anomalies.senadores,
          },
          summary: {
            total: anomalies.deputies.length + anomalies.senadores.length,
            deputies: {
              total: anomalies.deputies.length,
              bySeverity: {
                high: anomalies.deputies.filter(a => a.severity === 'high').length,
                medium: anomalies.deputies.filter(a => a.severity === 'medium').length,
                low: anomalies.deputies.filter(a => a.severity === 'low').length,
              },
              byType: {
                expense: anomalies.deputies.filter(a => a.type === 'expense').length,
                vote: anomalies.deputies.filter(a => a.type === 'vote').length,
                presence: anomalies.deputies.filter(a => a.type === 'presence').length,
              },
            },
            senators: {
              total: anomalies.senadores.length,
              bySeverity: {
                high: anomalies.senadores.filter(a => a.severity === 'high').length,
                medium: anomalies.senadores.filter(a => a.severity === 'medium').length,
                low: anomalies.senadores.filter(a => a.severity === 'low').length,
              },
              byType: {
                expense: anomalies.senadores.filter(a => a.type === 'expense').length,
                vote: anomalies.senadores.filter(a => a.type === 'vote').length,
                presence: anomalies.senadores.filter(a => a.type === 'presence').length,
              },
            },
          },
        });
      } else {
        return NextResponse.json(
          { error: 'Invalid type. Must be "deputados", "senadores", or "all"' },
          { status: 400 }
        );
      }
    }
  } catch (error) {
    console.error('Error in POST /api/anomalies:', error);
    return NextResponse.json(
      { error: 'Failed to detect anomalies' },
      { status: 500 }
    );
  }
}