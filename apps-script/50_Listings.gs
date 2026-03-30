function enrichListingForApi_(row) {
  row.id = row.listing_id;
  return row;
}

function listListings_(params) {
  var rows = getSheetRows_('listings').map(enrichListingForApi_);
  return paginateRows_(
    filterRows_(rows, params, ['listing_title', 'company_name', 'industry', 'city', 'state_province', 'country']),
    params
  );
}

function createListings_(payload) {
  var rows = Array.isArray(payload) ? payload : [payload];
  var raw = getSheetRows_('listings_raw');
  var batch = 'LISTINGS-' + Date.now();

  rows.forEach(function(row) {
    raw.push(buildRawListingRow_(row, batch, row.source_name || 'frontend'));
  });

  writeSheetRows_('listings_raw', raw);

  var processed = processRawListings_();
  return {
    count: processed.created + processed.updated,
    rows: rows,
    raw_inserted: rows.length,
    processed: processed
  };
}

function updateListing_(payload) {
  var id = asText_(payload.id);
  if (!id) throw badRequest_('id is required.');

  var rows = getSheetRows_('listings');
  var index = findRowIndexById_(rows, 'listing_id', id);
  if (index === -1) throw badRequest_('Listing not found.');

  rows[index] = mergeObjects_(rows[index], mapListingRow_(mergeObjects_(rows[index], payload.updates || {})));
  rows[index].updated_at = new Date().toISOString();

  writeSheetRows_('listings', rows);
  return enrichListingForApi_(rows[index]);
}

function deleteListing_(payload) {
  var id = asText_(payload.id);
  var rows = getSheetRows_('listings').filter(function(row) {
    return row.listing_id !== id;
  });

  writeSheetRows_('listings', rows);
  return { success: true };
}

function bulkListings_(payload) {
  var action = asText_(payload.action);
  var ids = Array.isArray(payload.ids) ? payload.ids : [];
  if (!ids.length) throw badRequest_('ids are required.');

  var rows = getSheetRows_('listings');

  if (action === 'delete') {
    rows = rows.filter(function(row) {
      return ids.indexOf(row.listing_id) === -1;
    });
  } else if (action === 'activate' || action === 'deactivate') {
    rows = rows.map(function(row) {
      if (ids.indexOf(row.listing_id) === -1) return row;
      row.is_active = action === 'activate';
      row.updated_at = new Date().toISOString();
      return row;
    });
  } else {
    throw badRequest_('Unsupported action.');
  }

  writeSheetRows_('listings', rows);
  return {
    success: true,
    action: action,
    count: ids.length
  };
}

function importListingRows_(payload) {
  var rows = Array.isArray(payload.rows) ? payload.rows : [];
  var batchId = 'LIST-' + Date.now();
  var rawRows = getSheetRows_('listings_raw');

  rows.forEach(function(row) {
    rawRows.push(buildRawListingRow_(row, batchId, payload.filename || 'upload'));
  });

  writeSheetRows_('listings_raw', rawRows);

  var processed = processRawListings_();
  return mergeObjects_(
    {
      success: true,
      source_rows: rows.length,
      raw_inserted: rows.length
    },
    processed
  );
}

function processRawListings_() {
  var rawRows = getSheetRows_('listings_raw');
  var listings = getSheetRows_('listings');
  var dedupeMap = {};

  listings.forEach(function(listing, index) {
    dedupeMap[buildListingDedupeKey_(listing)] = index;
  });

  var created = 0;
  var updated = 0;
  var failed = 0;
  var processed = 0;

  rawRows = rawRows.map(function(raw) {
    if (['processed', 'skipped'].indexOf(asText_(raw.processing_status)) !== -1) return raw;

    try {
      processed += 1;

      var locationParts = asText_(raw.raw_location)
        .split(',')
        .map(function(part) { return trim_(part); })
        .filter(Boolean);

      var mapped = mapListingRow_({
        listing_title: raw.raw_listing_title || '',
        company_name: raw.raw_company_name || '',
        industry: raw.raw_industry || '',
        industry_normalized: raw.raw_industry || '',
        keywords_normalized: raw.raw_keywords || '',
        source_site: raw.source_name || 'manual',
        asking_price: raw.raw_asking_price || '',
        revenue: raw.raw_revenue || '',
        ebitda: raw.raw_ebitda || '',
        summary: raw.raw_summary || '',
        city: locationParts[0] || '',
        state_province: locationParts[1] || '',
        country: locationParts[2] || '',
        geo_normalized: raw.raw_location || '',
        is_active: true,
        listing_status: 'active'
      });

      if (!asText_(mapped.listing_title)) {
        raw.processing_status = 'skipped';
        raw.processing_notes = 'Missing listing title';
        return raw;
      }

      mapped.listing_dedupe_key = buildListingDedupeKey_(mapped);

      var existingIndex = dedupeMap[mapped.listing_dedupe_key];

      if (existingIndex != null) {
        mapped.listing_id = listings[existingIndex].listing_id || generateId_('LST');
        mapped.created_at = listings[existingIndex].created_at || new Date().toISOString();
        mapped.updated_at = new Date().toISOString();

        listings[existingIndex] = mergeObjects_(listings[existingIndex], mapped);
        updated += 1;
      } else {
        mapped.listing_id = generateId_('LST');
        mapped.created_at = new Date().toISOString();
        mapped.updated_at = mapped.created_at;
        listings.push(mapped);
        dedupeMap[mapped.listing_dedupe_key] = listings.length - 1;
        created += 1;
      }

      raw.processing_status = 'processed';
      raw.processing_notes = '';
      return raw;
    } catch (error) {
      failed += 1;
      raw.processing_status = 'failed';
      raw.processing_notes = error.message || String(error);
      return raw;
    }
  });

  writeSheetRows_('listings', listings);
  writeSheetRows_('listings_raw', rawRows);
  appendLog_('listings-process-raw', 'success', 'Processed ' + processed + ' raw listing rows.');

  return {
    processed: processed,
    created: created,
    updated: updated,
    failed: failed
  };
}
