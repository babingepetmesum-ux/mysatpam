// =========================================================================
// MySatpam.com — IvanGuard Enterprise V5.0 · Admin Panel Module
// =========================================================================
// =========================================================================
// 10. PANEL ADMIN PERUSAHAAN (TERMASUK EDIT WILAYAH & EDIT POS V5.0)
// =========================================================================
function switchAdminTab(tab) {
  activeAdminTab = tab;
  ['report', 'hierarchy', 'guards', 'settings'].forEach(t => {
    const cap = t.charAt(0).toUpperCase() + t.slice(1);
    $(`adminContent${cap}`).classList.toggle('hidden', t !== tab);
    $(`admTab${cap}`).className = t === tab
      ? "px-4 py-2 rounded-xl text-xs font-semibold bg-shido-500 text-shido-dark whitespace-nowrap shrink-0 transition"
      : "px-4 py-2 rounded-xl text-xs font-semibold bg-slate-800 text-slate-300 hover:bg-slate-700 whitespace-nowrap shrink-0 transition";
  });
  initAdminPanel();
}

function initAdminPanel() {
  const comp = db.activeAdminCompanyId ? db.companies[db.activeAdminCompanyId] : null;
  if (!comp) return;
  if (connectedMetaMaskAddress && !canAccessCompanyPanel(comp.adminWallet, connectedMetaMaskAddress, db.ownerWallet)) {
    switchMode('guard');
    return;
  }

  $('adminBannerName').innerText = getCompanyDisplayName(comp);
  $('adminBannerShiftSummary').innerText = getShiftSummaryText(comp);
  $('adminStatGas').innerText = `${Number(comp.gasTank || 0).toFixed(2)} SHIDO`;
  $('adminStatHierarchy').innerText = `${comp.zones.length} Wil · ${comp.posts.length} Pos · ${comp.nfcs.length} NFC`;
  $('adminStatGuards').innerText = `${comp.guards.length} Petugas`;
  applyBujpBrandingUI(comp);

  if (activeAdminTab === 'report') {
    const zSel = $('reportFilterZone');
    const gSel = $('reportFilterGuard');
    const todayKey = getCompanyLocalParts(comp).dateKey;
    if ($('reportStartDate') && !$('reportStartDate').value) $('reportStartDate').value = shiftReportDateKey(todayKey, -6);
    if ($('reportEndDate') && !$('reportEndDate').value) $('reportEndDate').value = todayKey;
    const prevZ = zSel.value;
    zSel.innerHTML = `<option value="">Semua Wilayah</option>` + comp.zones.map(z => `<option value="${escapeAttr(z.id)}" ${z.id === prevZ ? 'selected' : ''}>${escapeHtml(z.name)}</option>`).join('');
    const prevG = gSel.value;
    gSel.innerHTML = `<option value="">Semua Petugas</option>` + comp.guards.map(g => `<option value="${escapeAttr(g.username)}" ${g.username === prevG ? 'selected' : ''}>${escapeHtml(g.name)} (${formatDutyTypeLabel(g.dutyType)})</option>`).join('');
    updateAdminArchiveStatusUI(comp);
    onReportZoneChange();
  } else if (activeAdminTab === 'hierarchy') {
    renderHierarchyColumns(comp);
  } else if (activeAdminTab === 'guards') {
    renderAdminGuards(comp);
  } else if (activeAdminTab === 'settings') {
    const targets = normalizeTapTargets(comp.tapTargets);
    const cdMin = Math.round(Number(comp.nfcTapCooldownSec ?? 600) / 60);
    const offHrs = Math.round(Number(comp.maxOfflineAgeSec ?? 172800) / 3600);
    const maxGas = comp.maxGasPriceGwei || 500000;
    const initFloat = comp.initialGuardFloat ?? 150;
    $('lblAdmFeePct').innerText = (db.platformFeeBps / 100).toFixed(1);
    $('admShiftModeSelect').value = String(comp.shiftRule.mode);
    $('admShift1Time').value = comp.shiftRule.shift1Start;
    $('admShift2Time').value = comp.shiftRule.shift2Start;
    $('admShift3Time').value = comp.shiftRule.shift3Start;
    $('admMaxGasGwei').value = maxGas;
    $('admInitGuardFloat').value = initFloat;
    $('admCooldownMin').value = cdMin;
    $('admMaxOfflineHours').value = offHrs;
    if ($('admTargetPatrolDaily')) $('admTargetPatrolDaily').value = targets.patrolDailyTarget;

    // Populate separate Header & Banner inputs + live previews
    const headerName = getHeaderDisplayName(comp);
    const headerLogo = getHeaderLogoUrl(comp);
    const heroName = getHeroDisplayName(comp);
    const heroLogo = getHeroLogoUrl(comp);
    if ($('admHeaderName')) $('admHeaderName').value = comp.headerCustomized ? String(comp.headerBujpName || '') : headerName;
    if ($('admHeaderLogoUrl')) $('admHeaderLogoUrl').value = headerLogo;
    updateAdminHeaderLogoPreview(headerLogo);
    if ($('admHeroName')) $('admHeroName').value = comp.heroCustomized ? String(comp.heroCompanyName || '') : heroName;
    if ($('admHeroLogoUrl')) $('admHeroLogoUrl').value = heroLogo;
    updateAdminHeroLogoPreview(heroLogo);

    if ($('sumAdmSecBranding')) $('sumAdmSecBranding').innerText = `Header: ${headerName}${headerLogo ? ' (Logo)' : ''} · Banner: ${heroName}${heroLogo ? ' (Logo)' : ''}`;
    refreshAdminPrivatePortalInput(comp);
    if ($('sumAdmSecShift')) $('sumAdmSecShift').innerText = Number(comp.shiftRule.mode) === 2
      ? `2 Shift (Siang ${comp.shiftRule.shift1Start}–${comp.shiftRule.shift2Start} · Malam ${comp.shiftRule.shift2Start}–${comp.shiftRule.shift1Start})`
      : `3 Shift (${comp.shiftRule.shift1Start} · ${comp.shiftRule.shift2Start} · ${comp.shiftRule.shift3Start})`;
    if ($('sumAdmSecPatrol')) $('sumAdmSecPatrol').innerText = getTapTargetsSummaryText(comp);
    if ($('sumAdmSecGasTank')) $('sumAdmSecGasTank').innerText = `Saldo: ${Number(comp.gasTank || 0).toFixed(2)} SHIDO`;
    if ($('sumAdmSecSecurity')) $('sumAdmSecSecurity').innerText = `Jeda Tap: ${cdMin} Menit · Batas Offline: ${offHrs} Jam`;
    if ($('sumAdmSecGasConfig')) $('sumAdmSecGasConfig').innerText = `Batas Gas: ${maxGas} Gwei · Saldo Awal Petugas: ${initFloat} SHIDO`;

    syncAdminSettingsAccordionUI();
    syncHeaderBrandingLockUI();
    toggleAdminShiftInputs();
  }
}

let activeAdminReportViewMode = 'AUTO';
let activePeriodGranularity = 'AUTO';
let reportLogPage = 1;
const REPORT_LOG_PAGE_SIZE = 50;
let lastComputedReportCache = null;

const REPORT_ID_MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

function shiftReportDateKey(dateKey, deltaDays) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + deltaDays));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}

function shiftReportYears(dateKey, deltaYears) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const targetYear = (y || 2026) + deltaYears;
  const maxDay = new Date(Date.UTC(targetYear, m || 1, 0)).getUTCDate();
  const safeDay = Math.min(d || 1, maxDay);
  return `${targetYear}-${String(m || 1).padStart(2, '0')}-${String(safeDay).padStart(2, '0')}`;
}

function formatMonthKeyIndo(ym) {
  const [y, m] = String(ym || '').split('-').map(Number);
  if (!y || !m || m < 1 || m > 12) return String(ym || '-');
  return `${REPORT_ID_MONTHS[m - 1]} ${y}`;
}

function getMonthEndDateKey(ym) {
  const [y, m] = String(ym || '').split('-').map(Number);
  if (!y || !m) return `${ym}-28`;
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return `${y}-${String(m).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
}

function resolvePeriodGranularity(startDate, endDate) {
  if (activePeriodGranularity === 'MONTHLY' || activePeriodGranularity === 'YEARLY') {
    return activePeriodGranularity;
  }
  const sY = Number(String(startDate || '').slice(0, 4)) || 2026;
  const eY = Number(String(endDate || '').slice(0, 4)) || sY;
  return (eY - sY) >= 2 ? 'YEARLY' : 'MONTHLY';
}

function buildPeriodRollupRows(logs, granularity = 'MONTHLY') {
  const isYearly = granularity === 'YEARLY';
  const buckets = new Map();
  for (const l of (logs || [])) {
    const dk = String(l?.dateKey || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dk)) continue;
    const key = isYearly ? dk.slice(0, 4) : dk.slice(0, 7);
    let b = buckets.get(key);
    if (!b) {
      b = {
        key,
        label: isYearly ? `Tahun ${key}` : formatMonthKeyIndo(key),
        startDate: isYearly ? `${key}-01-01` : `${key}-01`,
        endDate: isYearly ? `${key}-12-31` : getMonthEndDateKey(key),
        days: new Set(),
        guards: new Set(),
        validTaps: 0,
        untapped: 0
      };
      buckets.set(key, b);
    }
    b.days.add(dk);
    if (l.guardUsername) b.guards.add(l.guardUsername);
    if (l.status === 'TAPPED') b.validTaps++;
    else b.untapped++;
  }
  return Array.from(buckets.values())
    .sort((a, b) => b.key.localeCompare(a.key))
    .map(b => {
      const total = b.validTaps + b.untapped;
      return {
        key: b.key,
        label: b.label,
        startDate: b.startDate,
        endDate: b.endDate,
        activeDays: b.days.size,
        activeGuards: b.guards.size,
        validTaps: b.validTaps,
        untapped: b.untapped,
        total,
        validPct: total > 0 ? Math.round((b.validTaps / total) * 100) : 0
      };
    });
}

function onReportDatePresetChange() {
  const val = $('reportDatePreset')?.value || 'LAST_7_DAYS';
  const isManual = val === 'MANUAL';
  $('boxReportDateStart')?.classList.toggle('hidden', !isManual);
  $('boxReportDateEnd')?.classList.toggle('hidden', !isManual);
  reportLogPage = 1;
  // Otomatis tampilkan Rekap Periode saat memilih rentang 1–10 tahun agar terstruktur dan tidak penuh sesak
  if (['LAST_1_YEAR', 'LAST_3_YEARS', 'LAST_5_YEARS', 'LAST_10_YEARS', 'ALL_TIME'].includes(val)) {
    activeAdminReportViewMode = 'PERIOD';
    activePeriodGranularity = 'AUTO';
  }
  renderPostMatrixReport();
}

function onReportFilterManualDateChange() {
  reportLogPage = 1;
  renderPostMatrixReport();
}

function setReportPeriodGranularity(gran) {
  activePeriodGranularity = gran === 'YEARLY' ? 'YEARLY' : 'MONTHLY';
  renderPostMatrixReport();
}

function drillDownReportPeriod(startDate, endDate, drillToMonthly = false) {
  if ($('reportDatePreset')) $('reportDatePreset').value = 'MANUAL';
  $('boxReportDateStart')?.classList.remove('hidden');
  $('boxReportDateEnd')?.classList.remove('hidden');
  if ($('reportStartDate')) $('reportStartDate').value = startDate;
  if ($('reportEndDate')) $('reportEndDate').value = endDate;
  reportLogPage = 1;
  if (drillToMonthly) {
    activeAdminReportViewMode = 'PERIOD';
    activePeriodGranularity = 'MONTHLY';
  } else {
    activeAdminReportViewMode = 'AUTO';
  }
  renderPostMatrixReport();
}

function populateReportPostDropdown(comp, zId, preferredPostId = '') {
  const pSel = $('reportFilterPost');
  if (!pSel) return [];
  const posts = zId ? comp.posts.filter(p => sameEntityId(p.zoneId, zId)) : comp.posts;
  pSel.innerHTML = `<option value="">Semua Pos</option>` + posts
    .map(p => `<option value="${escapeAttr(p.id)}" ${sameEntityId(p.id, preferredPostId) ? 'selected' : ''}>${escapeHtml(p.name)}</option>`).join('');
  return posts;
}

function onReportZoneChange() {
  const comp = db.companies[db.activeAdminCompanyId];
  if (!comp) return;
  const pSel = $('reportFilterPost');
  const prevP = pSel.value;
  const zId = $('reportFilterZone').value;
  const posts = populateReportPostDropdown(comp, zId, prevP);
  if (prevP && !pSel.value && posts.length > 0 && !$('reportFilterGuard').value) {
    pSel.value = posts[0].id;
  }
  reportLogPage = 1;
  renderPostMatrixReport();
}

function onReportPostChange() {
  if ($('reportFilterPost').value) $('reportFilterGuard').value = '';
  if (activeAdminReportViewMode === 'PERIOD' && $('reportFilterPost').value) activeAdminReportViewMode = 'AUTO';
  reportLogPage = 1;
  renderPostMatrixReport();
}

function onReportGuardChange() {
  if ($('reportFilterGuard').value) $('reportFilterPost').value = '';
  if (activeAdminReportViewMode === 'PERIOD' && $('reportFilterGuard').value) activeAdminReportViewMode = 'AUTO';
  reportLogPage = 1;
  renderPostMatrixReport();
}

function selectAdminReportMode(targetMode) {
  const comp = db.companies[db.activeAdminCompanyId];
  if (!comp) return;
  const zSel = $('reportFilterZone');
  const pSel = $('reportFilterPost');
  const gSel = $('reportFilterGuard');
  reportLogPage = 1;
  if (targetMode === 'PERIOD') {
    activeAdminReportViewMode = 'PERIOD';
    renderPostMatrixReport();
    return;
  }
  activeAdminReportViewMode = 'AUTO';
  if (targetMode === 'REGION') {
    pSel.value = '';
    gSel.value = '';
  } else if (targetMode === 'POST') {
    gSel.value = '';
    let posts = populateReportPostDropdown(comp, zSel.value, pSel.value);
    if (posts.length === 0 && comp.posts.length > 0) {
      zSel.value = '';
      posts = populateReportPostDropdown(comp, '', pSel.value);
    }
    if (posts.length === 0) {
      showToast("Belum Ada Pos", "Tambahkan Wilayah & Pos terlebih dahulu di menu Wilayah & Titik NFC.", "warning");
      return;
    }
    if (!pSel.value) pSel.value = posts[0].id;
  } else if (targetMode === 'GUARD') {
    pSel.value = '';
    if (comp.guards.length === 0) {
      showToast("Belum Ada Petugas", "Tambahkan data petugas terlebih dahulu di menu Petugas.", "warning");
      return;
    }
    if (!gSel.value) gSel.value = comp.guards[0].username;
  }
  renderPostMatrixReport();
}

function openPostReport(postId) {
  const comp = db.companies[db.activeAdminCompanyId];
  if (!comp || !postId) return;
  const pObj = comp.posts.find(p => sameEntityId(p.id, postId));
  if (!pObj) return;
  activeAdminReportViewMode = 'AUTO';
  reportLogPage = 1;
  $('reportFilterGuard').value = '';
  if (pObj.zoneId && comp.zones.some(z => sameEntityId(z.id, pObj.zoneId))) {
    const zObj = comp.zones.find(z => sameEntityId(z.id, pObj.zoneId));
    $('reportFilterZone').value = zObj ? zObj.id : '';
  }
  populateReportPostDropdown(comp, $('reportFilterZone').value, pObj.id);
  $('reportFilterPost').value = pObj.id;
  renderPostMatrixReport();
}

function updateAdminArchiveStatusUI(comp) {
  const c = comp || db.companies[db.activeAdminCompanyId];
  if (!c) return;
  const stats = getCompanyArchiveStats(c);
  const el = $('lblAdminArchiveStatus');
  if (el) {
    const spanTxt = stats.minYear
      ? (stats.minYear === stats.maxYear ? `Tahun ${stats.minYear}` : `${stats.minYear}–${stats.maxYear}`)
      : 'Belum ada data historis';
    const blkTxt = stats.lastBlock > 0 ? ` · Kursor Blok #${stats.lastBlock.toLocaleString('id-ID')}` : '';
    const idxTxt = stats.customIndexerUrl ? ' · Indexer Aktif' : '';
    el.innerText = `Arsip lokal: ${stats.count.toLocaleString('id-ID')} catatan · ${spanTxt}${blkTxt}${idxTxt} · 0 Gas Fee`;
  }
  const idxInput = $('inputAdminCustomIndexerUrl');
  if (idxInput && document.activeElement !== idxInput) {
    idxInput.value = stats.customIndexerUrl || '';
  }
}

