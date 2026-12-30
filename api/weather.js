const BASE = 'https://www.vremetolmin.si';
const HEADERS = { 'User-Agent': 'Mozilla/5.0 (compatible; VremeTolminApp/1.0)' };

function timer(ms) { return AbortSignal.timeout(ms); }
function parseI(v) { const n = parseInt(String(v ?? '').trim(), 10); return isNaN(n) ? null : n; }

// Weather Display uses comma as decimal in some fields
function parseWD(v) {
  if (v == null) return null;
  const n = parseFloat(String(v).trim().replace(',', '.'));
  return isNaN(n) ? null : n;
}

// Strip markdown bold markers, trim whitespace
function cleanWD(v) {
  if (v == null) return null;
  const s = String(v).replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
  return s || null;
}

// Decode HTML entities
function decodeEntities(str) {
  if (!str) return str;
  return str
    .replace(/&deg;/gi, '°').replace(/&amp;/gi, '&').replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>').replace(/&quot;/gi, '"').replace(/&#39;/gi, "'")
    .replace(/&nbsp;/gi, ' ').replace(/&rarr;/gi, '→').replace(/&larr;/gi, '←')
    .replace(/&ndash;/gi, '–').replace(/&mdash;/gi, '—')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(parseInt(n, 10)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)));
}

