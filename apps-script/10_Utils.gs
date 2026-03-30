function asText_(value) {
  return value == null ? '' : String(value).trim();
}

function trim_(value) {
  return String(value || '').trim();
}

function toNumber_(value) {
  if (value === '' || value == null) return null;
  var cleaned = String(value).replace(/[$,]/g, '').trim();
  var num = Number(cleaned);
  return isFinite(num) ? num : null;
}

function toBoolean_(value, fallback) {
  if (value === '' || value == null) return fallback;
  var normalized = String(value).trim().toLowerCase();
  return ['1', 'true', 'yes', 'y', 'active'].indexOf(normalized) !== -1;
}

function normalizeDate_(value) {
  if (!value) return '';
  var date = new Date(value);
  return isNaN(date.getTime()) ? '' : date.toISOString();
}

function normalizeEmail_(value) {
  return asText_(value).toLowerCase();
}

function normalizePhone_(value) {
  return asText_(value).replace(/[^\d+]/g, '');
}

function generateId_(prefix) {
  return prefix + '-' + Utilities.getUuid().slice(0, 8).toUpperCase();
}

function copyObject_(obj) {
  return JSON.parse(JSON.stringify(obj || {}));
}

function mergeObjects_(left, right) {
  var out = copyObject_(left || {});
  Object.keys(right || {}).forEach(function(key) {
    if (right[key] !== undefined) out[key] = right[key];
  });
  return out;
}

function normalizeObject_(obj) {
  Object.keys(obj).forEach(function(key) {
    if (obj[key] === null || obj[key] === undefined) obj[key] = '';
  });
  return obj;
}

function mergeCsvValues_() {
  var set = {};
  for (var i = 0; i < arguments.length; i += 1) {
    asText_(arguments[i]).split(',').map(trim_).filter(Boolean).forEach(function(value) {
      set[value] = true;
    });
  }
  return Object.keys(set).join(', ');
}

function pickValue_(row, keys) {
  for (var i = 0; i < keys.length; i += 1) {
    if (row[keys[i]] != null && asText_(row[keys[i]]) !== '') return row[keys[i]];
  }
  return '';
}

function badRequest_(message) {
  var err = new Error(message);
  err.status = 400;
  return err;
}

function parseDealSizeRange_(value) {
  var text = asText_(value);
  var numbers = text.match(/[\d,.]+/g) || [];
  numbers = numbers.map(function(part) { return Number(String(part).replace(/,/g, '')); }).filter(function(num) { return isFinite(num); });
  if (!numbers.length) return { min: null, max: null };
  if (numbers.length === 1) return { min: numbers[0], max: null };
  return { min: numbers[0], max: numbers[1] };
}

function splitTokens_(value) {
  return asText_(value).toLowerCase().split(/[,;|/]/).map(trim_).filter(Boolean);
}

function parseCsvToObjects_(csv) {
  var rows = Utilities.parseCsv(csv);
  if (!rows.length) return [];
  var headers = rows.shift();
  return rows.filter(function(row) { return row.join('') !== ''; }).map(function(row) {
    var obj = {};
    headers.forEach(function(header, index) {
      obj[header] = row[index];
    });
    return obj;
  });
}

function parseAdvisorMappings_(raw) {
  if (!raw) return [];
  var parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter(function(item) {
    return item && item.folder_id && item.advisor_id && item.advisor_name;
  });
}
