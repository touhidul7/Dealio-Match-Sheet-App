function calculateRangeScore_(targetValue, minValue, maxValue, noPreferenceDefault) {
  var target = toNumber_(targetValue);
  var min = toNumber_(minValue);
  var max = toNumber_(maxValue);
  if (min == null && max == null) return noPreferenceDefault;
  if (target == null) return 0;
  if ((min == null || target >= min) && (max == null || target <= max)) return 100;
  var base = target < (min || target) ? min : max;
  if (base == null || base === 0) return 0;
  var deviation = Math.abs(target - base) / Math.abs(base);
  if (deviation <= 0.2) return 70;
  if (deviation <= 0.4) return 40;
  return 0;
}

function resolveIndustryParent_(industry) {
  var value = asText_(industry).toLowerCase();
  if (!value) return '';
  var map = {
    'home services': ['plumbing', 'hvac', 'electrical', 'roofing', 'painting'],
    healthcare: ['med spa', 'dental', 'physio', 'clinic', 'chiropractic'],
    legal: ['law firm', 'legal'],
    'financial services': ['cpa', 'accounting', 'bookkeeping', 'financial'],
    manufacturing: ['manufacturing', 'fabrication'],
    transportation: ['transport', 'trucking', 'fleet'],
    logistics: ['logistics', 'warehouse', 'distribution'],
    retail: ['retail', 'store', 'shop'],
    'e-commerce': ['ecommerce', 'shopify', 'amazon'],
    hospitality: ['hospitality', 'restaurant', 'hotel', 'motel'],
    construction: ['construction', 'contracting', 'builder']
  };
  for (var parent in map) {
    if (parent === value) return parent;
    if (map[parent].some(function(alias) { return value.indexOf(alias) !== -1; })) return parent;
  }
  return '';
}

function calculateIndustryScore_(listing, buyer) {
  var listingIndustry = asText_(listing.industry_normalized || listing.industry).toLowerCase();
  var buyerIndustries = splitTokens_(buyer.normalized_industries || buyer.industry_interest_raw);
  if (!listingIndustry || !buyerIndustries.length) return 0;
  if (buyerIndustries.some(function(industry) { return industry === listingIndustry || industry.indexOf(listingIndustry) !== -1; })) return 100;
  var parentListing = resolveIndustryParent_(listingIndustry);
  var parentBuyers = buyerIndustries.map(resolveIndustryParent_).filter(Boolean);
  if (parentListing && parentBuyers.indexOf(parentListing) !== -1) return 75;
  return 0;
}

function calculateGeoScore_(listing, buyer) {
  var geo = asText_(buyer.normalized_geographies || buyer.geographic_focus_raw || buyer.geo_normalized).toLowerCase();
  if (!geo) return 0;
  if (geo.indexOf('anywhere') !== -1 || geo.indexOf('national') !== -1 || geo.indexOf('open') !== -1) return 70;
  if (listing.city && geo.indexOf(asText_(listing.city).toLowerCase()) !== -1) return 100;
  if (listing.state_province && geo.indexOf(asText_(listing.state_province).toLowerCase()) !== -1) return 80;
  if (listing.country && geo.indexOf(asText_(listing.country).toLowerCase()) !== -1) return 60;
  return 0;
}

function calculateKeywordScore_(listing, buyer) {
  var listingKeywords = splitTokens_(listing.keywords_normalized || listing.summary);
  var buyerKeywords = splitTokens_(buyer.normalized_keywords || buyer.acquisition_criteria_raw);
  var overlap = listingKeywords.filter(function(token) { return buyerKeywords.indexOf(token) !== -1; });
  if (overlap.length >= 2) return 100;
  if (overlap.length === 1) return 50;
  return 0;
}

function calculateMatchFreshness_(buyer) {
  if (!buyer.last_contact_date) return 10;
  var lastContact = new Date(buyer.last_contact_date);
  if (isNaN(lastContact.getTime())) return 10;
  var days = Math.floor((Date.now() - lastContact.getTime()) / 86400000);
  if (days <= 90) return 100;
  if (days <= 180) return 70;
  if (days <= 365) return 40;
  return 10;
}