async function adminRunDeltaSync() {
  showToast("Sync Hemat RPC", "Mengambil catatan patroli terbaru sejak blok terakhir...", "info");
  await syncFromSmartContract(true);
  const comp = db.companies[db.activeAdminCompanyId];
  if (comp) {
    updateAdminArchiveStatusUI(comp);
    renderPostMatrixReport();
  }
}

async function adminRunFullArchiveBackfill() {
  const comp = db.companies[db.activeAdminCompanyId];
  if (!comp) return;
  const btn = $('btnAdminFullArchiveSync');
  const prevHtml = btn ? btn.innerHTML : '';
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1"></i>Menarik Arsip...';
  }
  try {
    await syncFullCompanyArchiveHistory(comp);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = prevHtml;
    }
  }
}

function adminExportLocalArchive() {
  const comp = db.companies[db.activeAdminCompanyId];
  if (!comp) return;
  const payload = exportCompanyArchivePayload(comp);
  const todayKey = getCompanyLocalParts(comp).dateKey;
  const jsonText = JSON.stringify(payload);
  const blobUrl = URL.createObjectURL(new Blob([jsonText], { type: 'application/json;charset=utf-8;' }));
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = `Arsip_IvanGuard_${comp.id}_${todayKey}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
  showToast("Backup Arsip Diunduh", `${payload.logCount.toLocaleString('id-ID')} catatan tersimpan ke file JSON (bisa dimuat ulang kapan saja tanpa RPC).`, "success");
}

function triggerAdminImportArchive() {
  const inp = $('inputAdminImportArchiveFile');
  if (inp) {
    inp.value = '';
    inp.click();
  }
}

async function handleAdminImportArchiveFile(event) {
  const file = event?.target?.files?.[0];
  const comp = db.companies[db.activeAdminCompanyId];
  if (!file || !comp) return;
  try {
    const text = await file.text();
    const imported = parseCompanyArchivePayload(text);
    const beforeCount = (comp.allHistoryLogs || []).length;
    comp.allHistoryLogs = dedupAndSortHistoryLogs(comp.allHistoryLogs || [], imported.logs);
    if (imported.lastSyncedBlock > Number(comp.archiveLastBlock || 0)) {
      comp.archiveLastBlock = imported.lastSyncedBlock;
    }
    await saveCompanyArchiveToIDB(comp);
    saveStateToStorage();
    updateAdminArchiveStatusUI(comp);
    renderPostMatrixReport();
    const added = Math.max(0, comp.allHistoryLogs.length - beforeCount);
    showToast("Arsip Berhasil Dimuat", `${imported.logs.length.toLocaleString('id-ID')} catatan diproses (+${added.toLocaleString('id-ID')} baru) · 0 RPC & 0 Gas Fee.`, "success");
  } catch (err) {
    showToast("Gagal Memuat Arsip", err?.message || "Pastikan file merupakan backup JSON resmi IvanGuard V5.", "error");
  }
}

async function adminSaveCustomIndexerUrl() {
  const comp = db.companies[db.activeAdminCompanyId];
  if (!comp) return;
  const raw = ($('inputAdminCustomIndexerUrl')?.value || '').trim();
  if (raw && !/^https?:\/\/.+/i.test(raw)) {
    return showToast("URL Tidak Valid", "Alamat Indexer harus diawali http:// atau https:// (atau kosongkan untuk default).", "warning");
  }
  const changedToIndexer = Boolean(raw && raw !== comp.customIndexerUrl);
  comp.customIndexerUrl = raw;
  await saveCompanyArchiveToIDB(comp);
  saveStateToStorage();
  updateAdminArchiveStatusUI(comp);
  if (changedToIndexer && typeof syncFullCompanyArchiveHistory === 'function') {
    showToast("Indexer Disimpan", "Menarik seluruh arsip patroli dari Indexer perusahaan Anda...", "info");
    await syncFullCompanyArchiveHistory(comp);
    updateAdminArchiveStatusUI(comp);
    renderPostMatrixReport();
  } else {
    showToast(raw ? "Indexer Disimpan" : "Indexer Direset", raw ? "Sinkronisasi arsip akan memprioritaskan Indexer perusahaan Anda." : "Kembali menggunakan jalur arsip bawaan.", "success");
  }
}

function computeUnifiedStandaloneReport(comp) {
  const todayKey = getCompanyLocalParts(comp).dateKey;
  const preset = $('reportDatePreset')?.value || 'LAST_7_DAYS';
  let startDate = todayKey, endDate = todayKey;
  if (preset === 'YESTERDAY') {
    const y = shiftReportDateKey(todayKey, -1);
    startDate = y; endDate = y;
  } else if (preset === 'LAST_2_DAYS') {
    startDate = shiftReportDateKey(todayKey, -1);
  } else if (preset === 'LAST_7_DAYS') {
    startDate = shiftReportDateKey(todayKey, -6);
  } else if (preset === 'LAST_30_DAYS') {
    startDate = shiftReportDateKey(todayKey, -29);
  } else if (preset === 'LAST_90_DAYS') {
    startDate = shiftReportDateKey(todayKey, -89);
  } else if (preset === 'LAST_1_YEAR') {
    startDate = shiftReportYears(todayKey, -1);
  } else if (preset === 'LAST_3_YEARS') {
    startDate = shiftReportYears(todayKey, -3);
  } else if (preset === 'LAST_5_YEARS') {
    startDate = shiftReportYears(todayKey, -5);
  } else if (preset === 'LAST_10_YEARS') {
    startDate = shiftReportYears(todayKey, -10);
  } else if (preset === 'ALL_TIME') {
    const stats = getCompanyArchiveStats(comp);
    startDate = stats.minDate || shiftReportYears(todayKey, -10);
    endDate = stats.maxDate && stats.maxDate > todayKey ? stats.maxDate : todayKey;
  } else if (preset === 'MANUAL') {
    const s = $('reportStartDate')?.value || todayKey;
    const e = $('reportEndDate')?.value || s;
    startDate = s <= e ? s : e;
    endDate = s <= e ? e : s;
  }
  const zoneId = $('reportFilterZone')?.value || '';
  const postId = $('reportFilterPost')?.value || '';
  const guardUser = ($('reportFilterGuard')?.value || '').toLowerCase();
  const baseMode = guardUser ? 'GUARD' : (postId ? 'POST' : 'REGION');
  const mode = activeAdminReportViewMode === 'PERIOD' ? 'PERIOD' : baseMode;

  const nfcByKey = new Map();
  comp.nfcs.forEach(n => {
    const uid = normalizeNfcUid(n.hash);
    if (uid) nfcByKey.set(uid, n);
    try { nfcByKey.set(toBytes32(n.hash).toLowerCase(), n); } catch (_) {}
  });
  const postByKey = new Map();
  const postByName = new Map();
  comp.posts.forEach(p => {
    postByKey.set(String(p.id).toLowerCase(), p);
    try { postByKey.set(toBytes32(p.id), p); } catch (_) {}
    const nm = String(p.name || '').trim().toLowerCase();
    if (nm && !postByName.has(nm)) postByName.set(nm, p);
  });
  const zoneByKey = new Map();
  const zoneByName = new Map();
  comp.zones.forEach(z => {
    zoneByKey.set(String(z.id).toLowerCase(), z);
    try { zoneByKey.set(toBytes32(z.id), z); } catch (_) {}
    const nm = String(z.name || '').trim().toLowerCase();
    if (nm && !zoneByName.has(nm)) zoneByName.set(nm, z);
  });
  const nfcByNamePost = new Map();
  const nfcByNameOnly = new Map();
  comp.nfcs.forEach(n => {
    const nm = String(n.name || '').trim().toLowerCase();
    if (!nm) return;
    const pKey = String(n.postId || '').toLowerCase();
    if (pKey && !nfcByNamePost.has(`${nm}|${pKey}`)) nfcByNamePost.set(`${nm}|${pKey}`, n);
    if (!nfcByNameOnly.has(nm)) nfcByNameOnly.set(nm, n);
  });
  const guardByUser = new Map(comp.guards.map(g => [g.username.toLowerCase(), g]));
  const lookupMap = (map, val) => {
    if (!val) return null;
    const low = String(val).trim().toLowerCase();
    return map.get(low) || map.get(toBytes32(val)) || null;
  };

  const allNorm = (comp.allHistoryLogs || []).map(h => {
    const locParts = String(h.location || '').split(' • ').map(s => s.trim());
    const locZoneName = locParts[0] || '';
    const locPostName = locParts[1] || '';
    const locNfcName = locParts[2] || '';

    const nh = normalizeNfcUid(h.nfcHash || '');
    let nObj = nfcByKey.get(nh) || nfcByKey.get(String(h.nfcHash || '').trim().toLowerCase()) || null;
    if (!nObj && nh) {
      try { nObj = nfcByKey.get(toBytes32(h.nfcHash)) || null; } catch (_) {}
    }
    if (!nObj && locNfcName) {
      const nmLow = locNfcName.toLowerCase();
      const hintedPostId = locPostName ? String(postByName.get(locPostName.toLowerCase())?.id || '').toLowerCase() : '';
      nObj = (hintedPostId ? nfcByNamePost.get(`${nmLow}|${hintedPostId}`) : null) || nfcByNameOnly.get(nmLow) || null;
    }

    const pObj =
      (nObj ? lookupMap(postByKey, nObj.postId) : null) ||
      (h.postId ? lookupMap(postByKey, h.postId) : null) ||
      (locPostName ? postByName.get(locPostName.toLowerCase()) : null) ||
      null;
    const pId = pObj?.id || nObj?.postId || h.postId || '';

    const zObj =
      (nObj ? lookupMap(zoneByKey, nObj.zoneId) : null) ||
      (pObj ? lookupMap(zoneByKey, pObj.zoneId) : null) ||
      (h.zoneId ? lookupMap(zoneByKey, h.zoneId) : null) ||
      (locZoneName ? zoneByName.get(locZoneName.toLowerCase()) : null) ||
      null;
    const zId = zObj?.id || pObj?.zoneId || nObj?.zoneId || h.zoneId || '';

    const uname = (String(h.guard || '').match(/\(([^)]+)\)/)?.[1] || String(h.guard || '')).trim().toLowerCase();
    const gObj = guardByUser.get(uname);
    const tagType = Number.isFinite(Number(h.tagType)) ? Number(h.tagType) : Number(nObj?.tagType ?? 1);
    const isPosko = tagType === 2 ? (h.isPosko !== undefined ? Boolean(h.isPosko) : (nObj ? isPoskoTag(nObj) : true)) : false;
    const dutyNum = Number.isFinite(Number(h.dutyType)) ? Number(h.dutyType) : Number(gObj?.dutyType ?? 1);
    return {
      dateKey: h.dateKey || todayKey, time: h.time || '-', shift: h.shift || '-',
      zoneId: zId, zoneName: zObj?.name || locZoneName || '-',
      postId: pId, postName: pObj?.name || locPostName || '-',
      nfcHash: nObj ? normalizeNfcUid(nObj.hash) : nh,
      nfcName: nObj?.name || locNfcName || nh,
      tagType, isPosko, isMasterTag: isMasterTagType(tagType),
      tapIntent: Number(h.tapIntent || 0),
      isRotation: Boolean(h.isRotation) || Number(h.tapIntent || 0) === 1, rotationLabel: h.rotationLabel || '',
      guardUsername: uname, guardName: gObj?.name || h.guard || uname,
      dutyType: formatDutyTypeLabel(dutyNum),
      status: h.status || 'TAPPED', note: h.note || '-', location: h.location || '-'
    };
  });

  const logs = allNorm.filter(r => {
    if (r.dateKey < startDate || r.dateKey > endDate) return false;
    if (guardUser && r.guardUsername !== guardUser) return false;
    if (postId && !sameEntityId(r.postId, postId)) return false;
    if (zoneId && !sameEntityId(r.zoneId, zoneId)) return false;
    return true;
  });

  let validTaps = 0;
  const activeDaySet = new Set();
  const activeGuardSet = new Set();
  for (const l of logs) {
    if (l.status === 'TAPPED') validTaps++;
    if (l.dateKey) activeDaySet.add(l.dateKey);
    if (l.guardUsername) activeGuardSet.add(l.guardUsername);
  }
  const untapped = logs.length - validTaps;
  const rangeLabel = startDate === endDate ? startDate : `${startDate} s/d ${endDate}`;
  return {
    mode, startDate, endDate, rangeLabel, zoneId, postId, guardUser,
    logs, validTaps, untapped,
    activeDays: activeDaySet.size,
    activeGuards: activeGuardSet.size
  };
}

function computeRegionPatrolCoverage(comp, rep) {
  const patrolPoints = comp.nfcs.filter(n => Number(n.tagType) === 2 && !isPoskoTag(n) && (!rep.zoneId || sameEntityId(n.zoneId, rep.zoneId)));
  const patrolHashSet = new Set(patrolPoints.map(n => normalizeNfcUid(n.hash)));
  const coveredSet = new Set();
  const activeGuardsSet = new Set();
  let totalPatrolValidTaps = 0;
  (rep.logs || []).forEach(l => {
    if (l.status !== 'TAPPED') return;
    const nh = normalizeNfcUid(l.nfcHash || '');
    if (!patrolHashSet.has(nh)) return;
    coveredSet.add(nh);
    totalPatrolValidTaps++;
    if (l.guardUsername) activeGuardsSet.add(l.guardUsername);
  });
  const uncoveredPoints = patrolPoints.filter(n => !coveredSet.has(normalizeNfcUid(n.hash)));
  const totalPatrolPoints = patrolPoints.length;
  const coveredUniqueCount = coveredSet.size;
  const coveragePct = totalPatrolPoints ? Math.round((coveredUniqueCount / totalPatrolPoints) * 100) : 0;
  return {
    totalPatrolPoints,
    coveredUniqueCount,
    uncoveredPoints,
    coveragePct,
    activePatrolGuards: activeGuardsSet.size,
    totalPatrolValidTaps
  };
}

function buildNfcTimestampGroups(nLogs) {
  const chrono = [...nLogs].sort((a, b) => `${a.dateKey} ${a.time}`.localeCompare(`${b.dateKey} ${b.time}`));
  const groups = new Map();
  chrono.forEach(l => {
    const key = `${l.dateKey}|${l.shift}|${l.guardUsername}`;
    if (!groups.has(key)) {
      groups.set(key, {
        dateKey: l.dateKey,
        shift: l.shift,
        guardName: l.guardName,
        dutyType: l.dutyType,
        validTimes: [],
        manualTimes: []
      });
    }
    const g = groups.get(key);
    if (l.status === 'TAPPED') g.validTimes.push(formatShortTime(l.time));
    else g.manualTimes.push(formatShortTime(l.time));
  });
  return Array.from(groups.values()).reverse();
}

function buildPostNfcDetailPlainText(pNfcs, pLogs, maxItems = 12) {
  const validByNfc = new Map();
  for (const l of pLogs) {
    if (l.status !== 'TAPPED') continue;
    const k = toBytes32(normalizeNfcUid(l.nfcHash) || l.nfcHash);
    const arr = validByNfc.get(k);
    if (arr) arr.push(l);
    else validByNfc.set(k, [l]);
  }
  const items = [];
  pNfcs.forEach(nfc => {
    const k = toBytes32(normalizeNfcUid(nfc.hash) || nfc.hash);
    const valid = validByNfc.get(k);
    if (!valid || valid.length === 0) return;
    valid.sort((a, b) => `${a.dateKey} ${a.time}`.localeCompare(`${b.dateKey} ${b.time}`));
    const times = valid.map(l => formatShortTime(l.time)).join(', ');
    items.push(`${nfc.name} (${valid.length}x: ${times})`);
  });
  if (items.length === 0) return 'Belum ada tap valid';
  if (items.length <= maxItems) return items.join(' | ');
  return `${items.slice(0, maxItems).join(' | ')} | +${items.length - maxItems} titik lainnya`;
}

function syncAdminReportModeButtons(activeMode, activeGranularity = 'MONTHLY') {
  const btnMap = {
    REGION: $('btnReportModeRegion'),
    POST: $('btnReportModePost'),
    GUARD: $('btnReportModeGuard'),
    PERIOD: $('btnReportModePeriod')
  };
  Object.entries(btnMap).forEach(([modeKey, btn]) => {
    if (!btn) return;
    const active = modeKey === activeMode;
    btn.className = active
      ? "px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-shido-500 text-shido-dark whitespace-nowrap transition"
      : "px-3.5 py-1.5 rounded-lg text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800/80 whitespace-nowrap transition";
  });
  const granBox = $('boxPeriodGranularity');
  if (granBox) granBox.classList.toggle('hidden', activeMode !== 'PERIOD');
  const bM = $('btnPeriodMonthly');
  const bY = $('btnPeriodYearly');
  if (bM && bY) {
    bM.className = activeGranularity === 'MONTHLY'
      ? "px-3 py-1 rounded-lg text-[11px] font-semibold bg-slate-800 text-white whitespace-nowrap transition"
      : "px-3 py-1 rounded-lg text-[11px] font-semibold text-slate-400 hover:text-white whitespace-nowrap transition";
    bY.className = activeGranularity === 'YEARLY'
      ? "px-3 py-1 rounded-lg text-[11px] font-semibold bg-slate-800 text-white whitespace-nowrap transition"
      : "px-3 py-1 rounded-lg text-[11px] font-semibold text-slate-400 hover:text-white whitespace-nowrap transition";
  }
}

function updateAdminReportKpiCards(comp, rep, coveredNfcs, totalNfcs) {
  const totalLogs = rep.logs.length;
  const validPct = totalLogs > 0 ? Math.round((rep.validTaps / totalLogs) * 100) : 0;
  const covPct = totalNfcs > 0 ? Math.round((coveredNfcs / totalNfcs) * 100) : 0;
  if ($('kpiReportValidTaps')) $('kpiReportValidTaps').innerText = rep.validTaps.toLocaleString('id-ID');
  if ($('kpiReportValidPct')) $('kpiReportValidPct').innerText = totalLogs > 0 ? `${validPct}% dari ${totalLogs.toLocaleString('id-ID')} aktivitas` : 'Belum ada aktivitas';
  if ($('kpiReportCoverage')) $('kpiReportCoverage').innerText = `${covPct}%`;
  if ($('kpiReportCoverageSub')) $('kpiReportCoverageSub').innerText = `${coveredNfcs.toLocaleString('id-ID')}/${totalNfcs.toLocaleString('id-ID')} titik NFC tercapai`;
  if ($('kpiReportIssues')) {
    $('kpiReportIssues').innerText = rep.untapped.toLocaleString('id-ID');
    $('kpiReportIssues').className = `text-xl font-bold font-mono tabular-nums block mt-1 ${rep.untapped > 0 ? 'text-amber-400' : 'text-slate-300'}`;
  }
  if ($('kpiReportIssuesSub')) $('kpiReportIssuesSub').innerText = rep.untapped > 0 ? 'Perlu perhatian admin' : 'Tidak ada kendala';
  if ($('kpiReportActiveMeta')) $('kpiReportActiveMeta').innerText = `${rep.activeDays.toLocaleString('id-ID')} Hari`;
  if ($('kpiReportActiveSub')) $('kpiReportActiveSub').innerText = `${rep.activeGuards.toLocaleString('id-ID')} petugas aktif`;
}

function onReportLogSearchChange() {
  reportLogPage = 1;
  if (lastComputedReportCache) renderReportActivityLogTable(lastComputedReportCache);
}

function changeReportLogPage(delta) {
  reportLogPage = Math.max(1, reportLogPage + delta);
  if (lastComputedReportCache) renderReportActivityLogTable(lastComputedReportCache);
}

function renderReportActivityLogTable(rep) {
  const q = ($('inputReportLogSearch')?.value || '').trim().toLowerCase();
  const statusFilter = $('selectReportLogStatus')?.value || 'ALL';
  const filtered = (rep.logs || []).filter(h => {
    if (statusFilter === 'VALID' && h.status !== 'TAPPED') return false;
    if (statusFilter === 'ISSUE' && h.status === 'TAPPED') return false;
    if (!q) return true;
    return (
      String(h.guardName || '').toLowerCase().includes(q) ||
      String(h.location || '').toLowerCase().includes(q) ||
      String(h.postName || '').toLowerCase().includes(q) ||
      String(h.nfcName || '').toLowerCase().includes(q) ||
      String(h.note || '').toLowerCase().includes(q) ||
      String(h.shift || '').toLowerCase().includes(q) ||
      String(h.dateKey || '').toLowerCase().includes(q)
    );
  });

  const totalCount = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / REPORT_LOG_PAGE_SIZE));
  if (reportLogPage > totalPages) reportLogPage = totalPages;
  const startIdx = (reportLogPage - 1) * REPORT_LOG_PAGE_SIZE;
  const pageRows = filtered.slice(startIdx, startIdx + REPORT_LOG_PAGE_SIZE);

  if ($('lblFilteredLogCount')) {
    $('lblFilteredLogCount').innerText = `${totalCount.toLocaleString('id-ID')} baris`;
  }
  if ($('lblReportPageRange')) {
    $('lblReportPageRange').innerText = totalCount === 0
      ? 'Menampilkan 0 baris'
      : `Menampilkan ${(startIdx + 1).toLocaleString('id-ID')}–${(startIdx + pageRows.length).toLocaleString('id-ID')} dari ${totalCount.toLocaleString('id-ID')} baris`;
  }
  if ($('lblReportPageNum')) $('lblReportPageNum').innerText = `${reportLogPage} / ${totalPages}`;
  if ($('btnReportPrevPage')) $('btnReportPrevPage').disabled = reportLogPage <= 1;
  if ($('btnReportNextPage')) $('btnReportNextPage').disabled = reportLogPage >= totalPages;

  if ($('adminAllHistoryBody')) {
    $('adminAllHistoryBody').innerHTML = pageRows.length === 0
      ? `<tr><td colspan="6" class="py-6 text-center text-slate-500">${q || statusFilter !== 'ALL' ? 'Tidak ada catatan yang cocok dengan pencarian atau filter status.' : 'Belum ada riwayat aktivitas pada periode ini.'}</td></tr>`
      : pageRows.map(h => {
          const rotTag = h.isRotation ? ` <span class="text-amber-300 text-[10px] font-medium">· ${escapeHtml(h.rotationLabel || 'Pindah Tugas')}</span>` : '';
          const statusHtml = h.status === "TAPPED"
            ? (Number(h.tapIntent) === 2 ? '<span class="text-sky-400 font-semibold">Berangkat</span>' : (Number(h.tapIntent) === 3 ? '<span class="text-sky-300 font-semibold">Pulang</span>' : '<span class="text-emerald-400 font-semibold">Tercatat</span>'))
            : ((h.isPosko || Number(h.tapIntent) === 3) ? '<span class="text-amber-400 font-semibold">Lapor Manual</span>' : '<span class="text-amber-400 font-semibold">Kendala</span>');
          return `<tr class="hover:bg-slate-900/40"><td class="py-2 px-3 font-mono tabular-nums text-slate-300 whitespace-nowrap">${escapeHtml(h.dateKey)} ${escapeHtml(h.time)}</td><td class="py-2 px-3 text-slate-300">${escapeHtml(h.shift)}</td><td class="py-2 px-3 font-semibold text-white">${escapeHtml(h.guardName)} <span class="text-slate-400 font-normal">(${escapeHtml(h.dutyType)})</span>${rotTag}</td><td class="py-2 px-3 text-slate-200">${escapeHtml(h.location)}</td><td class="py-2 px-3 whitespace-nowrap">${statusHtml}</td><td class="py-2 px-3 text-slate-300">${escapeHtml(h.note)}</td></tr>`;
        }).join('');
  }
}

function renderPostMatrixReport() {
  const comp = db.companies[db.activeAdminCompanyId];
  if (!comp) return;
  comp.tapTargets = normalizeTapTargets(comp.tapTargets);
  const rep = computeUnifiedStandaloneReport(comp);
  lastComputedReportCache = rep;
  const gran = resolvePeriodGranularity(rep.startDate, rep.endDate);
  const modeLabel = rep.mode === 'PERIOD'
    ? `Rekap Periode (${gran === 'YEARLY' ? 'Tahunan' : 'Bulanan'})`
    : (rep.mode === 'GUARD' ? 'Per Petugas' : (rep.mode === 'POST' ? 'Per Pos' : 'Per Wilayah'));
  $('lblActiveReportMode').innerText = `Tampilan ${modeLabel} · ${rep.rangeLabel}`;
  syncAdminReportModeButtons(rep.mode, gran);
  updateAdminArchiveStatusUI(comp);
  const patrolCovBox = $('boxRegionPatrolCoverage');
  const shiftMode = Number(comp.shiftRule?.mode || 2);
  const patrolDailyTarget = comp.tapTargets.patrolDailyTarget;

  // Hitung cakupan NFC pada scope aktif untuk kartu KPI
  const scopeNfcs = rep.postId
    ? comp.nfcs.filter(n => sameEntityId(n.postId, rep.postId))
    : (rep.zoneId ? comp.nfcs.filter(n => sameEntityId(n.zoneId, rep.zoneId)) : comp.nfcs);
  const validNfcKeys = new Set();
  for (const l of rep.logs) {
    if (l.status === 'TAPPED') validNfcKeys.add(toBytes32(normalizeNfcUid(l.nfcHash) || l.nfcHash));
  }
  let scopeCoveredNfcs = 0;
  for (const n of scopeNfcs) {
    if (validNfcKeys.has(toBytes32(normalizeNfcUid(n.hash) || n.hash))) scopeCoveredNfcs++;
  }
  updateAdminReportKpiCards(comp, rep, scopeCoveredNfcs, scopeNfcs.length);

  // O(N) pre-indexing untuk menghindari loop bersarang saat titik NFC & log besar
  const zoneNameById = new Map();
  for (const z of comp.zones) zoneNameById.set(toBytes32(z.id), z.name);
  const postNameById = new Map();
  for (const p of comp.posts) postNameById.set(toBytes32(p.id), p.name);

  if (rep.mode === 'PERIOD') {
    if (patrolCovBox) patrolCovBox.classList.add('hidden');
    const rollup = buildPeriodRollupRows(rep.logs, gran);
    const isYearly = gran === 'YEARLY';
    $('lblMatrixPostTitle').innerText = `Rekap ${isYearly ? 'Tahunan' : 'Bulanan'} — ${rep.rangeLabel}`;
    $('lblMatrixGuardsOnDuty').innerText = `Ringkasan terstruktur dari arsip lokal (${rollup.length} ${isYearly ? 'tahun' : 'bulan'} tercatat) · Klik Buka Rincian untuk menelusuri periode tertentu`;
    $('matrixReportTableHead').innerHTML = `<tr><th class="py-2.5 px-3">${isYearly ? 'Tahun' : 'Bulan'}</th><th class="py-2.5 px-3">Hari Aktif</th><th class="py-2.5 px-3">Petugas Aktif</th><th class="py-2.5 px-3">Tap Valid</th><th class="py-2.5 px-3">Kendala</th><th class="py-2.5 px-3">Tingkat Valid</th><th class="py-2.5 px-3 text-right">Aksi</th></tr>`;
    $('matrixReportTableBody').innerHTML = rollup.length === 0
      ? `<tr><td colspan="7" class="py-6 text-center text-slate-500">Belum ada data patroli pada rentang ini. Klik <strong>Sync Terbaru</strong> untuk memuat data arsip.</td></tr>`
      : rollup.map(r => {
          const pctCls = r.validPct >= 95 ? 'text-emerald-400' : (r.validPct >= 80 ? 'text-sky-300' : 'text-amber-300');
          return `<tr class="hover:bg-slate-900/40"><td class="py-2.5 px-3 font-semibold text-white whitespace-nowrap">${escapeHtml(r.label)}</td><td class="py-2.5 px-3 font-mono tabular-nums text-slate-200">${r.activeDays.toLocaleString('id-ID')} hari</td><td class="py-2.5 px-3 font-mono tabular-nums text-slate-200">${r.activeGuards.toLocaleString('id-ID')} petugas</td><td class="py-2.5 px-3 font-mono tabular-nums font-bold text-emerald-400">${r.validTaps.toLocaleString('id-ID')}</td><td class="py-2.5 px-3 font-mono tabular-nums ${r.untapped > 0 ? 'text-amber-400' : 'text-slate-400'}">${r.untapped.toLocaleString('id-ID')}</td><td class="py-2.5 px-3 font-mono tabular-nums font-semibold ${pctCls}">${r.validPct}%</td><td class="py-2.5 px-3 text-right whitespace-nowrap"><button type="button" onclick="drillDownReportPeriod('${escapeAttr(r.startDate)}', '${escapeAttr(r.endDate)}', ${isYearly ? 'true' : 'false'})" class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-semibold text-sky-300 transition">${isYearly ? 'Lihat Bulanan' : 'Buka Rincian'} <i class="fa-solid fa-arrow-right text-[9px] ml-1"></i></button></td></tr>`;
        }).join('');
    $('lblMatrixSummaryBadges').innerHTML = `<span class="text-slate-200 font-mono tabular-nums">${rollup.length} ${isYearly ? 'Tahun' : 'Bulan'}</span><span class="text-slate-700" aria-hidden="true">·</span><span class="text-emerald-400 font-mono tabular-nums">${rep.validTaps.toLocaleString('id-ID')} Tap Valid</span><span class="text-slate-700" aria-hidden="true">·</span><span class="${rep.untapped > 0 ? 'text-amber-400' : 'text-slate-400'} font-mono tabular-nums">${rep.untapped.toLocaleString('id-ID')} Kendala</span>`;
    renderReportActivityLogTable(rep);
    return;
  }

  if (rep.mode === 'REGION') {
    const zName = rep.zoneId ? (zoneNameById.get(toBytes32(rep.zoneId)) || 'Wilayah') : 'Semua Wilayah';
    const posts = rep.zoneId ? comp.posts.filter(p => sameEntityId(p.zoneId, rep.zoneId)) : comp.posts;
    const patrolCov = computeRegionPatrolCoverage(comp, rep);
    if (patrolCovBox) {
      const showCov = patrolCov.totalPatrolPoints > 0;
      patrolCovBox.classList.toggle('hidden', !showCov);
      if (showCov) {
        $('lblRegionPatrolSummary').innerText = `${patrolCov.coveredUniqueCount} dari ${patrolCov.totalPatrolPoints} titik patroli unik sudah dikunjungi oleh ${patrolCov.activePatrolGuards} petugas patroli (${patrolCov.totalPatrolValidTaps} total tap valid) • Sisa belum dikunjungi: ${patrolCov.uncoveredPoints.length} titik.`;
        $('lblRegionPatrolBadge').innerText = `${patrolCov.coveredUniqueCount}/${patrolCov.totalPatrolPoints} (${patrolCov.coveragePct}%)`;
        const detEl = $('detailsRegionUncovered');
        if (detEl) {
          detEl.classList.toggle('hidden', patrolCov.uncoveredPoints.length === 0);
          const MAX_CHIPS = 80;
          const chips = patrolCov.uncoveredPoints.slice(0, MAX_CHIPS).map(n => {
            const pName = postNameById.get(toBytes32(n.postId)) || '-';
            return `<span class="px-2 py-0.5 rounded bg-slate-900 border border-amber-500/30 text-amber-200 text-[10px]">${escapeHtml(pName)} • ${escapeHtml(n.name)}</span>`;
          }).join('');
          const extra = patrolCov.uncoveredPoints.length > MAX_CHIPS
            ? `<span class="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px] font-bold">+${patrolCov.uncoveredPoints.length - MAX_CHIPS} titik lainnya</span>`
            : '';
          $('listRegionUncoveredPoints').innerHTML = chips + extra;
        }
      }
    }
    const nfcsByPost = new Map();
    for (const n of comp.nfcs) {
      const pk = toBytes32(n.postId);
      const arr = nfcsByPost.get(pk);
      if (arr) arr.push(n); else nfcsByPost.set(pk, [n]);
    }
    const logsByPost = new Map();
    for (const l of rep.logs) {
      if (!l.postId) continue;
      const pk = toBytes32(l.postId);
      const arr = logsByPost.get(pk);
      if (arr) arr.push(l); else logsByPost.set(pk, [l]);
    }
    $('lblMatrixPostTitle').innerText = `Laporan Wilayah — ${zName} (${posts.length} Pos) · ${rep.rangeLabel}`;
    $('lblMatrixGuardsOnDuty').innerText = `Rekap kelengkapan tap setiap pos · Klik Detail Pos untuk rincian per titik`;
    $('matrixReportTableHead').innerHTML = `<tr><th class="py-2.5 px-3">Pos &amp; Wilayah</th><th class="py-2.5 px-3">Kelengkapan</th><th class="py-2.5 px-3">Rincian Tap &amp; Waktu</th><th class="py-2.5 px-3">Valid / Kendala</th><th class="py-2.5 px-3">Petugas</th></tr>`;
    let totalNfcs = 0, totalCovered = 0;
    $('matrixReportTableBody').innerHTML = posts.length === 0
      ? `<tr><td colspan="5" class="py-6 text-center text-slate-500">Belum ada pos pada wilayah ini. Tambahkan pos melalui menu Wilayah &amp; Titik NFC.</td></tr>`
      : posts.map(p => {
      const pk = toBytes32(p.id);
      const pNfcs = nfcsByPost.get(pk) || [];
      const pLogs = logsByPost.get(pk) || [];
      const validByNfc = new Map();
      let pValidCount = 0;
      const guardSet = new Set();
      for (const l of pLogs) {
        guardSet.add(`${l.guardName} (${l.dutyType})`);
        if (l.status === 'TAPPED') {
          pValidCount++;
          const nk = toBytes32(normalizeNfcUid(l.nfcHash) || l.nfcHash);
          const arr = validByNfc.get(nk);
          if (arr) arr.push(l); else validByNfc.set(nk, [l]);
        }
      }
      const tappedNfcs = pNfcs.filter(n => validByNfc.has(toBytes32(normalizeNfcUid(n.hash) || n.hash)));
      const covered = tappedNfcs.length;
      totalNfcs += pNfcs.length; totalCovered += covered;
      const pct = pNfcs.length ? Math.round((covered / pNfcs.length) * 100) : 0;
      const guards = Array.from(guardSet).join(', ') || '-';
      const zn = zoneNameById.get(toBytes32(p.zoneId)) || '-';

      const renderNfcLine = nfc => {
        const vLogs = validByNfc.get(toBytes32(normalizeNfcUid(nfc.hash) || nfc.hash));
        if (!vLogs || vLogs.length === 0) {
          return `<div class="text-[11px] text-slate-500"><span class="text-slate-400 font-semibold">${escapeHtml(nfc.name)}</span>: 0x Tap</div>`;
        }
        const sorted = [...vLogs].sort((a, b) => `${a.dateKey} ${a.time}`.localeCompare(`${b.dateKey} ${b.time}`));
        const times = sorted.map(l => formatShortTime(l.time)).join(', ');
        return `<div class="text-[11px]"><span class="text-white font-semibold">${escapeHtml(nfc.name)}</span> <span class="font-mono text-emerald-400 font-bold">(${sorted.length}x)</span>: <span class="font-mono text-sky-300">${escapeHtml(times)}</span></div>`;
      };
      let detailHtml = '';
      if (pNfcs.length === 0) {
        detailHtml = '<span class="text-slate-500">-</span>';
      } else if (pNfcs.length <= 6) {
        detailHtml = `<div class="space-y-0.5">${pNfcs.map(renderNfcLine).join('')}</div>`;
      } else {
        const topLines = tappedNfcs.slice(0, 4).map(renderNfcLine).join('');
        const restCount = Math.max(0, tappedNfcs.length - 4);
        detailHtml = tappedNfcs.length === 0
          ? `<span class="text-slate-500">Belum ada tap dari ${pNfcs.length} titik NFC</span>`
          : `<div class="space-y-0.5">${topLines}</div>${restCount > 0 ? `<details class="mt-1 text-[10px]"><summary class="cursor-pointer text-sky-400 font-semibold">+ Lihat ${restCount} titik tertap lainnya (${pNfcs.length - tappedNfcs.length} belum ditap)</summary><div class="mt-1 space-y-0.5 max-h-32 overflow-y-auto">${tappedNfcs.slice(4).map(renderNfcLine).join('')}</div></details>` : `<span class="text-[10px] text-slate-400">${pNfcs.length - tappedNfcs.length} titik belum ditap</span>`}`;
      }

      return `<tr class="hover:bg-slate-900/40 align-top"><td class="py-2.5 px-3"><strong class="text-white">${escapeHtml(p.name)}</strong><span class="block text-[10px] text-slate-400">${escapeHtml(zn)} • ${pNfcs.length} NFC</span><button type="button" onclick="openPostReport('${escapeAttr(p.id)}')" class="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-[10px] font-bold transition">Detail Pos <i class="fa-solid fa-arrow-right text-[9px]"></i></button></td><td class="py-2.5 px-3 font-mono text-emerald-400 font-bold">${covered}/${pNfcs.length} (${pct}%)</td><td class="py-2.5 px-3">${detailHtml}</td><td class="py-2.5 px-3 font-mono whitespace-nowrap">${pValidCount} Valid • ${pLogs.length - pValidCount} Kendala</td><td class="py-2.5 px-3 text-slate-300">${escapeHtml(guards)}</td></tr>`;
    }).join('');
    const pctAll = totalNfcs ? Math.round((totalCovered / totalNfcs) * 100) : 0;
    const patrolChip = patrolCov.totalPatrolPoints > 0
      ? `<span class="text-slate-700" aria-hidden="true">·</span><span class="text-sky-300 font-mono tabular-nums">Patroli ${patrolCov.coveredUniqueCount}/${patrolCov.totalPatrolPoints} (${patrolCov.coveragePct}%)</span>`
      : '';
    $('lblMatrixSummaryBadges').innerHTML = `<span class="text-emerald-400 font-mono tabular-nums">Kelengkapan ${pctAll}%</span>${patrolChip}<span class="text-slate-700" aria-hidden="true">·</span><span class="text-slate-200 font-mono tabular-nums">${rep.validTaps} Tap Valid</span><span class="text-slate-700" aria-hidden="true">·</span><span class="${rep.untapped > 0 ? 'text-amber-400' : 'text-slate-400'} font-mono tabular-nums">${rep.untapped} Kendala</span>`;
  } else if (rep.mode === 'POST') {
    if (patrolCovBox) patrolCovBox.classList.add('hidden');
    const pObj = comp.posts.find(p => sameEntityId(p.id, rep.postId));
    const zNamePost = pObj?.zoneId ? (zoneNameById.get(toBytes32(pObj.zoneId)) || '-') : '-';
    const activePostNfcs = comp.nfcs.filter(n => sameEntityId(n.postId, rep.postId));
    const logsByNfc = new Map();
    const listedKeys = new Set(activePostNfcs.map(n => toBytes32(normalizeNfcUid(n.hash) || n.hash)));
    const extraArchivedNfcs = [];
    for (const l of rep.logs) {
      const nk = toBytes32(normalizeNfcUid(l.nfcHash) || l.nfcHash || l.nfcName || 'ARCHIVED');
      const arr = logsByNfc.get(nk);
      if (arr) arr.push(l); else logsByNfc.set(nk, [l]);
      if (!listedKeys.has(nk)) {
        listedKeys.add(nk);
        extraArchivedNfcs.push({
          hash: l.nfcHash || l.nfcName || 'ARCHIVED',
          name: l.nfcName || 'NFC Arsip',
          tagType: l.tagType,
          isPosko: l.isPosko,
          defaultTapNote: '-',
          isArchived: true
        });
      }
    }
    const postNfcs = [...activePostNfcs, ...extraArchivedNfcs];
    $('lblMatrixPostTitle').innerText = `Laporan Pos — ${pObj?.name || '-'} (${zNamePost}) · ${rep.rangeLabel}`;
    $('lblMatrixGuardsOnDuty').innerText = `Rincian jumlah dan waktu tap tiap titik NFC per shift · ${getTapTargetsSummaryText(comp)}`;
    $('matrixReportTableHead').innerHTML = `<tr><th class="py-2.5 px-3">Titik NFC</th><th class="py-2.5 px-3">Total Tap</th><th class="py-2.5 px-3">Waktu Tap per Shift &amp; Petugas</th><th class="py-2.5 px-3">Catatan Terakhir</th></tr>`;
    $('matrixReportTableBody').innerHTML = postNfcs.length === 0
      ? `<tr><td colspan="4" class="py-6 text-center text-slate-500">Belum ada titik NFC terdaftar pada pos <strong>${escapeHtml(pObj?.name || '-')}</strong>. Tambahkan melalui menu Wilayah &amp; Titik NFC.</td></tr>`
      : postNfcs.map(nfc => {
      const nLogs = logsByNfc.get(toBytes32(normalizeNfcUid(nfc.hash) || nfc.hash)) || [];
      let validCount = 0;
      for (const l of nLogs) if (l.status === 'TAPPED') validCount++;
      const latest = nLogs[0];
      const role = getNfcRole(nfc);
      const badge = nfc.isArchived
        ? '<span class="text-rose-400 text-[10px] font-semibold mr-1.5">Arsip ·</span>'
        : (role === 'PATROL_POSKO'
          ? '<span class="text-sky-400 text-[10px] font-semibold mr-1.5">Posko ·</span>'
          : (role === 'PATROL_POINT'
            ? '<span class="text-emerald-400 text-[10px] font-semibold mr-1.5">Patroli ·</span>'
            : (role === 'POST_MASTER'
              ? '<span class="text-amber-400 text-[10px] font-semibold mr-1.5">Induk ·</span>'
              : '<span class="text-slate-400 text-[10px] font-semibold mr-1.5">Cabang ·</span>')));
      const groups = buildNfcTimestampGroups(nLogs);
      const groupHtml = groups.length === 0
        ? '<span class="text-slate-500">Belum ada tap pada periode ini</span>'
        : `<div class="space-y-1.5">${groups.map(g => {
            const countLabel = `${g.validTimes.length}x Tap`;
            const chipCls = g.validTimes.length > 0 ? 'text-emerald-400' : 'text-amber-300';
            const timesChips = g.validTimes.map(t => `<span class="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 font-mono text-[10px] text-sky-300">${escapeHtml(t)}</span>`).join(' ');
            const manualTxt = g.manualTimes.length ? ` <span class="text-amber-300 font-mono text-[10px]">· ${g.manualTimes.length}x Manual (${escapeHtml(g.manualTimes.join(', '))})</span>` : '';
            return `<div class="p-2 rounded-lg bg-slate-900/70 border border-slate-800 space-y-1"><div class="flex flex-wrap items-center justify-between gap-1.5"><span class="text-[11px] font-semibold text-white">${escapeHtml(g.guardName)} <span class="text-slate-400 font-normal">· ${escapeHtml(g.shift)} · ${escapeHtml(g.dateKey)}</span></span><span class="${chipCls} font-mono text-[10px] font-bold">${escapeHtml(countLabel)}</span></div><div class="flex flex-wrap items-center gap-1">${timesChips || '<span class="text-[10px] text-slate-500">Tanpa tap fisik</span>'}${manualTxt}</div></div>`;
          }).join('')}</div>`;
      return `<tr class="hover:bg-slate-900/40 align-top"><td class="py-2.5 px-3">${badge}<strong class="text-white">${escapeHtml(nfc.name)}</strong><span class="block font-mono text-[10px] text-slate-400">${escapeHtml(nfc.hash)}</span></td><td class="py-2.5 px-3 font-mono text-emerald-400 font-bold whitespace-nowrap">${validCount}x</td><td class="py-2.5 px-3">${groupHtml}</td><td class="py-2.5 px-3 text-slate-300">${escapeHtml(latest ? latest.note : nfc.defaultTapNote)}</td></tr>`;
    }).join('');
    $('lblMatrixSummaryBadges').innerHTML = `<span class="text-slate-300 font-mono tabular-nums">${activePostNfcs.length} Titik NFC</span><span class="text-slate-700" aria-hidden="true">·</span><span class="text-emerald-400 font-mono tabular-nums">${rep.validTaps} Tap Valid</span><span class="text-slate-700" aria-hidden="true">·</span><span class="${rep.untapped > 0 ? 'text-amber-400' : 'text-slate-400'} font-mono tabular-nums">${rep.untapped} Kendala</span>`;
  } else {
    if (patrolCovBox) patrolCovBox.classList.add('hidden');
    const gObj = comp.guards.find(g => g.username.toLowerCase() === rep.guardUser);
    const chrono = [...rep.logs].sort((a, b) => `${a.dateKey} ${a.time}`.localeCompare(`${b.dateKey} ${b.time}`));
    const byDay = new Map();
    chrono.forEach(l => { const arr = byDay.get(l.dateKey) || []; arr.push(l); byDay.set(l.dateKey, arr); });
    $('lblMatrixPostTitle').innerText = `Laporan Petugas — ${gObj?.name || rep.guardUser} (${formatDutyTypeLabel(gObj?.dutyType)}) · ${rep.rangeLabel}`;
    $('lblMatrixGuardsOnDuty').innerText = `Ringkasan aktivitas harian dan target patroli (${patrolDailyTarget} titik/hari)`;
    $('matrixReportTableHead').innerHTML = `<tr><th class="py-2.5 px-3">Tanggal</th><th class="py-2.5 px-3">Peran &amp; Shift</th><th class="py-2.5 px-3">Ringkasan</th><th class="py-2.5 px-3">Titik NFC &amp; Waktu Tap</th><th class="py-2.5 px-3">Valid / Kendala</th></tr>`;
    const todayStr = getCompanyLocalParts(comp).dateKey;
    $('matrixReportTableBody').innerHTML = byDay.size === 0
      ? `<tr><td colspan="5" class="py-4 text-center text-slate-500">Belum ada aktivitas petugas pada rentang tanggal ini.</td></tr>`
      : Array.from(byDay.entries()).reverse().map(([dKey, dLogs]) => {
          const trail = [];
          dLogs.forEach(l => { if (l.status === 'TAPPED' && !l.isPosko && trail[trail.length - 1] !== l.postName) trail.push(l.postName); });
          const roles = Array.from(new Set(dLogs.map(l => l.dutyType))).join(' → ');
          const shifts = Array.from(new Set(dLogs.map(l => l.shift))).join(', ');
          const hasPatrol = dLogs.some(l => l.dutyType === 'Patroli');
          const hasStatic = dLogs.some(l => l.dutyType === 'Statis');
          const validLogs = dLogs.filter(l => l.status === 'TAPPED');
          const untappedLogs = dLogs.filter(l => l.status !== 'TAPPED');

          const perNfcMap = new Map();
          dLogs.forEach(l => {
            if (l.isPosko) return;
            const k = `${l.postName}|${l.nfcHash}`;
            if (!perNfcMap.has(k)) {
              perNfcMap.set(k, { postName: l.postName, nfcName: l.nfcName, dutyType: l.dutyType, shift: l.shift, validTimes: [], manualCount: 0 });
            }
            const entry = perNfcMap.get(k);
            if (l.status === 'TAPPED') entry.validTimes.push(formatShortTime(l.time));
            else entry.manualCount++;
          });
          const perNfcEntries = Array.from(perNfcMap.values());

          let poskoTargetCell = '';
          if (hasPatrol) {
            const dep = dLogs.find(l => Number(l.tapIntent) === 2) || dLogs.find(l => l.isPosko && Number(l.tapIntent) !== 3 && l.status === 'TAPPED');
            const ret = [...dLogs].reverse().find(l => Number(l.tapIntent) === 3);
            const depTxt = dep && dep.status === 'TAPPED' ? `<span class="text-emerald-300">Brkt: ${escapeHtml(formatShortTime(dep.time))}</span>` : `<span class="text-amber-300">Brkt: Manual</span>`;
            const retTxt = ret ? (ret.status === 'TAPPED' ? `<span class="text-sky-300">Plg: ${escapeHtml(formatShortTime(ret.time))}</span>` : `<span class="text-amber-300">Plg: Manual</span>`) : (dKey < todayStr ? `<span class="text-amber-300">Plg: Manual</span>` : `<span class="text-slate-400">Plg: Aktif</span>`);
            const uniquePatrolPts = new Set(validLogs.filter(l => l.dutyType === 'Patroli' && !l.isPosko).map(l => l.nfcHash)).size;
            const pMet = uniquePatrolPts >= patrolDailyTarget;
            poskoTargetCell += `<div class="font-mono text-[10px] space-y-0.5"><div>${depTxt} • ${retTxt}</div><div><span class="px-1.5 py-0.5 rounded ${pMet ? 'bg-emerald-500/20 text-emerald-300' : 'bg-sky-500/20 text-sky-300'} font-bold">${uniquePatrolPts}/${patrolDailyTarget} Titik</span></div></div>`;
          }
          if (hasStatic) {
            const staticValidCount = validLogs.filter(l => l.dutyType === 'Statis').length;
            const staticUniqueNfcs = new Set(validLogs.filter(l => l.dutyType === 'Statis').map(l => l.nfcHash)).size;
            poskoTargetCell += `<div class="font-mono text-[10px] ${hasPatrol ? 'mt-1 pt-1 border-t border-slate-800' : ''}"><span class="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">${staticValidCount} Tap (${staticUniqueNfcs} NFC)</span></div>`;
          }
          if (!poskoTargetCell) poskoTargetCell = '<span class="text-slate-500">-</span>';

          const renderNfcEntry = e => {
            return `<div class="text-[11px]"><span class="text-amber-300 font-semibold">[${escapeHtml(e.postName)}]</span> <span class="text-white font-semibold">${escapeHtml(e.nfcName)}</span> <span class="font-mono text-emerald-400 font-bold">(${e.validTimes.length}x)</span>: <span class="font-mono text-sky-300">${escapeHtml(e.validTimes.join(', ') || '-')}</span></div>`;
          };
          let detailCol = '';
          if (perNfcEntries.length === 0) {
            detailCol = `<span class="text-slate-400">${escapeHtml(trail.join(' -> ') || '-')}</span>`;
          } else if (perNfcEntries.length <= 5) {
            detailCol = `<div class="space-y-0.5">${perNfcEntries.map(renderNfcEntry).join('')}</div>`;
          } else {
            const routeLine = `<div class="text-[11px] font-semibold text-amber-300 mb-1">${escapeHtml(trail.join(' -> ') || '-')}</div>`;
            const preview = perNfcEntries.slice(0, 3).map(renderNfcEntry).join('');
            detailCol = `${routeLine}<div class="space-y-0.5">${preview}</div><details class="mt-1 text-[10px]"><summary class="cursor-pointer text-sky-400 font-semibold">Lihat semua rincian jam tap (${perNfcEntries.length} titik)</summary><div class="mt-1 space-y-0.5 max-h-40 overflow-y-auto">${perNfcEntries.slice(3).map(renderNfcEntry).join('')}</div></details>`;
          }

          const hasRot = dLogs.some(l => l.isRotation);
          const rotBadge = hasRot ? ' <span class="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[9px] font-bold">★ GANTI TUGAS</span>' : '';
          return `<tr class="hover:bg-slate-900/40 align-top"><td class="py-2.5 px-3 font-mono font-bold text-white whitespace-nowrap">${escapeHtml(dKey)}</td><td class="py-2.5 px-3"><span class="font-semibold text-emerald-300">${escapeHtml(roles)}${rotBadge}</span><span class="block text-[10px] text-slate-400">${escapeHtml(shifts)}</span></td><td class="py-2.5 px-3">${poskoTargetCell}</td><td class="py-2.5 px-3">${detailCol}</td><td class="py-2.5 px-3 font-mono text-sky-300 whitespace-nowrap">${validLogs.length} Tap • ${untappedLogs.length} Kendala</td></tr>`;
        }).join('');
    $('lblMatrixSummaryBadges').innerHTML = `<span class="text-emerald-400 font-mono tabular-nums">${rep.validTaps} Tap Valid</span><span class="text-slate-700" aria-hidden="true">·</span><span class="${rep.untapped > 0 ? 'text-amber-400' : 'text-slate-400'} font-mono tabular-nums">${rep.untapped} Kendala</span>`;
  }

  renderReportActivityLogTable(rep);
}

