function mapBuyerRow_(row) {
  var firstName = asText_(pickValue_(row, ['first_name', 'raw_first_name', 'First Name']));
  var lastName = asText_(pickValue_(row, ['last_name', 'raw_last_name', 'Last Name']));
  var fullName = asText_(pickValue_(row, ['full_name', 'raw_full_name', 'Full Name'])) || trim_([firstName, lastName].join(' '));
  var email = asText_(pickValue_(row, ['email', 'raw_email', 'Email']));
  var phone = asText_(pickValue_(row, ['phone', 'raw_phone', 'Phone']));
  var dealRange = parseDealSizeRange_(pickValue_(row, ['raw_deal_size', 'deal_size']));

  return normalizeObject_({
    buyer_id: row.buyer_id || row.id || '',
    first_name: firstName,
    last_name: lastName,
    full_name: fullName,
    email: email,
    normalized_email: normalizeEmail_(email),
    phone: phone,
    normalized_phone: normalizePhone_(phone),
    company: asText_(pickValue_(row, ['company', 'raw_company', 'Company'])),
    city: asText_(pickValue_(row, ['city', 'raw_city', 'City'])),
    state_province: asText_(pickValue_(row, ['state_province', 'raw_state', 'State'])),
    country: asText_(pickValue_(row, ['country', 'raw_country', 'Country'])),
    geo_normalized: asText_(row.geo_normalized),
    buyer_type: asText_(pickValue_(row, ['buyer_type', 'Buyer Type'])),
    strategic_or_financial: asText_(pickValue_(row, ['strategic_or_financial', 'Strategic Or Financial'])),
    industry_interest_raw: asText_(pickValue_(row, ['industry_interest_raw', 'raw_industry_interest'])),
    normalized_industries: asText_(row.normalized_industries),
    acquisition_criteria_raw: asText_(pickValue_(row, ['acquisition_criteria_raw', 'raw_acquisition_criteria'])),
    normalized_keywords: asText_(row.normalized_keywords),
    geographic_focus_raw: asText_(pickValue_(row, ['geographic_focus_raw', 'raw_geographic_focus'])),
    normalized_geographies: asText_(row.normalized_geographies),
    deal_size_min: toNumber_(row.deal_size_min) != null ? toNumber_(row.deal_size_min) : dealRange.min,
    deal_size_max: toNumber_(row.deal_size_max) != null ? toNumber_(row.deal_size_max) : dealRange.max,
    revenue_min: toNumber_(row.revenue_min),
    revenue_max: toNumber_(row.revenue_max),
    ebitda_min: toNumber_(row.ebitda_min),
    ebitda_max: toNumber_(row.ebitda_max),
    capital_available: toNumber_(pickValue_(row, ['capital_available', 'raw_capital_available'])),
    last_contact_date: normalizeDate_(pickValue_(row, ['last_contact_date', 'raw_last_contact_date'])),
    tags: asText_(pickValue_(row, ['tags', 'raw_tags'])),
    notes: asText_(pickValue_(row, ['notes', 'raw_notes'])),
    is_active: toBoolean_(row.is_active, true)
  });
}

function mapListingRow_(row) {
  return normalizeObject_({
    listing_id: row.listing_id || row.id || '',
    listing_title: asText_(pickValue_(row, ['listing_title', 'Listing Title', 'company_name', 'Company Name'])) || 'Untitled Listing',
    company_name: asText_(pickValue_(row, ['company_name', 'Company Name'])),
    source_site: asText_(pickValue_(row, ['source_site', 'Source Site'])) || 'manual',
    source_url: asText_(pickValue_(row, ['source_url', 'Source URL'])),
    source_listing_key: asText_(pickValue_(row, ['source_listing_key', 'Source Listing Key'])),
    industry: asText_(pickValue_(row, ['industry', 'Industry'])),
    sub_industry: asText_(pickValue_(row, ['sub_industry', 'Sub Industry'])),
    industry_normalized: asText_(row.industry_normalized || row.industry),
    keywords_normalized: asText_(row.keywords_normalized),
    city: asText_(pickValue_(row, ['city', 'City'])),
    state_province: asText_(pickValue_(row, ['state_province', 'State'])),
    country: asText_(pickValue_(row, ['country', 'Country'])),
    geo_normalized: asText_(row.geo_normalized),
    asking_price: toNumber_(pickValue_(row, ['asking_price', 'Asking Price'])),
    revenue: toNumber_(pickValue_(row, ['revenue', 'Revenue'])),
    ebitda: toNumber_(pickValue_(row, ['ebitda', 'EBITDA'])),
    sde_cash_flow: toNumber_(pickValue_(row, ['sde_cash_flow', 'SDE Cash Flow'])),
    employees: toNumber_(pickValue_(row, ['employees', 'Employees'])),
    established_year: toNumber_(pickValue_(row, ['established_year', 'Established Year'])),
    inventory_included: asText_(row.inventory_included),
    real_estate_included: asText_(row.real_estate_included),
    reason_for_sale: asText_(row.reason_for_sale),
    summary: asText_(row.summary),
    listing_status: asText_(row.listing_status) || 'active',
    is_active: toBoolean_(row.is_active, true),
    listing_dedupe_key: asText_(row.listing_dedupe_key)
  });
}