function buildMatchExplanation_(listing, industryScore, geoScore, sizeScore, keywordScore) {
  var parts = [];
  if (industryScore >= 75) parts.push('strong ' + (listing.industry || listing.industry_normalized || 'industry') + ' fit');
  else if (industryScore >= 50) parts.push('related ' + (listing.industry || 'industry') + ' category fit');
  if (geoScore >= 80) parts.push('tight geography match');
  else if (geoScore >= 60) parts.push('country or region geography fit');
  else if (geoScore >= 1) parts.push('national or flexible geography');
  if (sizeScore === 100) parts.push('deal size within preferred range');
  else if (sizeScore >= 40) parts.push('deal size near preferred range');
  if (keywordScore >= 100) parts.push('strong keyword overlap');
  else if (keywordScore >= 50) parts.push('moderate keyword alignment');
  return parts.length ? parts.join(', ') + '.' : 'General fit based on weighted criteria.';
}

function deriveMatchBucket_(overallScore) {
  if (overallScore >= 85) return 'A Match';
  if (overallScore >= 70) return 'B Match';
  if (overallScore >= 55) return 'C Match';
  return 'Ignore';
}

function applyRankForBuyer_(matches) {
  var grouped = {};
  matches.forEach(function(match) {
    if (!grouped[match.buyer_id]) grouped[match.buyer_id] = [];
    grouped[match.buyer_id].push(match);
  });
  Object.keys(grouped).forEach(function(buyerId) {
    grouped[buyerId].sort(function(a, b) { return b.overall_score - a.overall_score; });
    grouped[buyerId].forEach(function(match, index) {
      match.rank_for_buyer = index + 1;
    });
  });
}

function computeMatches_(buyers, listings, settings, matchRunId, matchDate) {
  var results = [];
  listings.forEach(function(listing) {
    var listingMatches = buyers.map(function(buyer) {
      var industryScore = calculateIndustryScore_(listing, buyer);
      var geoScore = calculateGeoScore_(listing, buyer);
      var sizeScore = calculateRangeScore_(listing.asking_price, buyer.deal_size_min, buyer.deal_size_max, 50);
      var revenueScore = calculateRangeScore_(listing.revenue, buyer.revenue_min, buyer.revenue_max, 50);
      var ebitdaScore = calculateRangeScore_(listing.ebitda, buyer.ebitda_min, buyer.ebitda_max, 50);
      var keywordScore = calculateKeywordScore_(listing, buyer);
      var freshnessScore = calculateMatchFreshness_(buyer);
      var overallScore =
        industryScore * settings.industry_weight +
        geoScore * settings.geo_weight +
        sizeScore * settings.size_weight +
        keywordScore * settings.keyword_weight +
        revenueScore * settings.revenue_weight +
        ebitdaScore * settings.ebitda_weight +
        freshnessScore * settings.freshness_weight;

      return {
        match_id: generateId_('MAT'),
        match_run_id: matchRunId,
        match_date: matchDate,
        listing_id: listing.listing_id,
        listing_title: listing.listing_title,
        buyer_id: buyer.buyer_id,
        buyer_name: buyer.full_name,
        buyer_company: buyer.company,
        buyer_email: buyer.email,
        buyer_phone: buyer.phone,
        overall_score: Math.round(overallScore),
        industry_score: industryScore,
        geo_score: geoScore,
        size_score: sizeScore,
        revenue_score: revenueScore,
        ebitda_score: ebitdaScore,
        keyword_score: keywordScore,
        freshness_score: freshnessScore,
        explanation: buildMatchExplanation_(listing, industryScore, geoScore, sizeScore, keywordScore)
      };
    }).filter(function(match) {
      return match.overall_score >= settings.min_match_threshold;
    }).sort(function(a, b) {
      return b.overall_score - a.overall_score;
    }).slice(0, settings.max_matches_per_listing).map(function(match, index) {
      match.rank_for_listing = index + 1;
      match.match_bucket = deriveMatchBucket_(match.overall_score);
      return match;
    });
    results = results.concat(listingMatches);
  });
  applyRankForBuyer_(results);
  return results;
}