// --- EDIT WILAYAH (V5.0) ---
function adminEditZone(zoneId) {
  const z = db.companies[db.activeAdminCompanyId]?.zones.find(x => x.id === zoneId);
  if (!z) return;
  editingZoneTargetId = zoneId;
  $('inputEditZoneNameValue').value = z.name;
  $('modalEditZone').classList.remove('hidden');
}
function closeEditZoneModal() { editingZoneTargetId = null; $('modalEditZone').classList.add('hidden'); }
async function saveEditedZoneName() {
  const comp = db.companies[db.activeAdminCompanyId];
  const z = comp?.zones.find(x => x.id === editingZoneTargetId);
  const val = $('inputEditZoneNameValue').value.trim();
  if (!z || !val) return showToast("Nama Kosong", "Nama Wilayah wajib diisi.", "warning");
  if (utf8ByteLength(val) > 128) return showToast("Terlalu Panjang", "Nama Wilayah maksimal 128 byte.", "warning");
  const txHash = await trySendOnChainTx("editZoneName", [toBytes32(z.id), val], "0", `Edit Nama Wilayah menjadi "${val}"`);
  if (txHash) {
    z.name = val;
    closeEditZoneModal(); saveStateToStorage(); initAdminPanel();
    showToast("Wilayah Diperbarui", `Nama wilayah diubah menjadi "${val}" di blockchain.`, "success", txHash);
  }
}

