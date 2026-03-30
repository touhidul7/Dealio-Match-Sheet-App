import { buildExportFile } from '@/lib/fileInterop';
import { callAppsScript } from '@/lib/appsScriptClient';
import { jsonErrorResponse } from '@/lib/routeHandlers';
import {
  ADVISOR_FILE_IMPORT_COLUMNS,
  BUYERS_DEDUPE_REVIEW_COLUMNS,
  BUYERS_MASTER_COLUMNS,
  BUYERS_RAW_IMPORTS_COLUMNS,
  LISTINGS_MASTER_COLUMNS,
  LISTINGS_RAW_COLUMNS,
  MATCH_RUN_COLUMNS,
  MATCH_RESULTS_COLUMNS,
  SYNC_LOG_COLUMNS,
  TOP_50_COLUMNS
} from '@/lib/sheetsSchema';

export const runtime = 'nodejs';
export const maxDuration = 60;

function getEntityConfig(entity) {
  if (entity === 'buyers') return { table: 'buyers', columns: BUYERS_MASTER_COLUMNS };
  if (entity === 'buyers_raw_imports') return { table: 'buyers_raw_imports', columns: BUYERS_RAW_IMPORTS_COLUMNS };
  if (entity === 'buyers_dedupe_review') return { table: 'buyers_dedupe_review', columns: BUYERS_DEDUPE_REVIEW_COLUMNS };
  if (entity === 'listings') return { table: 'listings', columns: LISTINGS_MASTER_COLUMNS };
  if (entity === 'listings_raw') return { table: 'listings_raw', columns: LISTINGS_RAW_COLUMNS };
  if (entity === 'matches') return { table: 'matches', columns: MATCH_RESULTS_COLUMNS };
  if (entity === 'top50') return { table: 'top_50_by_listing', columns: TOP_50_COLUMNS };
  if (entity === 'sync_logs') return { table: 'sync_logs', columns: SYNC_LOG_COLUMNS };
  if (entity === 'match_runs') return { table: 'match_runs', columns: MATCH_RUN_COLUMNS };
  if (entity === 'advisor_file_imports') return { table: 'advisor_file_imports', columns: ADVISOR_FILE_IMPORT_COLUMNS };
  return null;
}

export async function GET(request, { params }) {
  try {
    const { entity } = params;
    const config = getEntityConfig(entity);
    if (!config) return Response.json({ error: 'Unsupported export entity.' }, { status: 400 });

    const url = new URL(request.url);
    const format = (url.searchParams.get('format') || 'csv').toLowerCase();
    if (!['csv', 'xlsx'].includes(format)) {
      return Response.json({ error: 'format must be csv or xlsx.' }, { status: 400 });
    }

    const data = await callAppsScript('exports.rows', {
      method: 'GET',
      params: { entity: config.table }
    });

    const file = buildExportFile({
      format,
      columns: config.columns,
      rows: data.rows || []
    });

    return new Response(file.buffer, {
      status: 200,
      headers: {
        'Content-Type': file.mimeType,
        'Content-Disposition': `attachment; filename=\"dealio_${entity}.${file.extension}\"`
      }
    });
  } catch (error) {
    return jsonErrorResponse(error);
  }
}