function cleanCell(html) {
  return decodeEntities(html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
}

function pressureTrendText(val) {
  if (val == null) return 'Stabilno';
  if (val >  1.5) return 'Hitro raste';
  if (val >  0.3) return 'Počasi raste';
  if (val < -1.5) return 'Hitro pada';
  if (val < -0.3) return 'Počasi pada';
  return 'Stabilno';
}

function bearingToSL(deg) {
  if (deg == null) return '—';
  const dirs = ['S','SSV','SV','VSV','V','VJV','JV','JJV','J','JJZ','JZ','ZJZ','Z','ZSZ','SZ','SSZ'];
  return dirs[Math.round(((deg % 360) + 360) % 360 / 22.5) % 16];
}

// ── Main tag_main.html parser ─────────────────────────────────────────────────
function parseTagMain(text) {
  const f = text.split('|').map(v => v.trim());

  const bearing = parseI(f[8]);

  // Wind direction from field [28] (pre-built Slovenian string e.g. "JV")
  const windDirRaw = cleanWD(f[28]) ?? '';
  const windDir = (windDirRaw.length >= 1 && windDirRaw.length <= 4 && /^[A-ZŠŽČJ]+$/i.test(windDirRaw))
    ? windDirRaw.toUpperCase()
    : bearingToSL(bearing);

  // Max gust: strip markdown "**9 km/h** (03:07)"
  const gustRaw  = cleanWD(f[57]) ?? '';
  const gustM    = gustRaw.match(/([\d,.]+)\s*km\/h.*?(\d{2}:\d{2})/);
  const windMaxToday = gustM ? parseWD(gustM[1]) : null;
  const windMaxTime  = gustM ? gustM[2] : null;

  // Moon from field [82]: "Moon age: 20 days,17 hours,33 minutes,65%"
  const moonStr  = cleanWD(f[82]) ?? '';
  const moonDaysM = moonStr.match(/(\d+)\s*days?/i);
  const moonPctM  = moonStr.match(/(\d+)%/);
  const moonPhase = moonDaysM
    ? `${moonDaysM[1]}. dan${moonPctM ? ' (' + moonPctM[1] + '% osvetljenosti)' : ''}`
    : (moonPctM ? `${moonPctM[1]}% osvetljenosti` : null);

  // Solar energy — strip "kwh" suffix
  const solarToday = parseWD((f[68] ?? '').replace(/kwh/i, ''));
  const solarMonth = parseWD((f[69] ?? '').replace(/kwh/i, ''));
  const solarYear  = parseWD((f[70] ?? '').replace(/kwh/i, ''));


  return {
    date:             cleanWD(f[0]),
    time:             cleanWD(f[1]),
    conditionSL:      cleanWD(f[2]),
    temp:             parseWD(f[3]),
    humidity:         parseI(f[4]),
    dewPoint:         parseWD(f[5]),
    windSpeed:        parseWD(f[26]),
    windGust:         parseWD(f[27]),
    windBearing:      bearing,
    windDir,
    rain:             parseWD(f[9]),
    rainRate:         parseWD(f[10]),
    pressure:         parseWD(f[11]),
    pressureTrendRaw: parseWD(f[12]),
    pressureTrend:    pressureTrendText(parseWD(f[12])),
    solar:            parseI(f[13]),
    feelsLike:        parseWD(f[14]),
    uv:               parseWD(f[29]),
    sunrise:          cleanWD(f[16]),
    sunset:           cleanWD(f[17]),
    dayLength:        cleanWD(f[18]),
    moonrise:         cleanWD(f[19]),
    moonset:          cleanWD(f[20]),
    moonIllum:        cleanWD(f[21]),
    moonPhase,
    pm2p5:            Math.round(parseWD(f[22])),
    pm10:             Math.round(parseWD(f[23])),
    beaufort:         parseI(f[24]),
    windMaxToday,
    windMaxTime,
    tempMax:          parseWD(f[30]),
    tempMaxTime:      cleanWD(f[31]),
    tempMin:          parseWD(f[32]),
    tempMinTime:      cleanWD(f[33]),
    tempYestMax:      parseWD(f[34]),
    tempYestMaxTime:  cleanWD(f[35]),
    tempYestMin:      parseWD(f[36]),
    tempYestMinTime:  cleanWD(f[37]),
    rainYest:         parseWD(f[49]),
    humMax:           parseI(f[41]),
    humMaxTime:       cleanWD(f[42]),
    humMin:           parseI(f[43]),
    humMinTime:       cleanWD(f[44]),
    rainMonth:        parseWD(f[50]),
    rainYear:         parseWD(f[51]),
    solarKWhToday:    solarToday,
    solarKWhMonth:    solarMonth,
    solarKWhYear:     solarYear,
    forecastCondition: cleanWD(f[87]),
    pressureMmHg:     parseI(f[86]),
    tempChange:       cleanWD(f[88]),
    rainlasth:        cleanWD(f[89]),
    streledanes:      cleanWD(f[25]),
    boltek1min:       cleanWD(f[72]),
    boltek1h:         cleanWD(f[71]),
    boltektoday:      cleanWD(f[24]),
    bolteklast:       cleanWD(f[73]),
    bolteklastdir:    cleanWD(f[74]),
    bolteklastbear:   cleanWD(f[75]),
    etdanes:          cleanWD(f[15]),
    etmesec:          cleanWD(f[62]),
    soil5cm:          cleanWD(f[14]),
    soil30cm:         cleanWD(f[61]),
    soilmoist:        cleanWD(f[80]),
    thsw:            cleanWD(f[81]),
    wetbulb:            cleanWD(f[94]),
    lastUpdate:       `${cleanWD(f[0])} ${cleanWD(f[1])}`,
    source:           'tag_main.html',
  };
}

// ── Nearby amateur stations ───────────────────────────────────────────────────
function parseNearbyStations(html) {
  const stations = [];
  const secMatch =
    html.match(/AMATERSKE POSTAJE([\s\S]*?)(?:vir:|ARSO POSTAJE|uradne postaje)/i) ||
    html.match(/amateur stations?([\s\S]*?)(?:source:|official)/i);
  if (!secMatch) return stations;
  const section = secMatch[1];
  const rowRe = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
  let rowM;
  while ((rowM = rowRe.exec(section)) !== null) {
    if (/<th/i.test(rowM[1])) continue;
    const cells = [];
    const tdRe = /<td[^>]*>([\s\S]*?)<\/td>/gi;
    let tdM;
    while ((tdM = tdRe.exec(rowM[1])) !== null) cells.push(cleanCell(tdM[1]));
    if (cells.length < 4 || !cells[0]) continue;
    const linkM = rowM[1].match(/href="([^"]+)"/);
    const tempM = cells[1].match(/-?\d+(?:\.\d+)?/);
    const rainM = cells[3].match(/-?\d+(?:\.\d+)?/);
    const name  = cells[0].trim();
    if (!name || name.length > 40) continue;
    stations.push({
      name,
      temp: tempM ? parseFloat(tempM[0]) : null,
      wind: cells[2] || '—',
      rain: rainM ? parseFloat(rainM[0]) : null,
      time: cells[4] || null,
      link: linkM ? linkM[1] : null,
    });
  }
  return stations;
}