// --- EDIT POS (V5.0) ---
function adminEditPost(postId) {
  const p = db.companies[db.activeAdminCompanyId]?.posts.find(x => x.id === postId);
  if (!p) return;
  editingPostTargetId = postId;
  $('inputEditPostNameValue').value = p.name;
  $('modalEditPost').classList.remove('hidden');
}
function closeEditPostModal() { editingPostTargetId = null; $('modalEditPost').classList.add('hidden'); }
async function saveEditedPostName() {
  const comp = db.companies[db.activeAdminCompanyId];
  const p = comp?.posts.find(x => x.id === editingPostTargetId);
  const val = $('inputEditPostNameValue').value.trim();
  if (!p || !val) return showToast("Nama Kosong", "Nama Pos wajib diisi.", "warning");
  if (new TextEncoder().encode(val).length > 128) return showToast("Terlalu Panjang", "Nama Pos maksimal 128 byte.", "warning");
  const txHash = await trySendOnChainTx("editPostName", [toBytes32(p.id), val], "0", `Edit Nama Pos menjadi "${val}"`);
  if (txHash) {
    p.name = val;
    closeEditPostModal(); saveStateToStorage(); initAdminPanel();
    showToast("Pos Diperbarui", `Nama pos diubah menjadi "${val}" di blockchain.`, "success", txHash);
  }
}

