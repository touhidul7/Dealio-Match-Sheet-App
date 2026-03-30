function findRowIndexById_(rows, key, id) {
  for (var i = 0; i < rows.length; i += 1) {
    if (asText_(rows[i][key]) === id) return i;
  }
  return -1;
}

function enrichBuyerForApi_(row) {
  row.id = row.buyer_id;
  return row;
}

function calculateBuyerFreshness_(lastContactDate) {
  if (!lastContactDate) return 20;
  var date = new Date(lastContactDate);
  if (isNaN(date.getTime())) return 20;
  var days = Math.floor((Date.now() - date.getTime()) / 86400000);
  if (days <= 30) return 100;
  if (days <= 90) return 80;
  if (days <= 180) return 60;
  if (days <= 365) return 40;
  return 20;
}

function mergeBuyerForUpsert_(existing, incoming) {
  var merged = mergeObjects_(existing, incoming);
  merged.tags = mergeCsvValues_(existing.tags, incoming.tags);
  merged.notes = mergeCsvValues_(existing.notes, incoming.notes);
  merged.source_file_names = mergeCsvValues_(existing.source_file_names, incoming.source_file_names);
  merged.source_advisor_ids = mergeCsvValues_(existing.source_advisor_ids, incoming.source_advisor_ids);
  merged.source_advisor_names = mergeCsvValues_(existing.source_advisor_names, incoming.source_advisor_names);
  merged.email_dedupe_key = merged.normalized_email || '';
  merged.phone_dedupe_key = merged.normalized_phone || '';
  merged.name_company_dedupe_key = buildNameCompanyKey_(merged.full_name, merged.company);
  merged.freshness_score = calculateBuyerFreshness_(merged.last_contact_date);
  return merged;
}

function filterRows_(rows, params, searchFields) {
  var q = asText_(params.q).toLowerCase();
  var active = asText_(params.active);
  return rows.filter(function(row) {
    if (active === 'true' && !toBoolean_(row.is_active, true)) return false;
    if (active === 'false' && toBoolean_(row.is_active, true)) return false;
    if (!q) return true;
    return searchFields.some(function(field) {
      return asText_(row[field]).toLowerCase().indexOf(q) !== -1;
    });
  });
}

function paginateRows_(rows, params) {
  var filtered = rows.slice();
  var sortBy = asText_(params.sort_by) || 'updated_at';
  var asc = asText_(params.sort_dir).toLowerCase() === 'asc';
  filtered.sort(function(a, b) {
    var left = a[sortBy] == null ? '' : a[sortBy];
    var right = b[sortBy] == null ? '' : b[sortBy];
    if (left === right) return 0;
    return left > right ? (asc ? 1 : -1) : (asc ? -1 : 1);
  });
  var page = Math.max(1, toNumber_(params.page) || 1);
  var pageSize = Math.max(5, Math.min(100, toNumber_(params.page_size) || 20));
  var start = (page - 1) * pageSize;
  return {
    rows: filtered.slice(start, start + pageSize),
    total: filtered.length,
    page: page,
    page_size: pageSize
  };
}

function listBuyers_(params) {
  var rows = getSheetRows_('buyers').map(enrichBuyerForApi_);
  return paginateRows_(filterRows_(rows, params, ['full_name', 'email', 'phone', 'company', 'industry_interest_raw', 'buyer_type', 'strategic_or_financial']), params);
}

function createBuyers_(payload) {
  var rows = Array.isArray(payload) ? payload : [payload];
  var buyers = getSheetRows_('buyers');
  var now = new Date().toISOString();
  var createdRows = [];
  rows.forEach(function(row) {
    var mapped = mapBuyerRow_(row);
    if (!mapped.full_name && !mapped.email && !mapped.phone) return;
    mapped.buyer_id = mapped.buyer_id || generateId_('BUY');
    mapped.created_at = mapped.created_at || now;
    mapped.updated_at = now;
    buyers.push(mapped);
    createdRows.push(enrichBuyerForApi_(mapped));
  });
  writeSheetRows_('buyers', buyers);
  return { count: createdRows.length, rows: createdRows };
}