// ── ARSO official stations ────────────────────────────────────────────────────
function parseArsoStations(html) {
  const stations = [];
  const secMatch =
    html.match(/ARSO POSTAJE([\s\S]*?)(?:vir:|ZADNJA SATELITSKA|POGLED V NEBO|OPOZORILO|webcam)/i) ||
    html.match(/official stations?([\s\S]*?)(?:source:|webcam|satellite)/i);
  if (!secMatch) return stations;
  const section = secMatch[1];
  const rowRe = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
  let rowM;
  while ((rowM = rowRe.exec(section)) !== null) {
    if (/<th/i.test(rowM[1])) continue;
    const cells = [];
    const tdRe = /<td[^>]*>([\s\S]*?)<\/td>/gi;
    let tdM;
    while ((tdM = tdRe.exec(rowM[1])) !== null) cells.push(cleanCell(tdM[1]));
    if (cells.length >= 3 && cells[0] && cells[0].length < 40) {
      stations.push({
        name: cells[0],
        temp: cells[1] || '—',
        wind: (cells[2] && cells[2] !== '-') ? cells[2] : '—',
        rain: cells[3] || '0 mm',
        snow: cells[4] || '—',
      });
    }
  }
  return stations;
}

// ── Forecast from napoved.json ────────────────────────────────────────────────
function mapConditionToIcon(condition) {
  const value = String(condition || '').toLowerCase();
  if (value.includes('nevihta') || value.includes('storm')) return '⛈️';
  if (value.includes('sneg') || value.includes('snow')) return '❄️';
  if (value.includes('megla') || value.includes('fog')) return '🌫️';
  if (value.includes('dež') || value.includes('plohe') || value.includes('rain')) return '🌧️';
  if (value.includes('oblačno') || value.includes('cloud')) return '☁️';
  if (value.includes('delno') || value.includes('partly')) return '⛅';
  if (value.includes('jasno') || value.includes('sončno') || value.includes('sunny') || value.includes('clear')) return '☀️';
  return '🌤️';
}

function parseDailyData(text) {
  if (!text) return [];
  return text
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean)
    .map(line => {
      const parts = line.split(';');
      const hour = parseInt(parts[0], 10);
      const temp = parseFloat(parts[1]?.replace(',', '.'));
      const precip = parseFloat(parts[3]?.replace(',', '.'));
      return {
        hour: Number.isInteger(hour) ? hour : null,
        hourLabel: Number.isInteger(hour) ? String(hour).padStart(2, '0') + ':00' : '—',
        temp: Number.isFinite(temp) ? temp : null,
        precip: Number.isFinite(precip) ? precip : 0,
      };
    })
    .filter(item => item.hour != null);
}

function parsePmSeries(text) {
  if (!text) return [];
  return text
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean)
    .map(line => {
      const parts = line.split(',');
      const time = parts[0] ?? '';
      const value = parseFloat((parts[2] ?? '').replace(',', '.'));
      return {
        time,
        label: time.slice(11, 16),
        value: Number.isFinite(value) ? value : null,
      };
    })
    .filter(point => point.value != null);
}