// --- EDIT KETERANGAN NFC ---
function adminEditNfcDefaultNote(hash) {
  const nfc = db.companies[db.activeAdminCompanyId]?.nfcs.find(n => n.hash === hash);
  if (!nfc) return;
  editingNfcTargetHash = hash;
  $('lblEditNfcTarget').innerText = `${nfc.name} (${nfc.hash})`;
  $('inputEditNfcNoteValue').value = nfc.defaultTapNote;
  $('modalEditNfcNote').classList.remove('hidden');
}
function closeEditNfcModal() { editingNfcTargetHash = null; $('modalEditNfcNote').classList.add('hidden'); }
async function saveEditedNfcNote() {
  const comp = db.companies[db.activeAdminCompanyId];
  const nfc = comp?.nfcs.find(n => n.hash === editingNfcTargetHash);
  const val = $('inputEditNfcNoteValue').value.trim();
  if (!nfc || !val) return;
  if (new TextEncoder().encode(val).length > 256) return showToast("Terlalu Panjang", "Keterangan NFC maksimal 256 byte.", "warning");
  const txHash = await trySendOnChainTx("editNfcDefaultNote", [toBytes32(nfc.hash), val], "0", `Edit Keterangan NFC ${nfc.name}`);
  if (txHash) {
    nfc.defaultTapNote = val;
    const todayKey = getCompanyLocalParts(comp).dateKey;
    const normTarget = normalizeNfcUid(nfc.hash), bytesTarget = toBytes32(nfc.hash);
    if (nfc.dailyRecords[todayKey]?.status === "TAPPED") nfc.dailyRecords[todayKey].note = val;
    for (const h of comp.allHistoryLogs) {
      if (h.dateKey === todayKey && h.status === "TAPPED" && (normalizeNfcUid(h.nfcHash) === normTarget || String(h.nfcHash).toLowerCase() === bytesTarget)) h.note = val;
    }
    closeEditNfcModal(); saveStateToStorage(); initAdminPanel();
    showToast("Keterangan Diperbarui", `Keterangan resmi untuk ${nfc.name} disimpan di blockchain.`, "success", txHash);
  }
}

const expandedHierarchyAction = { zone: null, post: null, nfc: null };
function toggleHierarchyItemActions(type, id) {
  expandedHierarchyAction[type] = expandedHierarchyAction[type] === id ? null : id;
  const comp = db.companies[db.activeAdminCompanyId];
  if (!comp) return;
  const scrollSnapshot = {
    z: $('listZonesContainer')?.scrollTop || 0,
    p: $('listPostsContainer')?.scrollTop || 0,
    n: $('listNfcsContainer')?.scrollTop || 0
  };
  renderHierarchyColumns(comp);
  if ($('listZonesContainer')) $('listZonesContainer').scrollTop = scrollSnapshot.z;
  if ($('listPostsContainer')) $('listPostsContainer').scrollTop = scrollSnapshot.p;
  if ($('listNfcsContainer')) $('listNfcsContainer').scrollTop = scrollSnapshot.n;
}

function selectAdminZone(zoneId) {
  db.activeAdminSelectedZoneId = zoneId;
  expandedHierarchyAction.post = null;
  expandedHierarchyAction.nfc = null;
  const comp = db.companies[db.activeAdminCompanyId];
  if (comp) renderHierarchyColumns(comp);
}
function selectAdminPost(postId) {
  db.activeAdminSelectedPostId = postId;
  expandedHierarchyAction.nfc = null;
  const comp = db.companies[db.activeAdminCompanyId];
  if (comp) renderHierarchyColumns(comp);
}

function renderHierarchyColumns(comp) {
  if (!comp.zones.some(z => z.id === db.activeAdminSelectedZoneId)) db.activeAdminSelectedZoneId = comp.zones[0]?.id || null;
  if (!comp.zones.some(z => z.id === expandedHierarchyAction.zone)) expandedHierarchyAction.zone = null;
  $('lblSelectedZoneName').innerText = comp.zones.find(z => z.id === db.activeAdminSelectedZoneId)?.name || "(Pilih/Buat Wilayah)";
  $('listZonesContainer').innerHTML = comp.zones.length === 0
    ? `<div class="p-3 rounded-xl bg-slate-900/50 border border-slate-800 text-xs text-slate-400">Belum ada wilayah.</div>`
    : comp.zones.map(z => {
      const pCount = comp.posts.filter(p => p.zoneId === z.id).length;
      const sel = z.id === db.activeAdminSelectedZoneId;
      const isOpen = expandedHierarchyAction.zone === z.id;
      return `<div onclick="selectAdminZone('${escapeAttr(z.id)}')" class="p-3 rounded-xl border cursor-pointer transition ${sel ? 'bg-emerald-500/15 border-shido-500' : 'bg-slate-900 border-slate-800 hover:border-slate-700'}"><div class="flex justify-between items-center gap-2"><div class="min-w-0"><p class="text-xs font-bold text-white truncate">${escapeHtml(z.name)}</p><span class="text-[11px] text-slate-400">${pCount} Pos</span></div><button type="button" onclick="event.stopPropagation(); toggleHierarchyItemActions('zone', '${escapeAttr(z.id)}')" aria-expanded="${isOpen ? 'true' : 'false'}" title="${isOpen ? 'Sembunyikan opsi' : 'Tampilkan opsi edit & hapus'}" class="w-7 h-7 rounded-lg bg-slate-950/70 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white flex items-center justify-center transition shrink-0"><i class="fa-solid fa-chevron-down text-[10px] transition-transform duration-200 ${isOpen ? 'rotate-180 text-white' : ''}"></i></button></div>${isOpen ? `<div onclick="event.stopPropagation()" class="ivg-action-tray mt-2.5 pt-2.5 border-t border-slate-800/80 flex flex-wrap items-center justify-end gap-1.5"><button type="button" onclick="adminEditZone('${escapeAttr(z.id)}')" class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-medium text-slate-200 transition"><i class="fa-solid fa-pen text-[10px] text-emerald-400"></i>Edit Nama</button><button type="button" onclick="adminDeleteZone('${escapeAttr(z.id)}')" class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-[11px] font-medium text-rose-300 transition"><i class="fa-solid fa-trash text-[10px]"></i>Hapus</button></div>` : ''}</div>`;
    }).join('');

  const zonePosts = comp.posts.filter(p => p.zoneId === db.activeAdminSelectedZoneId);
  if (!zonePosts.some(p => p.id === db.activeAdminSelectedPostId)) db.activeAdminSelectedPostId = zonePosts[0]?.id || null;
  if (!zonePosts.some(p => p.id === expandedHierarchyAction.post)) expandedHierarchyAction.post = null;
  $('lblSelectedPostName').innerText = comp.posts.find(p => p.id === db.activeAdminSelectedPostId)?.name || "(Pilih/Buat Pos)";
  $('listPostsContainer').innerHTML = zonePosts.length === 0
    ? `<div class="p-3 rounded-xl bg-slate-900/50 border border-slate-800 text-xs text-slate-400">Belum ada pos di wilayah ini.</div>`
    : zonePosts.map(p => {
      const nCount = comp.nfcs.filter(n => n.postId === p.id).length;
      const sel = p.id === db.activeAdminSelectedPostId;
      const isOpen = expandedHierarchyAction.post === p.id;
      return `<div onclick="selectAdminPost('${escapeAttr(p.id)}')" class="p-3 rounded-xl border cursor-pointer transition ${sel ? 'bg-amber-500/15 border-amber-400' : 'bg-slate-900 border-slate-800 hover:border-slate-700'}"><div class="flex justify-between items-center gap-2"><div class="min-w-0"><p class="text-xs font-bold text-white truncate">${escapeHtml(p.name)}</p><span class="text-[11px] text-amber-300">${nCount} NFC</span></div><button type="button" onclick="event.stopPropagation(); toggleHierarchyItemActions('post', '${escapeAttr(p.id)}')" aria-expanded="${isOpen ? 'true' : 'false'}" title="${isOpen ? 'Sembunyikan opsi' : 'Tampilkan opsi edit & hapus'}" class="w-7 h-7 rounded-lg bg-slate-950/70 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white flex items-center justify-center transition shrink-0"><i class="fa-solid fa-chevron-down text-[10px] transition-transform duration-200 ${isOpen ? 'rotate-180 text-white' : ''}"></i></button></div>${isOpen ? `<div onclick="event.stopPropagation()" class="ivg-action-tray mt-2.5 pt-2.5 border-t border-slate-800/80 flex flex-wrap items-center justify-end gap-1.5"><button type="button" onclick="adminEditPost('${escapeAttr(p.id)}')" class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-medium text-slate-200 transition"><i class="fa-solid fa-pen text-[10px] text-amber-400"></i>Edit Nama</button><button type="button" onclick="adminDeletePost('${escapeAttr(p.id)}')" class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-[11px] font-medium text-rose-300 transition"><i class="fa-solid fa-trash text-[10px]"></i>Hapus</button></div>` : ''}</div>`;
    }).join('');

  const postNfcs = comp.nfcs.filter(n => n.postId === db.activeAdminSelectedPostId);
  if (!postNfcs.some(n => n.hash === expandedHierarchyAction.nfc)) expandedHierarchyAction.nfc = null;
  $('listNfcsContainer').innerHTML = postNfcs.length === 0
    ? `<div class="p-3 rounded-xl bg-slate-900/50 border border-slate-800 text-xs text-slate-400">Belum ada titik NFC di pos ini.</div>`
    : postNfcs.map(n => {
        const role = getNfcRole(n);
        const isOpen = expandedHierarchyAction.nfc === n.hash;
        const borderCls = role === 'PATROL_POSKO' ? 'border-sky-500/40' : (role === 'PATROL_POINT' ? 'border-emerald-500/40' : (role === 'POST_MASTER' ? 'border-amber-500/40' : 'border-slate-800'));
        const badgeCls = role === 'PATROL_POSKO' ? 'text-sky-400' : (role === 'PATROL_POINT' ? 'text-emerald-400' : (role === 'POST_MASTER' ? 'text-amber-400' : 'text-slate-400'));
        const badgeText = role === 'PATROL_POSKO'
          ? 'Posko Patroli'
          : (role === 'PATROL_POINT'
            ? 'Titik Patroli'
            : (role === 'POST_MASTER'
              ? 'Induk Pos'
              : 'Cabang Pos'));
        return `<div class="p-3 rounded-xl bg-slate-900 border ${borderCls} transition overflow-hidden"><div class="flex justify-between items-start gap-2"><div class="min-w-0 flex-1"><span class="text-xs font-semibold text-white block truncate">${escapeHtml(n.name)}</span><div class="text-[11px] mt-0.5 flex flex-wrap items-center gap-x-1"><span class="font-medium ${badgeCls} shrink-0">${badgeText}</span><span class="text-slate-600">·</span><span class="font-mono text-slate-400 truncate max-w-full" title="${escapeAttr(n.hash)}">${escapeHtml(n.hash)}</span></div><p class="text-[11px] text-slate-400 mt-1 break-words">Catatan: ${escapeHtml(n.defaultTapNote)}</p></div><button type="button" onclick="toggleHierarchyItemActions('nfc', '${escapeAttr(n.hash)}')" aria-expanded="${isOpen ? 'true' : 'false'}" title="${isOpen ? 'Sembunyikan opsi' : 'Tampilkan opsi kelola NFC'}" class="w-7 h-7 rounded-lg bg-slate-950/70 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white flex items-center justify-center transition shrink-0"><i class="fa-solid fa-chevron-down text-[10px] transition-transform duration-200 ${isOpen ? 'rotate-180 text-white' : ''}"></i></button></div>${isOpen ? `<div class="ivg-action-tray mt-2.5 pt-2.5 border-t border-slate-800/80 flex flex-wrap items-center justify-end gap-1.5"><button type="button" onclick="adminCycleNfcTagType('${escapeAttr(n.hash)}')" class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-medium text-slate-200 transition"><i class="fa-solid fa-repeat text-[10px] text-sky-400"></i>Ubah Jenis</button><button type="button" onclick="adminEditNfcDefaultNote('${escapeAttr(n.hash)}')" class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-medium text-slate-200 transition"><i class="fa-solid fa-pen text-[10px] text-emerald-400"></i>Edit Catatan</button><button type="button" onclick="adminDeleteNfc('${escapeAttr(n.hash)}')" class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-[11px] font-medium text-rose-300 transition"><i class="fa-solid fa-trash text-[10px]"></i>Hapus</button></div>` : ''}</div>`;
      }).join('');
}

