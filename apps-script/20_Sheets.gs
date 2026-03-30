function getSystemSettings_() {
  var raw = PropertiesService.getScriptProperties().getProperties();
  var settings = {};
  Object.keys(DEALIO_SYSTEM_DEFAULTS).forEach(function(key) {
    settings[key] = raw[key] != null ? raw[key] : DEALIO_SYSTEM_DEFAULTS[key];
  });
  return settings;
}

function updateSystemSettings_(partial) {
  var current = getSystemSettings_();
  var updates = {};
  Object.keys(DEALIO_SYSTEM_DEFAULTS).forEach(function(key) {
    if (partial[key] != null) updates[key] = String(partial[key]);
  });
  PropertiesService.getScriptProperties().setProperties(updates, false);
  return mergeObjects_(current, updates);
}

function getMatchSettings_() {
  var rows = getSheetRows_('match_settings');
  var out = copyObject_(DEALIO_MATCH_DEFAULTS);
  rows.forEach(function(row) {
    if (out[row.setting_name] == null) return;
    var numeric = toNumber_(row.setting_value);
    out[row.setting_name] = numeric == null ? out[row.setting_name] : numeric;
  });
  return out;
}

function updateMatchSettings_(partial) {
  var settings = getMatchSettings_();
  Object.keys(DEALIO_MATCH_DEFAULTS).forEach(function(key) {
    var numeric = toNumber_(partial[key]);
    if (numeric != null) settings[key] = numeric;
  });
  var rows = Object.keys(settings).map(function(key) {
    return { setting_name: key, setting_value: settings[key] };
  });
  writeSheetRows_('match_settings', rows);
  return settings;
}

function resolveSheetSpec_(entity) {
  var settings = getSystemSettings_();
  if (entity === 'buyers') return { spreadsheetId: settings.gsheets_buyers_spreadsheet_id, tabName: settings.gsheets_buyers_master_tab, columns: BUYERS_MASTER_COLUMNS };
  if (entity === 'buyers_raw_imports') return { spreadsheetId: settings.gsheets_buyers_spreadsheet_id, tabName: settings.gsheets_buyers_raw_imports_tab, columns: BUYERS_RAW_COLUMNS };
  if (entity === 'buyers_dedupe_review') return { spreadsheetId: settings.gsheets_buyers_spreadsheet_id, tabName: settings.gsheets_buyers_dedupe_review_tab, columns: BUYER_DEDUPE_COLUMNS };
  if (entity === 'listings_raw') return { spreadsheetId: settings.gsheets_listings_spreadsheet_id, tabName: settings.gsheets_listings_raw_tab, columns: LISTINGS_RAW_COLUMNS };
  if (entity === 'listings') return { spreadsheetId: settings.gsheets_listings_spreadsheet_id, tabName: settings.gsheets_listings_master_tab, columns: LISTINGS_MASTER_COLUMNS };
  if (entity === 'matches') return { spreadsheetId: settings.gsheets_matching_spreadsheet_id, tabName: settings.gsheets_match_results_tab, columns: MATCH_RESULTS_COLUMNS };
  if (entity === 'top_50_by_listing') return { spreadsheetId: settings.gsheets_matching_spreadsheet_id, tabName: settings.gsheets_top50_tab, columns: TOP_50_COLUMNS };
  if (entity === 'match_settings') return { spreadsheetId: settings.gsheets_matching_spreadsheet_id, tabName: settings.gsheets_match_settings_tab, columns: MATCH_SETTINGS_COLUMNS };
  if (entity === 'sync_logs') return { spreadsheetId: settings.gsheets_matching_spreadsheet_id, tabName: settings.gsheets_sync_logs_tab, columns: SYNC_LOG_COLUMNS };
  if (entity === 'match_runs') return { spreadsheetId: settings.gsheets_matching_spreadsheet_id, tabName: settings.gsheets_match_runs_tab, columns: MATCH_RUN_COLUMNS };
  if (entity === 'advisor_file_imports') return { spreadsheetId: settings.gsheets_matching_spreadsheet_id, tabName: settings.gsheets_advisor_file_imports_tab, columns: ADVISOR_FILE_IMPORT_COLUMNS };
  throw badRequest_('Unsupported entity: ' + entity);
}

function getOrCreateSheet_(spreadsheetId, tabName, columns) {
  if (!spreadsheetId) throw badRequest_('Missing spreadsheet ID for tab ' + tabName + '.');
  var spreadsheet = SpreadsheetApp.openById(spreadsheetId);
  var sheet = spreadsheet.getSheetByName(tabName);
  if (!sheet) sheet = spreadsheet.insertSheet(tabName);
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, columns.length).setValues([columns]);
  } else {
    var existingHeaders = sheet.getRange(1, 1, 1, Math.max(sheet.getLastColumn(), columns.length)).getValues()[0];
    if (existingHeaders.join('|') !== columns.join('|')) {
      sheet.clearContents();
      sheet.getRange(1, 1, 1, columns.length).setValues([columns]);
    }
  }
  return sheet;
}

function getSheetRows_(entity) {
  var spec = resolveSheetSpec_(entity);
  var sheet = getOrCreateSheet_(spec.spreadsheetId, spec.tabName, spec.columns);
  var values = sheet.getDataRange().getValues();
  if (values.length <= 1) return [];
  var headers = values[0];
  return values.slice(1).filter(function(row) {
    return row.join('') !== '';
  }).map(function(row) {
    var obj = {};
    headers.forEach(function(header, index) {
      obj[header] = row[index];
    });
    return normalizeObject_(obj);
  });
}

function writeSheetRows_(entity, rows) {
  var spec = resolveSheetSpec_(entity);
  var sheet = getOrCreateSheet_(spec.spreadsheetId, spec.tabName, spec.columns);
  sheet.clearContents();
  sheet.getRange(1, 1, 1, spec.columns.length).setValues([spec.columns]);
  if (!rows.length) return;
  var values = rows.map(function(row) {
    return spec.columns.map(function(column) {
      return row[column] == null ? '' : row[column];
    });
  });
  sheet.getRange(2, 1, values.length, spec.columns.length).setValues(values);
}

function appendLog_(source, status, message) {
  var rows = getSheetRows_('sync_logs');
  rows.push({
    log_id: generateId_('LOG'),
    created_at: new Date().toISOString(),
    source: source,
    status: status,
    message: message
  });
  writeSheetRows_('sync_logs', rows);
}

function upsertStatusRow_(rows, payload) {
  var index = findRowIndexById_(rows, 'file_id', payload.file_id);
  if (index === -1) rows.push(payload);
  else rows[index] = mergeObjects_(rows[index], payload);
}

function exportRows_(params) {
  return { rows: getSheetRows_(asText_(params.entity)) };
}
