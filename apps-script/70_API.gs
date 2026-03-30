function doPost(e) {
  try {
    var request = parseRequest_(e);
    authorizeRequest_(request);
    var data = dispatchAction_(request.action, request.method || 'POST', request.params || {}, request.payload);
    return jsonResponse_({ ok: true, data: data });
  } catch (error) {
    return jsonResponse_({
      ok: false,
      error: error && error.message ? error.message : String(error),
      status: error && error.status ? error.status : 500
    });
  }
}

function parseRequest_(e) {
  var contents = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
  return JSON.parse(contents);
}

function authorizeRequest_(request) {
  var expected = PropertiesService.getScriptProperties().getProperty('DEALIO_SHARED_SECRET') || '';
  if (expected && String(request.secret || '') !== expected) {
    var err = new Error('Invalid Apps Script shared secret.');
    err.status = 401;
    throw err;
  }
}

function dispatchAction_(action, method, params, payload) {
  switch (action) {
    case 'dashboard.stats': return getDashboardStats_();
    case 'settings.system.get': return getSystemSettings_();
    case 'settings.system.update': return updateSystemSettings_(payload || {});
    case 'settings.match.get': return getMatchSettings_();
    case 'settings.match.update': return updateMatchSettings_(payload || {});
    case 'buyers.list': return listBuyers_(params || {});
    case 'buyers.create': return createBuyers_(payload);
    case 'buyers.update': return updateBuyer_(payload || {});
    case 'buyers.delete': return deleteBuyer_(payload || {});
    case 'buyers.bulk': return bulkBuyers_(payload || {});
    case 'buyers.import_rows': return importBuyerRows_(payload || {});
    case 'buyers.process_raw_imports': return processRawBuyerImports_();
    case 'listings.list': return listListings_(params || {});
    case 'listings.create': return createListings_(payload);
    case 'listings.update': return updateListing_(payload || {});
    case 'listings.delete': return deleteListing_(payload || {});
    case 'listings.bulk': return bulkListings_(payload || {});
    case 'listings.import_rows': return importListingRows_(payload || {});
    case 'listings.process_raw': return processRawListings_();
    case 'dedupe.buyers.run': return runBuyerDedupe_();
    case 'dedupe.buyers.list': return listBuyerDedupe_(params || {});
    case 'dedupe.buyers.update': return updateBuyerDedupeCase_(payload || {});
    case 'dedupe.buyers.merge': return mergeBuyerDedupeCase_(payload || {});
    case 'match.run': return runMatchEngine_();
    case 'matches.list': return listMatches_(params || {});
    case 'matches.top50': return listTop50_(params || {});
    case 'matches.import_rows': return importMatchRows_(payload || {});
    case 'sync.advisors': return syncAdvisorFolders_();
    case 'exports.rows': return exportRows_(params || {});
    default: throw badRequest_('Unsupported action: ' + action);
  }
}

function jsonResponse_(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}

function getDashboardStats_() {
  var logs = getSheetRows_('sync_logs').slice(-5).reverse();
  return {
    buyers: getSheetRows_('buyers').length,
    listings: getSheetRows_('listings').length,
    matches: getSheetRows_('matches').length,
    logs: logs
  };
}