async function adminAddZone() {
  const comp = db.companies[db.activeAdminCompanyId];
  const name = $('inputNewZone').value.trim();
  if (!comp || !name) return showToast("Nama Wilayah Kosong", "Ketik nama Wilayah baru terlebih dahulu!", "warning");
  if (utf8ByteLength(name) > 128) return showToast("Terlalu Panjang", "Nama Wilayah maksimal 128 byte.", "warning");
  const id = `zone_${Date.now()}`;
  const txHash = await trySendOnChainTx("saveZone", [toBytes32(id), name, true], "0", `Tambah Wilayah ${name}`);
  if (txHash) {
    comp.zones.push({ id, name }); $('inputNewZone').value = ''; db.activeAdminSelectedZoneId = id;
    saveStateToStorage(); initAdminPanel();
    showToast("Wilayah Ditambahkan", `Wilayah "${name}" berhasil dibuat on-chain.`, "success", txHash);
  }
}
async function adminDeleteZone(id) {
  const c = db.companies[db.activeAdminCompanyId]; if (!c) return;
  const txHash = await trySendOnChainTx("saveZone", [toBytes32(id), "", false], "0", `Nonaktifkan Wilayah ${id}`);
  if (txHash) {
    c.zones = c.zones.filter(z => z.id !== id); c.posts = c.posts.filter(p => p.zoneId !== id); c.nfcs = c.nfcs.filter(n => n.zoneId !== id);
    saveStateToStorage(); initAdminPanel();
    showToast("Wilayah Dihapus", "Wilayah telah dinonaktifkan di blockchain.", "info", txHash);
  }
}
async function adminAddPost() {
  const comp = db.companies[db.activeAdminCompanyId];
  const name = $('inputNewPost').value.trim(), zoneId = db.activeAdminSelectedZoneId;
  if (!comp || !name) return showToast("Nama Pos Kosong", "Ketik nama Pos baru terlebih dahulu!", "warning");
  if (utf8ByteLength(name) > 128) return showToast("Terlalu Panjang", "Nama Pos maksimal 128 byte.", "warning");
  if (!zoneId || !comp.zones.some(z => z.id === zoneId)) return showToast("Buat Wilayah Dulu", "Tambahkan dan pilih Wilayah Operasi terlebih dahulu.", "warning");
  const id = `post_${Date.now()}`;
  const txHash = await trySendOnChainTx("savePost", [toBytes32(zoneId), toBytes32(id), name, true], "0", `Tambah Pos ${name}`);
  if (txHash) {
    comp.posts.push({ id, zoneId, name }); $('inputNewPost').value = ''; db.activeAdminSelectedPostId = id;
    saveStateToStorage(); initAdminPanel();
    showToast("Pos Ditambahkan", `Pos "${name}" berhasil dibuat on-chain.`, "success", txHash);
  }
}
async function adminDeletePost(id) {
  const c = db.companies[db.activeAdminCompanyId], p = c?.posts.find(x => x.id === id); if (!p) return;
  const txHash = await trySendOnChainTx("savePost", [toBytes32(p.zoneId), toBytes32(id), "", false], "0", `Nonaktifkan Pos ${p.name}`);
  if (txHash) {
    c.posts = c.posts.filter(x => x.id !== id); c.nfcs = c.nfcs.filter(n => n.postId !== id);
    saveStateToStorage(); initAdminPanel();
    showToast("Pos Dihapus", `Pos "${p.name}" telah dinonaktifkan di blockchain.`, "info", txHash);
  }
}
function parseNfcRoleSelection(val) {
  if (val === 'SUB' || val === '0') return { tagType: 0, isPosko: false };
  if (val === 'PATROL_POINT') return { tagType: 2, isPosko: false };
  if (val === 'PATROL_POSKO' || val === '2') return { tagType: 2, isPosko: true };
  return { tagType: 1, isPosko: false };
}
async function adminAddNfc() {
  const c = db.companies[db.activeAdminCompanyId], name = $('inputNewNfcName').value.trim();
  const zoneId = db.activeAdminSelectedZoneId, postId = db.activeAdminSelectedPostId;
  if (!c || !name) return showToast("Nama NFC Kosong", "Isi nama titik NFC terlebih dahulu!", "warning");
  if (!zoneId || !postId || !c.posts.some(p => p.id === postId && p.zoneId === zoneId)) return showToast("Pilih Wilayah & Pos", "Pastikan Wilayah dan Pos sudah dipilih.", "warning");
  const hash = normalizeNfcUid($('inputNewNfcUid').value) || `${c.id}_NFC_${c.nfcs.length + 1}_${Date.now().toString().slice(-4)}`;
  const { tagType, isPosko } = parseNfcRoleSelection($('inputNewNfcType')?.value || 'POST_MASTER');
  const zName = c.zones.find(z => z.id === zoneId)?.name || "Wilayah", pName = c.posts.find(p => p.id === postId)?.name || "Pos";
  const defNote = $('inputNewNfcDefaultNote').value.trim() || `${zName}, ${pName}, ${name} Aman Baik`;
  // Jangan tulis UID mentah chip NFC secara plaintext ke metadata on-chain (kontrak sudah memetakan via toBytes32(hash))
  const metaJson = tagType === 2 ? JSON.stringify({ name, isPosko }) : JSON.stringify({ name });
  if (utf8ByteLength(metaJson) > 256) return showToast("Nama NFC Terlalu Panjang", "Metadata NFC melebihi batas 256 byte kontrak. Persingkat nama NFC.", "warning");
  if (utf8ByteLength(defNote) > 256) return showToast("Keterangan NFC Terlalu Panjang", "Keterangan default NFC maksimal 256 byte.", "warning");
  const roleLabel = formatTagTypeLabel(tagType, isPosko);
  const txHash = await trySendOnChainTx("saveNFCPoint", [toBytes32(zoneId), toBytes32(postId), toBytes32(hash), metaJson, defNote, tagType, true], "0", `Tambah NFC ${name} (${roleLabel})`);
  if (txHash) {
    c.nfcs.push({ hash, zoneId, postId, name, defaultTapNote: defNote, tagType, isPosko, dailyRecords: {} });
    ['inputNewNfcName', 'inputNewNfcUid', 'inputNewNfcDefaultNote'].forEach(id => $(id).value = '');
    saveStateToStorage(); initAdminPanel();
    showToast("Titik NFC Ditambahkan", `Titik ${name} (${roleLabel}) berhasil ditambahkan on-chain.`, "success", txHash);
  }
}
async function adminCycleNfcTagType(hash) {
  const c = db.companies[db.activeAdminCompanyId], n = c?.nfcs.find(x => x.hash === hash); if (!n) return;
  const curRole = getNfcRole(n);
  const nextMap = {
    POST_MASTER: { tagType: 0, isPosko: false },
    SUB: { tagType: 2, isPosko: false },
    PATROL_POINT: { tagType: 2, isPosko: true },
    PATROL_POSKO: { tagType: 1, isPosko: false }
  };
  const next = nextMap[curRole] || { tagType: 1, isPosko: false };
  const metaJson = next.tagType === 2
    ? JSON.stringify({ name: n.name, isPosko: next.isPosko })
    : JSON.stringify({ name: n.name });
  const defNote = truncateUtf8Bytes(n.defaultTapNote || `${n.name} Aman Baik`, 256);
  if (utf8ByteLength(metaJson) > 256) return showToast("Metadata NFC Terlalu Panjang", "Nama NFC melebihi batas 256 byte kontrak.", "warning");
  const nextLabel = formatTagTypeLabel(next.tagType, next.isPosko);
  const txHash = await trySendOnChainTx(
    "saveNFCPoint",
    [toBytes32(n.zoneId), toBytes32(n.postId), toBytes32(hash), metaJson, defNote, next.tagType, true],
    "0",
    `Ubah ${n.name} menjadi ${nextLabel}`
  );
  if (txHash) {
    n.tagType = next.tagType;
    n.isPosko = next.isPosko;
    saveStateToStorage(); initAdminPanel();
    showToast("Jenis Titik NFC Diubah", `${n.name} kini bertipe ${nextLabel}.`, "success", txHash);
  }
}
async function adminDeleteNfc(hash) {
  const c = db.companies[db.activeAdminCompanyId], n = c?.nfcs.find(x => x.hash === hash); if (!n) return;
  const txHash = await trySendOnChainTx("saveNFCPoint", [toBytes32(n.zoneId), toBytes32(n.postId), toBytes32(hash), "", "", 0, false], "0", `Nonaktifkan NFC ${hash}`);
  if (txHash) {
    c.nfcs = c.nfcs.filter(x => x.hash !== hash);
    saveStateToStorage(); initAdminPanel();
    showToast("NFC Dihapus", `Titik NFC ${n.name} telah dinonaktifkan di blockchain.`, "info", txHash);
  }
}

function renderAdminGuards(comp) {
  $('adminGuardsTableBody').innerHTML = comp.guards.length === 0
    ? `<tr><td colspan="4" class="py-6 text-center text-slate-500">Belum ada petugas terdaftar. Tambahkan petugas melalui formulir di samping.</td></tr>`
    : comp.guards.map(g => {
    const dt = Number(g.dutyType || 0);
    const dutyLabel = dt === 2
      ? `<span class="text-sky-400 font-medium">Patroli</span>`
      : (dt === 1
        ? `<span class="text-amber-300 font-medium">Statis</span>`
        : `<span class="text-slate-400">Belum Mulai</span>`);
    const addr = g.stealthAddress || "Belum sinkron";
    const balDomId = `guardBal_${String(g.username || '').replace(/[^a-zA-Z0-9_-]/g, '_')}`;
    const copyBtn = addr.startsWith('0x') ? `<button onclick="copyStealthAddr('${escapeAttr(addr)}')" class="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-[10px]" title="Salin alamat lengkap"><i class="fa-regular fa-copy"></i></button>` : '';
    const balPill = addr.startsWith('0x') ? `<div id="${balDomId}" class="mt-1 text-[11px] font-mono tabular-nums text-slate-400">Saldo: memuat...</div>` : '';
    return `<tr class="hover:bg-slate-900/40 align-top"><td class="py-2.5 px-3"><span class="font-semibold text-white block">${escapeHtml(g.name)}</span><div class="text-[11px] text-slate-400 mt-0.5"><span class="font-mono text-emerald-400">${escapeHtml(g.username)}</span> · ${dutyLabel}</div></td><td class="py-2.5 px-3 font-mono text-slate-300 text-[11px]"><div class="flex items-center gap-1.5 flex-wrap"><span>${escapeHtml(addr.slice(0, 8))}...${escapeHtml(addr.slice(-4))}</span>${copyBtn}</div>${balPill}</td><td class="py-2.5 px-3"><span class="text-xs text-slate-200 block">${escapeHtml(getGuardScopeSummary(comp, g))}</span></td><td class="py-2.5 px-3 text-right space-y-1.5"><button onclick="adminToggleGuardDutyType('${escapeAttr(g.username)}')" class="block ml-auto px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-emerald-300 hover:bg-slate-700 text-[11px] font-semibold whitespace-nowrap transition">${dt === 2 ? 'Ubah ke Statis' : 'Ubah ke Patroli'}</button><div class="space-x-2.5 text-[11px]"><button onclick="adminTopUpGuardFloat('${escapeAttr(g.username)}')" class="text-sky-400 hover:text-sky-300 font-semibold">Isi Saldo</button><button onclick="adminDeleteGuard('${escapeAttr(g.username)}')" class="text-rose-400 hover:text-rose-300 font-semibold">Hapus</button></div></td></tr>`;
  }).join('');
  refreshAdminGuardBalances(comp);
}
async function refreshAdminGuardBalances(comp, force = false) {
  if (!comp?.guards?.length) return;
  // Hemat RPC: hanya cek saldo Shadow Wallet saat Tab 3 (Sekuriti) sedang dibuka
  const tab3Visible = $('adminContentGuards') && !$('adminContentGuards').classList.contains('hidden');
  if (!force && !tab3Visible) return;
  try {
    const prov = browserProvider || await ensureWorkingRpcProvider(false);
    const targetFloat = Number(comp.initialGuardFloat || 150);
    const now = Date.now();
    await runBatched(comp.guards.filter(g => g.stealthAddress?.startsWith('0x')), 5, async g => {
      const balDomId = `guardBal_${String(g.username || '').replace(/[^a-zA-Z0-9_-]/g, '_')}`;
      const el = $(balDomId);
      if (!el) return;
      const addrKey = g.stealthAddress.toLowerCase();
      const cached = guardBalanceCache.get(addrKey);
      try {
        let shido;
        if (!force && cached && (now - cached.at) < GUARD_BAL_CACHE_TTL_MS) {
          shido = cached.shido;
        } else {
          const wei = await prov.getBalance(g.stealthAddress);
          shido = Number(ethers.formatEther(wei));
          guardBalanceCache.set(addrKey, { shido, at: Date.now() });
        }
        const low = shido < Math.max(40, targetFloat * 0.5);
        el.className = `mt-1 text-[10px] font-mono ${low ? 'text-rose-400 font-bold' : 'text-emerald-400'}`;
        el.innerText = `Saldo: ${shido.toFixed(2)} SHIDO${low ? ' (Perlu Top-Up)' : ''}`;
      } catch (_) {
        el.innerText = 'Saldo: -';
      }
    });
  } catch (_) {}
}
async function adminAddGuard() {
  const comp = db.companies[db.activeAdminCompanyId];
  const name = $('admGuardName').value.trim(), username = $('admGuardUser').value.trim().toLowerCase(), pass = $('admGuardPass').value.trim();
  if (!comp || !name || !username || !pass) return showToast("Data Belum Lengkap", "Nama, Username, dan Password wajib diisi!", "warning");
  const dutyType = Number($('admGuardDutyType').value || 0);
  const stealth = deriveStealthWallet(comp.id, username, pass);
  const safeProfile = JSON.stringify({ name, username, compId: comp.id });
  if (utf8ByteLength(safeProfile) > 256) return showToast("Profil Terlalu Panjang", "Nama/username sekuriti melebihi batas 256 byte kontrak.", "warning");
  const txHash = await trySendOnChainTx("saveGuard", [toBytes32(username), stealth.address, safeProfile, dutyType, true], "0", `Simpan Sekuriti ${name} (${formatDutyTypeLabel(dutyType)})`);
  if (txHash) {
    const rec = { username, name, dutyType, currentZoneId: "", currentPostId: "", dutyUpdatedAt: Math.floor(Date.now() / 1000), stealthAddress: stealth.address };
    const i = comp.guards.findIndex(g => g.username === username);
    i >= 0 ? (comp.guards[i] = rec) : comp.guards.push(rec);
    guardBalanceCache.delete(stealth.address.toLowerCase());
    ['admGuardName', 'admGuardUser', 'admGuardPass'].forEach(id => $(id).value = '');
    if (browserProvider && comp.adminWallet) {
      try {
        const { cData } = await fetchCompanyHeaderCompat(browserProvider, comp.adminWallet);
        if (cData?.isRegistered) comp.gasTank = Number(ethers.formatEther(cData.gasTankBalance));
      } catch (_) {}
    }
    saveStateToStorage(); initAdminPanel();
    showToast("Sekuriti Terdaftar", `${name} (${username}) siap memulai rotasi via Titik Induk di hari pertama.`, "success", txHash);
  }
}
async function adminToggleGuardDutyType(username) {
  const comp = db.companies[db.activeAdminCompanyId];
  const g = comp?.guards.find(x => x.username === username);
  if (!comp || !g) return;
  const nextDuty = Number(g.dutyType || 0) === 2 ? 1 : 2;
  const txHash = await trySendOnChainTx("setGuardDutyType", [toBytes32(g.username), nextDuty], "0", `Ubah Peran ${g.name} menjadi ${formatDutyTypeLabel(nextDuty)}`);
  if (txHash) {
    g.dutyType = nextDuty;
    g.currentZoneId = "";
    g.currentPostId = "";
    g.dutyUpdatedAt = Math.floor(Date.now() / 1000);
    saveStateToStorage(); initAdminPanel();
    showToast("Peran Petugas Diubah", `${g.name} kini berperan sebagai ${formatDutyTypeLabel(nextDuty)} (bertahan lintas minggu).`, "success", txHash);
  }
}
async function adminTopUpGuardFloat(u) {
  const comp = db.companies[db.activeAdminCompanyId]; if (!comp) return;
  const guard = comp.guards.find(g => g.username === u);
  const txHash = await trySendOnChainTx("topUpGuardFloat", [toBytes32(u)], "0", `Top-Up Float Sekuriti ${u}`);
  if (txHash) {
    if (guard?.stealthAddress) guardBalanceCache.delete(guard.stealthAddress.toLowerCase());
    await syncFromSmartContract(false);
    showToast("Float Diisi Ulang", `Saldo float awal untuk ${u} telah disinkronkan dari tangki PT.`, "success", txHash);
  }
}
async function adminDeleteGuard(u) {
  const comp = db.companies[db.activeAdminCompanyId]; if (!comp) return;
  const exAddr = comp.guards.find(g => g.username === u)?.stealthAddress || ethers.ZeroAddress;
  const txHash = await trySendOnChainTx("saveGuard", [toBytes32(u), exAddr, "", 0, false], "0", `Nonaktifkan Sekuriti ${u}`);
  if (txHash) {
    comp.guards = comp.guards.filter(g => g.username !== u);
    saveStateToStorage(); initAdminPanel();
    showToast("Sekuriti Dinonaktifkan", `Akun ${u} dinonaktifkan di blockchain.`, "info", txHash);
  }
}

