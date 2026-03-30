import { parseTabularFile } from '@/lib/fileInterop';
import { mapListingRowToDb } from '@/lib/dataMappers';
import { callAppsScript } from '@/lib/appsScriptClient';
import { jsonErrorResponse } from '@/lib/routeHandlers';

export const runtime = 'nodejs';
export const maxDuration = 60;

function asText(value) {
  return value == null ? '' : String(value).trim();
}

function toNullIfEmpty(value) {
  const text = asText(value);
  return text === '' ? null : text;
}

function toNumberOrNull(value) {
  const text = asText(value);
  if (!text) return null;
  const num = Number(text);
  return Number.isFinite(num) ? num : null;
}

function mapMatchRowToDb(row) {
  return {
    match_run_id: toNullIfEmpty(row.match_run_id),
    match_date: toNullIfEmpty(row.match_date),
    listing_id: toNullIfEmpty(row.listing_id),
    buyer_id: toNullIfEmpty(row.buyer_id),
    listing_title: toNullIfEmpty(row.listing_title),
    buyer_name: toNullIfEmpty(row.buyer_name),
    buyer_company: toNullIfEmpty(row.buyer_company),
    buyer_email: toNullIfEmpty(row.buyer_email),
    buyer_phone: toNullIfEmpty(row.buyer_phone),
    overall_score: toNumberOrNull(row.overall_score),
    industry_score: toNumberOrNull(row.industry_score),
    geo_score: toNumberOrNull(row.geo_score),
    size_score: toNumberOrNull(row.size_score),
    revenue_score: toNumberOrNull(row.revenue_score),
    ebitda_score: toNumberOrNull(row.ebitda_score),
    keyword_score: toNumberOrNull(row.keyword_score),
    freshness_score: toNumberOrNull(row.freshness_score),
    rank_for_listing: toNumberOrNull(row.rank_for_listing),
    rank_for_buyer: toNumberOrNull(row.rank_for_buyer),
    match_bucket: toNullIfEmpty(row.match_bucket),
    explanation: toNullIfEmpty(row.explanation)
  };
}

export async function POST(request, { params }) {
  try {
    const { entity } = params;
    const form = await request.formData();
    const file = form.get('file');
    if (!file || typeof file.arrayBuffer !== 'function') {
      return Response.json({ error: 'file is required.' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const parsedRows = parseTabularFile({ filename: file.name || '', buffer });

    if (entity === 'buyers') {
      const data = await callAppsScript('buyers.import_rows', {
        payload: { filename: file.name || '', rows: parsedRows }
      });
      return Response.json(data);
    }

    if (entity === 'listings') {
      const rows = parsedRows.map(mapListingRowToDb).filter((row) => row.listing_title);
      const data = await callAppsScript('listings.import_rows', {
        payload: { filename: file.name || '', rows }
      });
      return Response.json(data);
    }

    if (entity === 'matches') {
      const rows = parsedRows.map(mapMatchRowToDb);
      const data = await callAppsScript('matches.import_rows', {
        payload: { filename: file.name || '', rows }
      });
      return Response.json(data);
    }

    return Response.json({ error: 'Unsupported import entity.' }, { status: 400 });
  } catch (error) {
    return jsonErrorResponse(error);
  }
}