function updateBuyer_(payload) {
  var id = asText_(payload.id);
  if (!id) throw badRequest_('id is required.');
  var rows = getSheetRows_('buyers');
  var index = findRowIndexById_(rows, 'buyer_id', id);
  if (index === -1) throw badRequest_('Buyer not found.');
  rows[index] = mergeBuyerForUpsert_(rows[index], mapBuyerRow_(mergeObjects_(rows[index], payload.updates || {})));
  rows[index].updated_at = new Date().toISOString();
  writeSheetRows_('buyers', rows);
  return enrichBuyerForApi_(rows[index]);
}

function deleteBuyer_(payload) {
  var id = asText_(payload.id);
  var rows = getSheetRows_('buyers').filter(function(row) { return row.buyer_id !== id; });
  writeSheetRows_('buyers', rows);
  return { success: true };
}

function bulkBuyers_(payload) {
  var action = asText_(payload.action);
  var ids = Array.isArray(payload.ids) ? payload.ids : [];
  if (!ids.length) throw badRequest_('ids are required.');
  var rows = getSheetRows_('buyers');
  if (action === 'delete') {
    rows = rows.filter(function(row) { return ids.indexOf(row.buyer_id) === -1; });
  } else if (action === 'activate' || action === 'deactivate') {
    rows = rows.map(function(row) {
      if (ids.indexOf(row.buyer_id) === -1) return row;
      row.is_active = action === 'activate';
      row.updated_at = new Date().toISOString();
      return row;
    });
  } else {
    throw badRequest_('Unsupported action.');
  }
  writeSheetRows_('buyers', rows);
  return { success: true, action: action, count: ids.length };
}

function importBuyerRows_(payload) {
  var rows = Array.isArray(payload.rows) ? payload.rows : [];
  var batchId = 'FILE-' + Date.now();
  var rawRows = getSheetRows_('buyers_raw_imports');
  rows.forEach(function(row) {
    rawRows.push(buildRawImportRow_(row, batchId, payload.filename || 'upload.csv', '', ''));
  });
  writeSheetRows_('buyers_raw_imports', rawRows);
  var processed = processRawBuyerImports_();
  return mergeObjects_({ success: true, source_rows: rows.length, raw_inserted: rows.length }, processed);
}