function toggleAdminShiftInputs() {
  const is2 = $('admShiftModeSelect').value === "2";
  $('boxShift3Input').classList.toggle('hidden', is2);
  $('lblShift1Input').innerText = is2 ? "Mulai Shift Siang (mis. 06:00)" : "Mulai Shift 1 Pagi (mis. 06:00)";
  $('lblShift2Input').innerText = is2 ? "Mulai Shift Malam (mis. 17:00)" : "Mulai Shift 2 Siang (mis. 14:00)";
}
const ADMIN_SETTING_SECTIONS = [
  { key: 'branding', cap: 'Branding', primary: true },
  { key: 'portal', cap: 'Portal', primary: true },
  { key: 'shift', cap: 'Shift', primary: true },
  { key: 'patrol', cap: 'Patrol', primary: true },
  { key: 'gasTank', cap: 'GasTank', primary: true },
  { key: 'security', cap: 'Security', primary: true },
  { key: 'gasConfig', cap: 'GasConfig', primary: false }
];
const adminSettingsOpenState = {
  branding: false, portal: false, shift: false, patrol: false, gasTank: false, security: false, gasConfig: false
};
function refreshAdminPrivatePortalInput(comp) {
  if (!comp) return;
  const baseUrl = getGuardPortalBaseUrl();
  const link = buildPrivatePortalUrl(baseUrl, comp);
  if ($('admPrivatePortalUrl')) $('admPrivatePortalUrl').value = link || '-';
  if ($('sumAdmSecPortal')) {
    $('sumAdmSecPortal').innerText = `Tautan khusus dan kode akses perangkat petugas (${comp.id})`;
  }
}
function syncAdminSettingsAccordionUI() {
  const primarySections = ADMIN_SETTING_SECTIONS.filter(s => s.primary);
  let openCount = 0;
  for (const sec of ADMIN_SETTING_SECTIONS) {
    const isOpen = Boolean(adminSettingsOpenState[sec.key]);
    if (sec.primary && isOpen) openCount++;
    const bodyEl = $(`bodyAdmSec${sec.cap}`);
    const btnEl = $(`btnAdmSec${sec.cap}`);
    const chevEl = $(`chevAdmSec${sec.cap}`);
    if (bodyEl) bodyEl.classList.toggle('hidden', !isOpen);
    if (btnEl) btnEl.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    if (chevEl) chevEl.classList.toggle('rotate-180', isOpen);
  }
  const toggleBtn = $('btnToggleAllSettings');
  if (toggleBtn) {
    const allOpen = openCount === primarySections.length;
    toggleBtn.innerHTML = allOpen
      ? '<i class="fa-solid fa-angles-up mr-1"></i>Tutup Semua'
      : '<i class="fa-solid fa-angles-down mr-1"></i>Buka Semua';
  }
}
function toggleAdminSettingSection(sectionKey) {
  if (!(sectionKey in adminSettingsOpenState)) return;
  adminSettingsOpenState[sectionKey] = !adminSettingsOpenState[sectionKey];
  syncAdminSettingsAccordionUI();
}
function toggleAllAdminSettingSections() {
  const primarySections = ADMIN_SETTING_SECTIONS.filter(s => s.primary);
  const allOpen = primarySections.every(s => adminSettingsOpenState[s.key]);
  for (const s of primarySections) adminSettingsOpenState[s.key] = !allOpen;
  syncAdminSettingsAccordionUI();
}
function updateAdminHeaderLogoPreview(url) {
  const trimmed = String(url || "").trim();
  const statusEl = $('admHeaderLogoStatus');
  if (trimmed && !normalizeLogoUrl(trimmed)) {
    setLogoImgWithFallback($('admHeaderLogoPreviewImg'), $('admHeaderLogoPreviewFallback'), "");
    if (statusEl) {
      statusEl.className = 'text-[11px] text-rose-400';
      statusEl.innerText = 'Format URL tidak valid. Gunakan alamat https://..., tautan Google Drive publik, atau /logo.png.';
    }
    return;
  }
  setLogoImgWithFallback($('admHeaderLogoPreviewImg'), $('admHeaderLogoPreviewFallback'), trimmed, statusEl);
}
function previewAdminHeaderLogoUrl() {
  updateAdminHeaderLogoPreview($('admHeaderLogoUrl')?.value || "");
}
function updateAdminBrandingSummary(comp) {
  if (!comp) return;
  const headerName = getHeaderDisplayName(comp);
  const headerLogo = getHeaderLogoUrl(comp);
  const heroName = getHeroDisplayName(comp);
  const heroLogo = getHeroLogoUrl(comp);
  if ($('sumAdmSecBranding')) {
    $('sumAdmSecBranding').innerText = `Header: ${headerName}${headerLogo ? ' (Logo)' : ''} · Banner: ${heroName}${heroLogo ? ' (Logo)' : ''}`;
  }
  refreshAdminPrivatePortalInput(comp);
}
async function adminSaveHeaderBranding() {
  if (!headerBrandingUnlocked) return showToast("Terkunci", "Masukkan password untuk membuka kunci Header (Navbar) terlebih dahulu.", "warning");
  const comp = db.companies[db.activeAdminCompanyId]; if (!comp) return;
  const check = validateOnChainBrandingPayload($('admHeaderName')?.value, $('admHeaderLogoUrl')?.value);
  if (!check.ok) return showToast("Input Header Tidak Valid", check.error, "warning");
  await commitBrandingChange(comp, 'header', check.name, check.logoUrl, `Simpan Header (Navbar) ${comp.id}`, {
    toastTitle: "Header Tersimpan di Blockchain",
    onChainMsg: `Header (Navbar) diperbarui permanen di Shido Chain ("${check.name || comp.id}").`
  });
}
async function adminClearHeaderLogo() {
  if (!headerBrandingUnlocked) return showToast("Terkunci", "Masukkan password untuk membuka kunci Header (Navbar) terlebih dahulu.", "warning");
  const comp = db.companies[db.activeAdminCompanyId]; if (!comp) return;
  const curName = comp.headerCustomized ? String(comp.headerBujpName || "").trim() : getHeaderDisplayName(comp);
  await commitBrandingChange(comp, 'header', curName, "", `Hapus Logo Header ${comp.id}`, {
    toastTitle: "Logo Header Dihapus", onChainMsg: "Logo Header dihapus permanen dari Blockchain."
  });
}
async function adminResetHeaderBranding() {
  if (!headerBrandingUnlocked) return showToast("Terkunci", "Masukkan password untuk membuka kunci Header (Navbar) terlebih dahulu.", "warning");
  const comp = db.companies[db.activeAdminCompanyId]; if (!comp) return;
  await commitBrandingChange(comp, 'header', "", "", `Hapus Nama & Logo Header ${comp.id}`, {
    toastTitle: "Header Direset", onChainMsg: "Nama & URL logo Header dihapus permanen dari Blockchain."
  });
}
function updateAdminHeroLogoPreview(url) {
  const trimmed = String(url || "").trim();
  const statusEl = $('admHeroLogoStatus');
  if (trimmed && !normalizeLogoUrl(trimmed)) {
    setLogoImgWithFallback($('admHeroLogoPreviewImg'), $('admHeroLogoPreviewFallback'), "");
    if (statusEl) {
      statusEl.className = 'text-[10px] text-rose-400';
      statusEl.innerText = 'Format URL tidak valid. Gunakan alamat https://..., link Google Drive publik, atau /logo.png.';
    }
    return;
  }
  setLogoImgWithFallback($('admHeroLogoPreviewImg'), $('admHeroLogoPreviewFallback'), trimmed, statusEl);
}
function previewAdminHeroLogoUrl() {
  updateAdminHeroLogoPreview($('admHeroLogoUrl')?.value || "");
}
async function adminSaveHeroBranding() {
  const comp = db.companies[db.activeAdminCompanyId]; if (!comp) return;
  const check = validateOnChainBrandingPayload($('admHeroName')?.value, $('admHeroLogoUrl')?.value);
  if (!check.ok) return showToast("Input Hero Card Tidak Valid", check.error, "warning");
  await commitBrandingChange(comp, 'hero', check.name, check.logoUrl, `Simpan Hero Card ${comp.id}`, {
    toastTitle: "Hero Card Tersimpan di Blockchain",
    onChainMsg: `Kartu Ringkasan Utama diperbarui permanen di Shido Chain ("${check.name || comp.id}").`
  });
}
async function adminClearHeroLogo() {
  const comp = db.companies[db.activeAdminCompanyId]; if (!comp) return;
  const curName = comp.heroCustomized ? String(comp.heroCompanyName || "").trim() : getHeroDisplayName(comp);
  await commitBrandingChange(comp, 'hero', curName, "", `Hapus Logo Hero Card ${comp.id}`, {
    toastTitle: "Logo Hero Dihapus", onChainMsg: "Logo Hero Card dihapus permanen dari Blockchain."
  });
}
async function adminResetHeroBranding() {
  const comp = db.companies[db.activeAdminCompanyId]; if (!comp) return;
  await commitBrandingChange(comp, 'hero', "", "", `Hapus Nama & Logo Hero Card ${comp.id}`, {
    toastTitle: "Hero Card Direset", onChainMsg: "Nama & URL logo Hero Card dihapus permanen dari Blockchain."
  });
}
function adminSaveTapTargets() {
  const comp = db.companies[db.activeAdminCompanyId]; if (!comp) return;
  const pd = parseInt($('admTargetPatrolDaily')?.value, 10);
  if (isNaN(pd) || pd < 1 || pd > 5000) {
    return showToast("Nilai Tidak Valid", "Target Harian Patroli harus antara 1 hingga 5000 titik NFC.", "warning");
  }
  comp.tapTargets = normalizeTapTargets({ patrolDailyTarget: pd });
  saveStateToStorage();
  initAdminPanel();
  showToast("Target Patroli Disimpan", `${getTapTargetsSummaryText(comp)}. Tidak perlu ubah Smart Contract — salin ulang Kode Sinkronisasi untuk memperbarui HP satpam.`, "success");
}
async function adminSaveShiftRule() {
  const comp = db.companies[db.activeAdminCompanyId]; if (!comp) return;
  const mode = Number($('admShiftModeSelect').value);
  const s1 = $('admShift1Time').value || "06:00", s2 = $('admShift2Time').value || (mode === 2 ? "17:00" : "14:00"), s3 = $('admShift3Time').value || "22:00";
  const tzOffset = getLocalTzOffsetInt8();
  const txHash = await trySendOnChainTx("updateShiftRule", [mode, timeStrToMinutes(s1), timeStrToMinutes(s2), timeStrToMinutes(s3), tzOffset], "0", `Update Jam Kerja ${comp.id}`);
  if (txHash) { comp.shiftRule = { mode, shift1Start: s1, shift2Start: s2, shift3Start: s3, timezoneOffset: tzOffset }; saveStateToStorage(); initAdminPanel(); showToast("Aturan Jam Kerja Diperbarui", getShiftSummaryText(comp), "success", txHash); }
}
async function adminSaveGasConfig() {
  const comp = db.companies[db.activeAdminCompanyId]; if (!comp) return;
  const maxGwei = parseFloat($('admMaxGasGwei').value), initFloat = parseFloat($('admInitGuardFloat').value);
  if (isNaN(maxGwei) || maxGwei <= 0) return showToast("Nilai Tidak Valid", "Max Gas Price (Gwei) harus > 0.", "warning");
  if (isNaN(initFloat) || initFloat < 0 || initFloat > 5000) return showToast("Nilai Tidak Valid", "Float awal satpam harus antara 0 hingga 5000 SHIDO.", "warning");
  const txHash = await trySendOnChainTx("updateGasConfig", [ethers.parseUnits(String(maxGwei), "gwei"), ethers.parseEther(String(initFloat))], "0", `Update Gas Config (${maxGwei} Gwei, Float ${initFloat} SHIDO)`);
  if (txHash) { comp.maxGasPriceGwei = maxGwei; comp.initialGuardFloat = initFloat; saveStateToStorage(); initAdminPanel(); showToast("Konfigurasi Gas Disimpan", `Max refund: ${maxGwei} Gwei • Float awal: ${initFloat} SHIDO.`, "success", txHash); }
}
async function adminSaveSecurityConfig() {
  const comp = db.companies[db.activeAdminCompanyId]; if (!comp) return;
  const cdMin = parseInt($('admCooldownMin').value, 10), offHours = parseInt($('admMaxOfflineHours').value, 10);
  if (isNaN(cdMin) || cdMin < 0 || cdMin > 1440) return showToast("Nilai Tidak Valid", "Cooldown harus 0 hingga 1440 menit.", "warning");
  if (isNaN(offHours) || offHours < 1 || offHours > 168) return showToast("Nilai Tidak Valid", "Batas usia offline harus 1 hingga 168 jam.", "warning");
  const cdSec = cdMin * 60, offSec = offHours * 3600;
  const txHash = await trySendOnChainTx("updateSecurityConfig", [cdSec, offSec], "0", `Perbarui aturan keamanan (${cdMin} mnt jeda, ${offHours} jam offline)`);
  if (txHash) { comp.nfcTapCooldownSec = cdSec; comp.maxOfflineAgeSec = offSec; saveStateToStorage(); initAdminPanel(); showToast("Aturan Keamanan Disimpan", `Jeda antar-tap: ${cdMin} menit · Batas offline: ${offHours} jam.`, "success", txHash); }
}
async function adminTopupGas() {
  const comp = db.companies[db.activeAdminCompanyId], val = parseFloat($('admTopupVal').value) || 0;
  if (!comp || val <= 0) return showToast("Nominal Tidak Valid", "Masukkan deposit > 0 SHIDO.", "warning");
  const txHash = await trySendOnChainTx("depositGasTank", [], String(val), `Top-Up Tangki Gas ${comp.id} (${val} SHIDO)`);
  if (txHash) {
    const fee = val * (db.platformFeeBps / 10000);
    db.platformFeeBalance += fee; db.totalPlatformRevenue += fee; comp.gasTank += (val - fee);
    saveStateToStorage(); initAdminPanel();
    showToast("Top-Up Berhasil", `Komisi (${(db.platformFeeBps / 100)}%): ${fee.toFixed(4)} SHIDO • Masuk Bersih: ${(val - fee).toFixed(4)} SHIDO.`, "success", txHash);
  }
}
async function adminWithdrawGas() {
  const comp = db.companies[db.activeAdminCompanyId], val = parseFloat($('admTopupVal').value) || 0;
  if (!comp || val <= 0) return showToast("Nominal Tidak Valid", "Masukkan nominal penarikan > 0 SHIDO.", "warning");
  if (comp.gasTank < val) return showToast("Saldo Tidak Cukup", `Saldo Tangki Gas kurang dari ${val} SHIDO.`, "warning");
  const txHash = await trySendOnChainTx("withdrawGasTank", [ethers.parseEther(String(val))], "0", `Tarik ${val} SHIDO dari Tangki Gas ${comp.id}`);
  if (txHash) { comp.gasTank = Math.max(0, comp.gasTank - val); saveStateToStorage(); initAdminPanel(); showToast("Penarikan Berhasil", `${val} SHIDO ditarik ke wallet Admin.`, "info", txHash); }
}

function formatStandaloneLogStatus(l) {
  if (l.status !== 'TAPPED') {
    return Number(l.tapIntent) === 3 ? 'MANUAL (LUPA TAP)' : 'TIDAK TERTAP';
  }
  if (l.isRotation || Number(l.tapIntent) === 1) return l.rotationLabel ? `GANTI TUGAS (${l.rotationLabel})` : 'GANTI TUGAS';
  if (Number(l.tapIntent) === 2) return 'BERANGKAT POSKO';
  if (Number(l.tapIntent) === 3) return 'PULANG POSKO';
  return 'TERTAP';
}