function buildTop50Rows_(matches) {
  return matches.map(function(match) {
    return {
      listing_id: match.listing_id,
      listing_title: match.listing_title,
      buyer_rank: match.rank_for_listing,
      buyer_id: match.buyer_id,
      buyer_name: match.buyer_name,
      buyer_company: match.buyer_company,
      buyer_email: match.buyer_email,
      buyer_phone: match.buyer_phone,
      overall_score: match.overall_score,
      industry_score: match.industry_score,
      geo_score: match.geo_score,
      size_score: match.size_score,
      keyword_score: match.keyword_score,
      explanation: match.explanation,
      generated_at: match.match_date
    };
  });
}

function runMatchEngine_() {
  var buyers = getSheetRows_('buyers').filter(function(row) { return toBoolean_(row.is_active, true); });
  var listings = getSheetRows_('listings').filter(function(row) { return toBoolean_(row.is_active, true); });
  var settings = getMatchSettings_();
  var matchRunId = generateId_('RUN');
  var matchDate = new Date().toISOString();
  var matches = computeMatches_(buyers, listings, settings, matchRunId, matchDate);
  var top50 = buildTop50Rows_(matches);
  writeSheetRows_('matches', matches);
  writeSheetRows_('top_50_by_listing', top50);

  var matchRuns = getSheetRows_('match_runs');
  matchRuns.push({
    match_run_id: matchRunId,
    match_date: matchDate,
    listing_count: listings.length,
    buyer_count: buyers.length,
    result_count: matches.length,
    threshold_used: settings.min_match_threshold,
    max_matches_per_listing_used: settings.max_matches_per_listing
  });
  writeSheetRows_('match_runs', matchRuns);
  appendLog_('match-engine', 'success', 'Generated ' + matches.length + ' matches for run ' + matchRunId + '.');
  return { success: true, count: matches.length, match_run_id: matchRunId };
}

function listMatches_(params) {
  var limit = toNumber_(params.limit) || 100;
  return getSheetRows_('matches')
    .sort(function(a, b) { return toNumber_(b.overall_score) - toNumber_(a.overall_score); })
    .slice(0, limit)
    .map(function(row) {
      row.id = row.match_id;
      return row;
    });
}

function listTop50_(params) {
  var limit = toNumber_(params.limit) || 200;
  return getSheetRows_('top_50_by_listing')
    .sort(function(a, b) {
      var listingCompare = asText_(a.listing_id).localeCompare(asText_(b.listing_id));
      if (listingCompare !== 0) return listingCompare;
      return toNumber_(a.buyer_rank) - toNumber_(b.buyer_rank);
    })
    .slice(0, limit);
}

function importMatchRows_(payload) {
  var rows = Array.isArray(payload.rows) ? payload.rows : [];
  writeSheetRows_('matches', rows.map(function(row) {
    row.match_id = row.match_id || generateId_('MAT');
    return row;
  }));
  appendLog_('matches-import', 'success', 'Imported ' + rows.length + ' match rows.');
  return { success: true, inserted: rows.length };
}

function rewireMatchesBuyer_(oldBuyerId, newBuyerId) {
  var matches = getSheetRows_('matches').map(function(row) {
    if (row.buyer_id === oldBuyerId) row.buyer_id = newBuyerId;
    return row;
  });
  var top50 = getSheetRows_('top_50_by_listing').map(function(row) {
    if (row.buyer_id === oldBuyerId) row.buyer_id = newBuyerId;
    return row;
  });
  writeSheetRows_('matches', matches);
  writeSheetRows_('top_50_by_listing', top50);
}