function syncAdvisorFolders_() {
  var settings = getSystemSettings_();
  var mappings = parseAdvisorMappings_(settings.gsheets_advisor_folders_json);
  if (!mappings.length) throw badRequest_('No advisor folder mappings configured.');

  var statusRows = getSheetRows_('advisor_file_imports');
  var filesSeen = 0;
  var filesImported = 0;
  var filesSkipped = 0;
  var rawInserted = 0;
  var processedRows = 0;
  var buyersCreated = 0;
  var buyersUpdated = 0;
  var buyersFailed = 0;

  mappings.forEach(function(mapping) {
    var folder = DriveApp.getFolderById(mapping.folder_id);
    var files = folder.getFiles();
    while (files.hasNext()) {
      var file = files.next();
      if (!/\.csv$/i.test(file.getName())) continue;
      filesSeen += 1;
      var existing = statusRows.filter(function(row) { return row.file_id === file.getId() && row.status === 'processed'; })[0];
      if (existing) {
        filesSkipped += 1;
        continue;
      }

      var csv = file.getBlob().getDataAsString();
      var parsed = parseCsvToObjects_(csv);
      var batchId = 'DRIVE-' + file.getId() + '-' + Date.now();
      var rawRows = getSheetRows_('buyers_raw_imports');
      parsed.forEach(function(row) {
        rawRows.push(buildRawImportRow_(row, batchId, file.getName(), mapping.advisor_id, mapping.advisor_name));
      });
      writeSheetRows_('buyers_raw_imports', rawRows);
      var processed = processRawBuyerImports_();

      rawInserted += parsed.length;
      processedRows += processed.processed;
      buyersCreated += processed.created;
      buyersUpdated += processed.updated;
      buyersFailed += processed.failed;
      filesImported += 1;

      upsertStatusRow_(statusRows, {
        file_id: file.getId(),
        file_name: file.getName(),
        folder_id: mapping.folder_id,
        advisor_id: mapping.advisor_id,
        advisor_name: mapping.advisor_name,
        import_batch_id: batchId,
        status: 'processed',
        source_rows: parsed.length,
        raw_inserted: parsed.length,
        processed_rows: processed.processed,
        created_count: processed.created,
        updated_count: processed.updated,
        failed_count: processed.failed,
        imported_at: new Date().toISOString(),
        message: 'Imported and processed successfully.'
      });
    }
  });

  writeSheetRows_('advisor_file_imports', statusRows);
  appendLog_('google-drive-advisor-sync', 'success', 'Seen ' + filesSeen + ' files, imported ' + filesImported + ', skipped ' + filesSkipped + '.');
  return {
    success: true,
    files_seen: filesSeen,
    files_imported: filesImported,
    files_skipped: filesSkipped,
    raw_inserted: rawInserted,
    processed_rows: processedRows,
    buyers_created: buyersCreated,
    buyers_updated: buyersUpdated,
    buyers_failed: buyersFailed
  };
}

function mergeBuyerDedupeCase_(payload) {
  var dedupeCaseId = asText_(payload.dedupe_case_id);
  var survivorId = asText_(payload.survivor_buyer_id);
  var cases = getSheetRows_('buyers_dedupe_review');
  var caseIndex = findRowIndexById_(cases, 'dedupe_case_id', dedupeCaseId);
  if (caseIndex === -1) throw badRequest_('Dedupe case not found.');
  var dedupeCase = cases[caseIndex];

  var buyers = getSheetRows_('buyers');
  var idx1 = findRowIndexById_(buyers, 'buyer_id', dedupeCase.candidate_buyer_id_1);
  var idx2 = findRowIndexById_(buyers, 'buyer_id', dedupeCase.candidate_buyer_id_2);
  if (idx1 === -1 || idx2 === -1) throw badRequest_('Both buyer records must exist to merge.');
  var first = buyers[idx1];
  var second = buyers[idx2];
  var survivor = survivorId && survivorId === second.buyer_id ? second : first;
  var remove = survivor.buyer_id === first.buyer_id ? second : first;
  var survivorIndex = survivor.buyer_id === first.buyer_id ? idx1 : idx2;
  var removeIndex = survivor.buyer_id === first.buyer_id ? idx2 : idx1;

  buyers[survivorIndex] = mergeBuyerForUpsert_(survivor, remove);
  buyers[survivorIndex].buyer_id = survivor.buyer_id;
  buyers[survivorIndex].updated_at = new Date().toISOString();
  buyers.splice(removeIndex, 1);
  writeSheetRows_('buyers', buyers);

  rewireMatchesBuyer_(remove.buyer_id, survivor.buyer_id);

  cases[caseIndex].reviewer_status = 'merged';
  cases[caseIndex].reviewer_notes = mergeCsvValues_(cases[caseIndex].reviewer_notes, 'Merged ' + remove.buyer_id + ' into ' + survivor.buyer_id);
  cases[caseIndex].reviewed_at = new Date().toISOString();
  writeSheetRows_('buyers_dedupe_review', cases);
  appendLog_('buyers-merge', 'success', 'Merged buyer ' + remove.buyer_id + ' into ' + survivor.buyer_id + '.');
  return { success: true, dedupe_case_id: dedupeCaseId, survivor_buyer_id: survivor.buyer_id, removed_buyer_id: remove.buyer_id };
}