function buildStandaloneGuardDailyRows(comp, rep) {
  const targets = normalizeTapTargets(comp?.tapTargets);
  const chrono = [...rep.logs].sort((a, b) => `${a.dateKey} ${a.time}`.localeCompare(`${b.dateKey} ${b.time}`));
  const byDay = new Map();
  chrono.forEach(l => {
    if (!byDay.has(l.dateKey)) byDay.set(l.dateKey, []);
    byDay.get(l.dateKey).push(l);
  });
  const todayStr = getCompanyLocalParts(comp).dateKey;
  return Array.from(byDay.entries()).reverse().map(([dKey, dLogs]) => {
    const trail = [];
    dLogs.forEach(l => { if (l.status === 'TAPPED' && !l.isPosko && trail[trail.length - 1] !== l.postName) trail.push(l.postName); });
    const roles = Array.from(new Set(dLogs.map(l => l.dutyType))).join(' -> ');
    const hasPatrol = dLogs.some(l => l.dutyType === 'Patroli');
    const hasStatic = dLogs.some(l => l.dutyType === 'Statis');
    const validLogs = dLogs.filter(l => l.status === 'TAPPED');
    let departTxt = '-', returnTxt = '-';
    const targetParts = [];
    if (hasPatrol) {
      const dep = dLogs.find(l => Number(l.tapIntent) === 2) || dLogs.find(l => l.isPosko && Number(l.tapIntent) !== 3 && l.status === 'TAPPED');
      const ret = [...dLogs].reverse().find(l => Number(l.tapIntent) === 3);
      departTxt = dep && dep.status === 'TAPPED' ? `${formatShortTime(dep.time)} (Tap)` : 'Manual (Lupa Tap)';
      returnTxt = ret ? (ret.status === 'TAPPED' ? `${formatShortTime(ret.time)} (Tap)` : 'Manual (Lupa Tap)') : (dKey < todayStr ? 'Manual (Lupa Tap)' : 'Belum Pulang');
      const uniquePatrolPts = new Set(validLogs.filter(l => l.dutyType === 'Patroli' && !l.isPosko).map(l => l.nfcHash)).size;
      targetParts.push(`Patroli ${uniquePatrolPts}/${targets.patrolDailyTarget} Titik`);
    }
    if (hasStatic) {
      const sValid = validLogs.filter(l => l.dutyType === 'Statis').length;
      const sUnique = new Set(validLogs.filter(l => l.dutyType === 'Statis').map(l => l.nfcHash)).size;
      targetParts.push(`Statis ${sValid} Tap (${sUnique} NFC)`);
    }
    const nfcMap = new Map();
    validLogs.forEach(l => {
      if (l.isPosko) return;
      const k = `${l.postName} - ${l.nfcName}`;
      if (!nfcMap.has(k)) nfcMap.set(k, []);
      nfcMap.get(k).push(formatShortTime(l.time));
    });
    const detailItems = Array.from(nfcMap.entries()).map(([label, times]) => `${label} (${times.length}x: ${times.join(', ')})`);
    return {
      dateKey: dKey,
      roles,
      departTxt,
      returnTxt,
      targetProgress: targetParts.join(' | ') || '-',
      trailText: trail.join(' -> ') || '-',
      nfcDetailText: detailItems.length ? detailItems.join(' ; ') : '-',
      validCount: validLogs.length,
      untappedCount: dLogs.filter(l => l.status !== 'TAPPED').length
    };
  });
}

function exportUnifiedReportCSV() {
  const comp = db.companies[db.activeAdminCompanyId]; if (!comp) return;
  const rep = computeUnifiedStandaloneReport(comp);
  const bujpName = getCompanyDisplayName(comp);
  const lines = [
    ['PERUSAHAAN BUJP', bujpName, 'MODE', rep.mode, 'PERIODE', rep.rangeLabel, 'KETENTUAN', getTapTargetsSummaryText(comp)].map(escapeCsvCell).join(',')
  ];
  if (rep.mode === 'REGION') {
    const patrolCov = computeRegionPatrolCoverage(comp, rep);
    if (patrolCov.totalPatrolPoints > 0) {
      lines.push(['CAKUPAN PATROLI GABUNGAN WILAYAH', `${patrolCov.coveredUniqueCount}/${patrolCov.totalPatrolPoints} (${patrolCov.coveragePct}%)`, 'PETUGAS PATROLI AKTIF', patrolCov.activePatrolGuards, 'BELUM DIKUNJUNGI', patrolCov.uncoveredPoints.length].map(escapeCsvCell).join(','));
    }
    const posts = rep.zoneId ? comp.posts.filter(p => sameEntityId(p.zoneId, rep.zoneId)) : comp.posts;
    lines.push('');
    lines.push(['REKAP PER POS & RINCIAN JAM TAP PER NFC'].map(escapeCsvCell).join(','));
    lines.push(['Wilayah', 'Pos', 'Kelengkapan NFC', 'Tap Valid', 'Kendala', 'Rincian Tap per NFC & Jam', 'Petugas Aktif'].map(escapeCsvCell).join(','));
    posts.forEach(p => {
      const pNfcs = comp.nfcs.filter(n => sameEntityId(n.postId, p.id));
      const pLogs = rep.logs.filter(l => sameEntityId(l.postId, p.id));
      const pValid = pLogs.filter(l => l.status === 'TAPPED');
      const covered = pNfcs.filter(n => pValid.some(l => sameNfcHash(l.nfcHash, n.hash))).length;
      const zn = comp.zones.find(z => sameEntityId(z.id, p.zoneId))?.name || '-';
      const guards = Array.from(new Set(pLogs.map(l => `${l.guardName} (${l.dutyType})`))).join(', ') || '-';
      lines.push([zn, p.name, `${covered}/${pNfcs.length}`, pValid.length, pLogs.length - pValid.length, buildPostNfcDetailPlainText(pNfcs, pLogs, 50), guards].map(escapeCsvCell).join(','));
    });
    lines.push('');
  } else if (rep.mode === 'POST') {
    const postNfcs = comp.nfcs.filter(n => sameEntityId(n.postId, rep.postId));
    lines.push('');
    lines.push(['REKAP PER TITIK NFC & RINCIAN JAM TAP'].map(escapeCsvCell).join(','));
    lines.push(['Titik NFC', 'Jenis NFC', 'Total Tap Valid', 'Rincian Jam Tap per Shift & Petugas'].map(escapeCsvCell).join(','));
    postNfcs.forEach(nfc => {
      const nLogs = rep.logs.filter(l => sameNfcHash(l.nfcHash, nfc.hash));
      const groups = buildNfcTimestampGroups(nLogs);
      const summary = groups.map(g => `${g.dateKey} ${g.shift} - ${g.guardName} (${g.validTimes.length}x: ${g.validTimes.join(', ')})`).join(' | ') || 'Belum ada tap';
      lines.push([nfc.name, formatTagTypeLabel(nfc.tagType, isPoskoTag(nfc)), nLogs.filter(l => l.status === 'TAPPED').length, summary].map(escapeCsvCell).join(','));
    });
    lines.push('');
  } else if (rep.mode === 'PERIOD') {
    const gran = resolvePeriodGranularity(rep.startDate, rep.endDate);
    const rollup = buildPeriodRollupRows(rep.logs, gran);
    lines.push('');
    lines.push([`REKAP ${gran === 'YEARLY' ? 'TAHUNAN' : 'BULANAN'}`].map(escapeCsvCell).join(','));
    lines.push(['Periode', 'Hari Aktif', 'Petugas Aktif', 'Tap Valid', 'Kendala', 'Tingkat Valid (%)'].map(escapeCsvCell).join(','));
    rollup.forEach(r => {
      lines.push([r.label, r.activeDays, r.activeGuards, r.validTaps, r.untapped, `${r.validPct}%`].map(escapeCsvCell).join(','));
    });
    lines.push('');
  } else if (rep.mode === 'GUARD') {
    const daily = buildStandaloneGuardDailyRows(comp, rep);
    lines.push('');
    lines.push(['REKAP HARIAN PETUGAS & RINCIAN JAM TAP'].map(escapeCsvCell).join(','));
    lines.push(['Tanggal', 'Peran', 'Ringkasan / Target', 'Berangkat Posko', 'Pulang Posko', 'Rute / Pos', 'Rincian Titik NFC & Jam Tap', 'Tap Valid', 'Kendala'].map(escapeCsvCell).join(','));
    daily.forEach(d => {
      lines.push([d.dateKey, d.roles, d.targetProgress, d.departTxt, d.returnTxt, d.trailText, d.nfcDetailText, d.validCount, d.untappedCount].map(escapeCsvCell).join(','));
    });
    lines.push('');
  }
  lines.push(['Tanggal', 'Jam', 'Shift', 'Wilayah', 'Pos', 'Jenis NFC', 'Titik NFC', 'UID', 'Petugas', 'Peran', 'Status', 'Keterangan'].map(escapeCsvCell).join(','));
  rep.logs.forEach(l => {
    lines.push([l.dateKey, l.time, l.shift, l.zoneName, l.postName, formatTagTypeLabel(l.tagType, l.isPosko), l.nfcName, l.nfcHash, l.guardName, l.dutyType, formatStandaloneLogStatus(l), l.note].map(escapeCsvCell).join(','));
  });
  const blobUrl = URL.createObjectURL(new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' }));
  const a = document.createElement('a'); a.href = blobUrl;
  a.download = `Laporan_${rep.mode.toLowerCase()}_${comp.id}_${rep.startDate}_${rep.endDate}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
  showToast("Excel / CSV Diunduh", `Laporan ${rep.mode} (${rep.logs.length} baris) lengkap dengan rincian jam tap berhasil diunduh.`, "success");
}

function exportUnifiedReportPDF() {
  const comp = db.companies[db.activeAdminCompanyId]; if (!comp) return;
  const rep = computeUnifiedStandaloneReport(comp);
  const bujpName = getCompanyDisplayName(comp);
  if (!window.jspdf?.jsPDF) { window.print(); return; }
  const doc = new window.jspdf.jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  doc.setFontSize(13); doc.text(`${bujpName.toUpperCase()} — LAPORAN ${rep.mode}`, 14, 15);
  doc.setFontSize(9); doc.text(`IvanGuard Enterprise V5.0 | Kode: ${comp.id} | Periode: ${rep.rangeLabel}`, 14, 21);
  doc.text(`Tap Valid: ${rep.validTaps} | Kendala: ${rep.untapped} | ${getTapTargetsSummaryText(comp)}`, 14, 26);
  let cursorY = 31;
  if (typeof doc.autoTable === 'function') {
    if (rep.mode === 'REGION') {
      const patrolCov = computeRegionPatrolCoverage(comp, rep);
      if (patrolCov.totalPatrolPoints > 0) {
        doc.setFontSize(8.5);
        doc.text(`Cakupan Patroli Gabungan Wilayah: ${patrolCov.coveredUniqueCount}/${patrolCov.totalPatrolPoints} titik (${patrolCov.coveragePct}%) • ${patrolCov.activePatrolGuards} Petugas Patroli`, 14, cursorY);
        cursorY += 5;
      }
      const posts = rep.zoneId ? comp.posts.filter(p => sameEntityId(p.zoneId, rep.zoneId)) : comp.posts;
      doc.autoTable({
        startY: cursorY,
        styles: { fontSize: 7.5 },
        head: [['Pos & Wilayah', 'Kelengkapan', 'Rincian Tap per NFC & Jam', 'Petugas']],
        body: posts.length ? posts.map(p => {
          const pNfcs = comp.nfcs.filter(n => sameEntityId(n.postId, p.id));
          const pLogs = rep.logs.filter(l => sameEntityId(l.postId, p.id));
          const pValid = pLogs.filter(l => l.status === 'TAPPED');
          const covered = pNfcs.filter(n => pValid.some(l => sameNfcHash(l.nfcHash, n.hash))).length;
          const zn = comp.zones.find(z => sameEntityId(z.id, p.zoneId))?.name || '-';
          const guards = Array.from(new Set(pLogs.map(l => `${l.guardName} (${l.dutyType})`))).join(', ') || '-';
          return [`${p.name} (${zn})`, `${covered}/${pNfcs.length}`, buildPostNfcDetailPlainText(pNfcs, pLogs, 10), guards];
        }) : [['-', '-', '-', '-']]
      });
      cursorY = ((doc.lastAutoTable && doc.lastAutoTable.finalY) || cursorY) + 7;
    } else if (rep.mode === 'POST') {
      const postNfcs = comp.nfcs.filter(n => sameEntityId(n.postId, rep.postId));
      doc.autoTable({
        startY: cursorY,
        styles: { fontSize: 7.5 },
        head: [['Titik NFC', 'Jenis', 'Total Tap', 'Rincian Jam Tap per Shift & Petugas']],
        body: postNfcs.length ? postNfcs.map(nfc => {
          const nLogs = rep.logs.filter(l => sameNfcHash(l.nfcHash, nfc.hash));
          const groups = buildNfcTimestampGroups(nLogs);
          const summary = groups.map(g => `${g.dateKey} ${g.shift} - ${g.guardName} (${g.validTimes.length}x: ${g.validTimes.join(', ')})`).join('\n') || 'Belum ada tap';
          return [nfc.name, formatTagTypeLabel(nfc.tagType, isPoskoTag(nfc)), `${nLogs.filter(l => l.status === 'TAPPED').length}x`, summary];
        }) : [['-', '-', '-', '-']]
      });
      cursorY = ((doc.lastAutoTable && doc.lastAutoTable.finalY) || cursorY) + 7;
    } else if (rep.mode === 'PERIOD') {
      const gran = resolvePeriodGranularity(rep.startDate, rep.endDate);
      const rollup = buildPeriodRollupRows(rep.logs, gran);
      doc.autoTable({
        startY: cursorY,
        styles: { fontSize: 8 },
        head: [[gran === 'YEARLY' ? 'Tahun' : 'Bulan', 'Hari Aktif', 'Petugas Aktif', 'Tap Valid', 'Kendala', 'Tingkat Valid']],
        body: rollup.length
          ? rollup.map(r => [r.label, `${r.activeDays} hari`, `${r.activeGuards} petugas`, String(r.validTaps), String(r.untapped), `${r.validPct}%`])
          : [['-', '-', '-', '-', '-', '-']]
      });
      cursorY = ((doc.lastAutoTable && doc.lastAutoTable.finalY) || cursorY) + 7;
    } else if (rep.mode === 'GUARD') {
      const daily = buildStandaloneGuardDailyRows(comp, rep);
      doc.autoTable({
        startY: cursorY,
        styles: { fontSize: 7.5 },
        head: [['Tanggal', 'Peran & Ringkasan', 'Posko', 'Rincian Titik NFC & Jam Tap', 'Valid / Kendala']],
        body: daily.length
          ? daily.map(d => [d.dateKey, `${d.roles}\n${d.targetProgress}`, d.departTxt === '-' ? '-' : `Brkt: ${d.departTxt}\nPlg: ${d.returnTxt}`, d.nfcDetailText, `${d.validCount} / ${d.untappedCount}`])
          : [['-', '-', '-', '-', '-']]
      });
      cursorY = ((doc.lastAutoTable && doc.lastAutoTable.finalY) || cursorY) + 7;
    }
    const pdfDetailRows = rep.logs.slice(0, 500);
    doc.autoTable({
      startY: cursorY,
      styles: { fontSize: 7.5 },
      head: [['Tanggal & Jam', 'Pos & NFC', 'Jenis', 'Petugas', 'Status', 'Keterangan']],
      body: pdfDetailRows.length ? pdfDetailRows.map(l => [`${l.dateKey} ${l.time}`, `${l.postName} - ${l.nfcName}`, formatTagTypeLabel(l.tagType, l.isPosko), `${l.guardName} (${l.dutyType})`, formatStandaloneLogStatus(l), l.note]) : [['-', 'Belum ada log', '-', '-', '-', '-']]
    });
  }
  const sigY = Math.min(255, ((doc.lastAutoTable && doc.lastAutoTable.finalY) || 60) + 18);
  doc.text('Disiapkan oleh (Admin Lapangan)', 20, sigY);
  doc.text('Disetujui oleh (Manajemen)', 130, sigY);
  doc.line(20, sigY + 18, 70, sigY + 18);
  doc.line(130, sigY + 18, 180, sigY + 18);
  doc.save(`Laporan_${rep.mode.toLowerCase()}_${comp.id}_${rep.startDate}_${rep.endDate}.pdf`);
  showToast("PDF Siap Cetak Diunduh", `Laporan ${rep.mode} lengkap dengan rincian jam tap & kolom tanda tangan berhasil diunduh.`, "success");
}