function processRawBuyerImports_() {
  var rawRows = getSheetRows_('buyers_raw_imports');
  var buyers = getSheetRows_('buyers');
  var emailMap = {};
  var phoneMap = {};
  buyers.forEach(function(buyer, index) {
    if (buyer.normalized_email) emailMap[buyer.normalized_email] = index;
    if (buyer.normalized_phone) phoneMap[buyer.normalized_phone] = index;
  });

  var created = 0;
  var updated = 0;
  var failed = 0;
  var processed = 0;

  rawRows = rawRows.map(function(raw) {
    if (['processed', 'skipped'].indexOf(asText_(raw.processing_status)) !== -1) return raw;
    try {
      processed += 1;
      var mapped = mapBuyerRow_(rawImportToBuyerInput_(raw));
      if (!mapped.full_name && !mapped.email && !mapped.phone) {
        raw.processing_status = 'skipped';
        raw.processing_notes = 'Missing name/email/phone';
        return raw;
      }
      mapped.source_file_names = mergeCsvValues_(raw.source_file_name);
      mapped.source_advisor_ids = mergeCsvValues_(raw.source_advisor_id);
      mapped.source_advisor_names = mergeCsvValues_(raw.source_advisor_name);
      mapped.email_dedupe_key = mapped.normalized_email || '';
      mapped.phone_dedupe_key = mapped.normalized_phone || '';
      mapped.name_company_dedupe_key = buildNameCompanyKey_(mapped.full_name, mapped.company);
      mapped.freshness_score = calculateBuyerFreshness_(mapped.last_contact_date);

      var existingIndex = mapped.normalized_email && emailMap[mapped.normalized_email] != null
        ? emailMap[mapped.normalized_email]
        : mapped.normalized_phone && phoneMap[mapped.normalized_phone] != null
          ? phoneMap[mapped.normalized_phone]
          : -1;

      if (existingIndex > -1) {
        buyers[existingIndex] = mergeBuyerForUpsert_(buyers[existingIndex], mapped);
        buyers[existingIndex].updated_at = new Date().toISOString();
        updated += 1;
      } else {
        mapped.buyer_id = mapped.buyer_id || generateId_('BUY');
        mapped.created_at = mapped.created_at || new Date().toISOString();
        mapped.updated_at = mapped.created_at;
        buyers.push(mapped);
        if (mapped.normalized_email) emailMap[mapped.normalized_email] = buyers.length - 1;
        if (mapped.normalized_phone) phoneMap[mapped.normalized_phone] = buyers.length - 1;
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

  writeSheetRows_('buyers', buyers);
  writeSheetRows_('buyers_raw_imports', rawRows);
  appendLog_('buyers-process-raw', 'success', 'Processed ' + processed + ' buyer raw rows.');
  return { processed: processed, created: created, updated: updated, failed: failed };
}

function similarityScore_(a, b) {
  var score = 0;
  if (a.normalized_email && b.normalized_email && a.normalized_email === b.normalized_email) score += 100;
  if (a.normalized_phone && b.normalized_phone && a.normalized_phone === b.normalized_phone) score += 90;
  if (asText_(a.full_name).toLowerCase() === asText_(b.full_name).toLowerCase() && a.full_name) score += 70;
  if (asText_(a.company).toLowerCase() === asText_(b.company).toLowerCase() && a.company) score += 40;
  return Math.min(score, 100);
}

function similarityReason_(a, b) {
  var reasons = [];
  if (a.normalized_email && b.normalized_email && a.normalized_email === b.normalized_email) reasons.push('Same normalized email');
  if (a.normalized_phone && b.normalized_phone && a.normalized_phone === b.normalized_phone) reasons.push('Same normalized phone');
  if (asText_(a.full_name).toLowerCase() === asText_(b.full_name).toLowerCase() && a.full_name) reasons.push('Same full name');
  if (asText_(a.company).toLowerCase() === asText_(b.company).toLowerCase() && a.company) reasons.push('Same company');
  return reasons.join('; ') || 'Potential profile overlap';
}

function runBuyerDedupe_() {
  var buyers = getSheetRows_('buyers').filter(function(row) { return toBoolean_(row.is_active, true); });
  var rows = [];
  for (var i = 0; i < buyers.length; i += 1) {
    for (var j = i + 1; j < buyers.length; j += 1) {
      var score = similarityScore_(buyers[i], buyers[j]);
      if (score < 70) continue;
      rows.push({
        dedupe_case_id: generateId_('DED'),
        candidate_buyer_id_1: buyers[i].buyer_id,
        candidate_buyer_id_2: buyers[j].buyer_id,
        similarity_reason: similarityReason_(buyers[i], buyers[j]),
        similarity_score: score,
        suggested_action: score >= 90 ? 'merge' : 'review',
        reviewer_status: 'pending',
        reviewer_notes: '',
        reviewed_at: ''
      });
    }
  }
  writeSheetRows_('buyers_dedupe_review', rows);
  appendLog_('buyers-dedupe', 'success', 'Generated ' + rows.length + ' buyer dedupe cases.');
  return { success: true, cases: rows.length };
}

function listBuyerDedupe_(params) {
  var status = asText_(params.status);
  var buyers = getSheetRows_('buyers');
  var map = {};
  buyers.forEach(function(row) { map[row.buyer_id] = enrichBuyerForApi_(row); });
  var rows = getSheetRows_('buyers_dedupe_review')
    .filter(function(row) { return !status || asText_(row.reviewer_status) === status; })
    .sort(function(a, b) { return toNumber_(b.similarity_score) - toNumber_(a.similarity_score); })
    .map(function(row) {
      row.id = row.dedupe_case_id;
      row.buyer1 = map[row.candidate_buyer_id_1] || null;
      row.buyer2 = map[row.candidate_buyer_id_2] || null;
      return row;
    });
  return { rows: rows };
}

function updateBuyerDedupeCase_(payload) {
  var id = asText_(payload.id);
  var rows = getSheetRows_('buyers_dedupe_review');
  var index = findRowIndexById_(rows, 'dedupe_case_id', id);
  if (index === -1) throw badRequest_('Dedupe case not found.');
  rows[index].reviewer_status = payload.reviewer_status || 'pending';
  rows[index].reviewer_notes = payload.reviewer_notes || '';
  rows[index].reviewed_at = new Date().toISOString();
  writeSheetRows_('buyers_dedupe_review', rows);
  rows[index].id = rows[index].dedupe_case_id;
  return rows[index];
}