function parseNumber(value) {
  if (value == null || value === '') return null;
  const n = Number(String(value).replace(/\s+/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

function parseMeteogramCsv(text) {
  if (!text) return null;
  const lines = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  if (lines.length < 2) return null;

  const headers = lines[0].split(';').map(h => h.trim().replace(/^\uFEFF/, ''));
  const rows = lines.slice(1).map(line => {
    const parts = line.split(';');
    const obj = {};
    headers.forEach((header, index) => {
      obj[header] = parts[index] ?? '';
    });
    return obj;
  }).filter(row => row && row.Year && row.Month && row.Day && row.Time);

  const mapped = rows.map(row => {
    const year = parseInt(String(row.Year).trim(), 10);
    const month = parseInt(String(row.Month).trim(), 10);
    const day = parseInt(String(row.Day).trim(), 10);
    const hour = parseInt(String(row.Time).trim(), 10);
    const time = new Date(Date.UTC(year, month - 1, day, hour, 0, 0));

    return {
      time,
      timeIso: time.toISOString(),
      temperature: parseNumber(row['Temperature']),
      dew: parseNumber(row['Dew Pt.']),
      t850: parseNumber(row['T_850 mb']),
      windSpd: parseNumber(row['Wind Spd.']),
      windGust: parseNumber(row['1 hr Gust']),
      totalPrcp: parseNumber(row['Tot.Prcp']),
      slp: parseNumber(row['S.L.P.']),
      solarRad: parseNumber(row['Solar Rad']),
      freezingLevel: parseNumber(row['Freezing Level (highest)']),
      snowLevel: parseNumber(row['Snow Level (= freezing level when no precip)']),
      convectionIndex: parseNumber(row['Convection index (1=very unlikely...2=unlikely...3=sctd.possible...4=sctd.likely...5=numerous likely)']),
      severeIndex: parseNumber(row['Severe index (1=very unlikely...2=unlikely...3=sctd.possible...4=sctd.likely...5=numerous likely)']),
      skyCov: parseNumber(row['Sky Cov']),
      scL2: parseNumber(row['SC L2']),
      scL3: parseNumber(row['SC L3']),
      scL5: parseNumber(row['SC L5']),
      wx2: row['WX Type 2'] ? String(row['WX Type 2']).trim() : null,
    };
  }).filter(point => point.time && Number.isFinite(point.time.getTime()));

  if (!mapped.length) return null;

  const totPrcp = mapped.map(point => point.totalPrcp ?? 0);
  const prcp1h = totPrcp.map((val, i) => {
    if (i === 0 || val == null) return 0;
    const previous = totPrcp[i - 1] ?? 0;
    const diff = val - previous;
    return diff > 0 ? diff : 0;
  });

  return {
    time: mapped.map(point => point.timeIso),
    temp: mapped.map(point => point.temperature),
    dew: mapped.map(point => point.dew),
    t850: mapped.map(point => point.t850),
    windSpd: mapped.map(point => point.windSpd),
    windGust: mapped.map(point => point.windGust),
    prcp: prcp1h,
    prcpCum: totPrcp,
    slp: mapped.map(point => point.slp),
    solar: mapped.map(point => point.solarRad),
    freezingLevel: mapped.map(point => point.freezingLevel),
    snowLevel: mapped.map(point => point.snowLevel),
    convectionIndex: mapped.map(point => point.convectionIndex),
    severeIndex: mapped.map(point => point.severeIndex),
    cloudLow: mapped.map(point => point.scL2),
    cloudMid: mapped.map(point => point.scL3),
    cloudHigh: mapped.map(point => point.scL5),
    skyCov: mapped.map(point => point.skyCov),
    wx2: mapped.map(point => point.wx2),
    raw: mapped,
  };
}

function parseForecast(data) {
  const list = Array.isArray(data.forecast) ? data.forecast : [];
  return {
    updated: data.updated || null,

    forecast: list.map(item => {
      // title: human label (e.g. "Torek", "Torek ponoči")
      const title = item.title || item.period || ''

      // use summary (short condition) for mapping icon/condition
      const summary = item.summary ? String(item.summary).trim() : null

      // verbose forecast text
      const text = item.text ? decodeEntities(String(item.text).trim()) : null

      // temperature.value is often a string; parse to number when possible
      const tempValRaw = item.temperature && (item.temperature.value ?? null)
      const tempVal = tempValRaw != null ? parseFloat(String(tempValRaw).replace(',', '.')) : null
      const tempUnit = item.temperature && item.temperature.unit ? String(item.temperature.unit) : null

      // precipitation amount (may contain HTML entities or text like "<2 mm.")
      let precipRaw = item.precipitation && (item.precipitation.amount ?? '')
      precipRaw = precipRaw == null ? '' : decodeEntities(String(precipRaw)).trim()
      if (precipRaw === '') precipRaw = null

      return {
        // UI-friendly fields
        title,
        period: title,
        periodRaw: item.period || null,
        summary,
        text,

        // map condition/icon from summary
        condition: summary,
        icon: mapConditionToIcon(summary || item.text || item.icon),

        // temperature
        tempHigh: tempVal,
        tempLow: null,
        tempUnit,

        // precipitation
        precipitation: {
          amount: precipRaw,
          probability: item.precipitation && item.precipitation.probability != null ? item.precipitation.probability : null,
        },

        // raw source
        _raw: item,
      }
    })
  }
}


// ── Main handler ──────────────────────────────────────────────────────────────
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300');

  // Primary: tag_main.html
  let weatherData = null;
  try {
    const r = await fetch(`${BASE}/tag_main.html`, { headers: HEADERS, signal: timer(6000) });
    if (r.ok) {
      // Try to respect server-declared charset, otherwise fall back to
      // a heuristic re-decode using Windows-1250 / ISO-8859-2 if mojibake is detected.
      const contentType = r.headers.get('content-type') || '';
      let text = null;

      // If server declares a non-utf charset, attempt to decode explicitly
      const charsetMatch = contentType.match(/charset=([^;]+)/i);
      if (charsetMatch && /windows-1250|iso-8859-2|latin2|cp1250/i.test(charsetMatch[1])) {
        try {
          const buf = await r.arrayBuffer();
          text = new TextDecoder(charsetMatch[1].trim()).decode(new Uint8Array(buf));
        } catch (e) {
          // Fall back to text()
          text = await r.text();
        }
      } else {
        // Default: read as UTF-8 first
        text = await r.text();
        // Heuristic: if we see common mojibake sequences, re-decode as windows-1250
        if (/[ÂÃÄÄÇÐ]|Ä\u009A|Ä\u008D/.test(text) || /Ã|Ä|â/.test(text)) {
          try {
            const buf = await r.arrayBuffer();
            text = new TextDecoder('windows-1250').decode(new Uint8Array(buf));
          } catch (e) {
            // keep original text
          }
        }
      }

      weatherData = parseTagMain(text);
    }
  } catch (e) {
    console.error('tag_main.html failed:', e.message);
  }

  // Secondary: HTML pages for stations + forecast
  let htmlSL = '';
  let forecastData = { updated: null, forecast: [] };

  await Promise.all([
    fetch(`${BASE}/`, { headers: HEADERS, signal: timer(8000) })
      .then(r => r.ok ? r.text() : '')
      .then(h => { htmlSL = h; }).catch(() => {}),

    fetch(`${BASE}/napoved.json`, { headers: HEADERS, signal: timer(8000) })
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (data) {
          forecastData = parseForecast(data);
        }
      })
      .catch(e => console.error('napoved.json failed:', e.message)),

    fetch(`${BASE}/interaktivno/dailydata.txt`, { headers: HEADERS, signal: timer(6000) })
      .then(r => r.ok ? r.text() : '')
      .then(text => {
        if (text) {
          weatherData = {
            ...(weatherData || {}),
            dailyData: parseDailyData(text),
          };
        }
      })
      .catch(() => {}),

    fetch(`${BASE}/data/zrak/tolmin/pm_plot_doma.txt`, { headers: HEADERS, signal: timer(6000) })
      .then(r => r.ok ? r.text() : '')
      .then(text => {
        if (text) {
          weatherData = {
            ...(weatherData || {}),
            pmSeries: {
              ...(weatherData?.pmSeries || {}),
              home: parsePmSeries(text),
            },
          };
        }
      })
      .catch(() => {}),

    fetch(`${BASE}/data/zrak/tolmin/pm_plot_mesto.txt`, { headers: HEADERS, signal: timer(6000) })
      .then(r => r.ok ? r.text() : '')
      .then(text => {
        if (text) {
          weatherData = {
            ...(weatherData || {}),
            pmSeries: {
              ...(weatherData?.pmSeries || {}),
              city: parsePmSeries(text),
            },
          };
        }
      })
      .catch(() => {}),

    fetch(`${BASE}/latest.csv`, { headers: HEADERS, signal: timer(8000) })
      .then(r => r.ok ? r.text() : '')
      .then(text => {
        const meteogram = parseMeteogramCsv(text);
        if (meteogram) {
          weatherData = {
            ...(weatherData || {}),
            meteogram,
          };
        }
      })
      .catch(() => {}),
  ]);

  const nearbyStations = parseNearbyStations(htmlSL);
  const arsoStations   = parseArsoStations(htmlSL);

  res.status(200).json({
    ...(weatherData || {}),
    forecast: forecastData.forecast,
    updated: forecastData.updated,
    nearbyStations,
    arsoStations,
    scrapedAt: new Date().toISOString(),
    _debug: {
      source:         weatherData?.source ?? 'FAILED — tag_main.html not reached',
      temp:           weatherData?.temp ?? null,
      windDir:        weatherData?.windDir ?? null,
      conditionSL:    weatherData?.conditionSL ?? null,
      nearbyCount:    nearbyStations.length,
      arsoCount:      arsoStations.length,
      forecastParsed: Array.isArray(forecastData.forecast) && forecastData.forecast.length > 0,
      htmlSLbytes:    htmlSL.length,
      htmlENbytes:    0,
    },
  });
}