function buildRawImportRow_(row, importBatchId, filename, advisorId, advisorName) {
  var timestamp = new Date().toISOString();
  return normalizeObject_({
    raw_import_id: generateId_('RAW'),
    import_batch_id: importBatchId,
    source_file_name: filename || '',
    source_advisor_id: advisorId || '',
    source_advisor_name: advisorName || '',
    imported_at: timestamp,
    raw_first_name: pickValue_(row, ['raw_first_name', 'first_name', 'First Name']),
    raw_last_name: pickValue_(row, ['raw_last_name', 'last_name', 'Last Name']),
    raw_full_name: pickValue_(row, ['raw_full_name', 'full_name', 'Full Name']),
    raw_email: pickValue_(row, ['raw_email', 'email', 'Email']),
    raw_phone: pickValue_(row, ['raw_phone', 'phone', 'Phone']),
    raw_company: pickValue_(row, ['raw_company', 'company', 'Company']),
    raw_city: pickValue_(row, ['raw_city', 'city', 'City']),
    raw_state: pickValue_(row, ['raw_state', 'state_province', 'state', 'State']),
    raw_country: pickValue_(row, ['raw_country', 'country', 'Country']),
    raw_tags: pickValue_(row, ['raw_tags', 'tags']),
    raw_notes: pickValue_(row, ['raw_notes', 'notes']),
    raw_acquisition_criteria: pickValue_(row, ['raw_acquisition_criteria', 'acquisition_criteria_raw']),
    raw_industry_interest: pickValue_(row, ['raw_industry_interest', 'industry_interest_raw']),
    raw_geographic_focus: pickValue_(row, ['raw_geographic_focus', 'geographic_focus_raw']),
    raw_deal_size: pickValue_(row, ['raw_deal_size', 'deal_size']),
    raw_capital_available: pickValue_(row, ['raw_capital_available', 'capital_available']),
    raw_last_contact_date: pickValue_(row, ['raw_last_contact_date', 'last_contact_date']),
    raw_custom_fields_json: row.raw_custom_fields_json || '',
    processing_status: 'pending',
    processing_notes: ''
  });
}

function buildRawListingRow_(row, batchId, sourceName) {
  return normalizeObject_({
    raw_listing_id: generateId_('RL'),
    import_batch_id: batchId,
    source_name: sourceName || 'manual',
    imported_at: new Date().toISOString(),
    raw_listing_title: row.listing_title || row.company_name || '',
    raw_company_name: row.company_name || '',
    raw_industry: row.industry || '',
    raw_location: row.geo_normalized || trim_([row.city, row.state_province, row.country].join(', ')),
    raw_asking_price: row.asking_price,
    raw_revenue: row.revenue,
    raw_ebitda: row.ebitda,
    raw_summary: row.summary || '',
    raw_keywords: row.keywords_normalized || '',
    processing_status: 'pending',
    processing_notes: ''
  });
}

function rawImportToBuyerInput_(raw) {
  return {
    first_name: raw.raw_first_name,
    last_name: raw.raw_last_name,
    full_name: raw.raw_full_name,
    email: raw.raw_email,
    phone: raw.raw_phone,
    company: raw.raw_company,
    city: raw.raw_city,
    state_province: raw.raw_state,
    country: raw.raw_country,
    tags: raw.raw_tags,
    notes: raw.raw_notes,
    acquisition_criteria_raw: raw.raw_acquisition_criteria,
    industry_interest_raw: raw.raw_industry_interest,
    geographic_focus_raw: raw.raw_geographic_focus,
    raw_deal_size: raw.raw_deal_size,
    raw_capital_available: raw.raw_capital_available,
    raw_last_contact_date: raw.raw_last_contact_date
  };
}

function buildNameCompanyKey_(fullName, company) {
  var left = asText_(fullName).toLowerCase();
  var right = asText_(company).toLowerCase();
  return left || right ? left + '|' + right : '';
}

function buildListingDedupeKey_(row) {
  var sourceKey = asText_(row.source_listing_key).toLowerCase();
  if (sourceKey) return sourceKey;
  return [asText_(row.listing_title).toLowerCase(), asText_(row.company_name).toLowerCase()].join('|');
}
