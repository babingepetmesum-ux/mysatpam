// =========================================================================
// MySatpam.com — IvanGuard Enterprise V6.0 · Admin Panel Module
// =========================================================================
// =========================================================================
// 10. PANEL ADMIN PERUSAHAAN (TERMASUK EDIT WILAYAH & EDIT POS V5.0)
// =========================================================================
function isReadOnlyPimpinanSession() {
  return IVG_PAGE === 'pimpinan' || activeGuardSession?.role === 'pimpinan';
}

function blockIfPimpinanReadOnly() {
  if (!isReadOnlyPimpinanSession()) return false;
  showToast(t('toast_access_denied'), t('pimpinan_readonly_blocked'), "warning");
  return true;
}

function renderReportFiltersAndMatrix(comp) {
  const zSel = $('reportFilterZone');
  const gSel = $('reportFilterGuard');
  if (!zSel || !gSel) return;
  const todayKey = getCompanyLocalParts(comp).dateKey;
  if ($('reportStartDate') && !$('reportStartDate').value) $('reportStartDate').value = shiftReportDateKey(todayKey, -6);
  if ($('reportEndDate') && !$('reportEndDate').value) $('reportEndDate').value = todayKey;
  const prevZ = zSel.value;
  zSel.innerHTML = `<option value="">${escapeHtml(t('admin_opt_all_zones'))}</option>` + comp.zones.map(z => `<option value="${escapeAttr(z.id)}" ${z.id === prevZ ? 'selected' : ''}>${escapeHtml(z.name)}</option>`).join('');
  const prevG = gSel.value;
  gSel.innerHTML = `<option value="">${escapeHtml(t('admin_opt_all_guards'))}</option>` + comp.guards.map(g => `<option value="${escapeAttr(g.username)}" ${g.username === prevG ? 'selected' : ''}>${escapeHtml(g.name)} (${escapeHtml(formatDutyTypeLabel(g.dutyType))})</option>`).join('');
  updateAdminArchiveStatusUI(comp);
  onReportZoneChange();
}

function initPimpinanPanel() {
  const comp = (activeGuardSession?.compId && db.companies[activeGuardSession.compId]) || (db.activeAdminCompanyId ? db.companies[db.activeAdminCompanyId] : null);
  if (!comp) return;
  db.activeAdminCompanyId = comp.id;
  activeAdminTab = 'report';
  if ($('lblPimpinanHeaderUser')) {
    $('lblPimpinanHeaderUser').innerText = `${activeGuardSession?.guardName || activeGuardSession?.username || '-'} (${activeGuardSession?.username || '-'})`;
  }
  if ($('adminBannerName')) $('adminBannerName').innerText = getCompanyDisplayName(comp);
  if ($('adminBannerShiftSummary')) $('adminBannerShiftSummary').innerText = getShiftSummaryText(comp);
  if ($('adminStatHierarchy')) $('adminStatHierarchy').innerText = t('admin_stat_area_fmt', { zones: comp.zones.length, posts: comp.posts.length, nfcs: comp.nfcs.length });
  if ($('adminStatGuards')) $('adminStatGuards').innerText = t('admin_stat_guards_fmt', { count: comp.guards.length });
  applyBujpBrandingUI(comp);
  renderReportFiltersAndMatrix(comp);
}

function switchAdminTab(tab) {
  if (isReadOnlyPimpinanSession()) {
    activeAdminTab = 'report';
    initPimpinanPanel();
    return;
  }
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
  if (isReadOnlyPimpinanSession()) {
    initPimpinanPanel();
    return;
  }
  const comp = db.activeAdminCompanyId ? db.companies[db.activeAdminCompanyId] : null;
  if (!comp) return;
  if (connectedMetaMaskAddress && !canAccessCompanyPanel(comp.adminWallet, connectedMetaMaskAddress, db.ownerWallet)) {
    switchMode('guard');
    return;
  }

  $('adminBannerName').innerText = getCompanyDisplayName(comp);
  $('adminBannerShiftSummary').innerText = getShiftSummaryText(comp);
  if ($('adminStatGas')) $('adminStatGas').innerText = `${Number(comp.gasTank || 0).toFixed(2)} SHIDO`;
  $('adminStatHierarchy').innerText = t('admin_stat_area_fmt', { zones: comp.zones.length, posts: comp.posts.length, nfcs: comp.nfcs.length });
  $('adminStatGuards').innerText = t('admin_stat_guards_fmt', { count: comp.guards.length });
  applyBujpBrandingUI(comp);

  if (activeAdminTab === 'report') {
    renderReportFiltersAndMatrix(comp);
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

    if ($('sumAdmSecBranding')) $('sumAdmSecBranding').innerText = t('set_branding_summary_fmt', {
      header: headerName,
      hLogo: headerLogo ? t('set_branding_logo_tag') : '',
      hero: heroName,
      heroLogo: heroLogo ? t('set_branding_logo_tag') : ''
    });
    refreshAdminPrivatePortalInput(comp);
    if ($('sumAdmSecShift')) $('sumAdmSecShift').innerText = Number(comp.shiftRule.mode) === 2
      ? t('set_shift_summary_2', { s1: comp.shiftRule.shift1Start, s2: comp.shiftRule.shift2Start })
      : t('set_shift_summary_3', { s1: comp.shiftRule.shift1Start, s2: comp.shiftRule.shift2Start, s3: comp.shiftRule.shift3Start });
    if ($('sumAdmSecPatrol')) $('sumAdmSecPatrol').innerText = getTapTargetsSummaryText(comp);
    if ($('sumAdmSecGasTank')) $('sumAdmSecGasTank').innerText = t('set_gastank_summary_fmt', { bal: Number(comp.gasTank || 0).toFixed(2) });
    if ($('sumAdmSecSecurity')) $('sumAdmSecSecurity').innerText = t('set_security_summary_fmt', { cd: cdMin, off: offHrs });
    if ($('sumAdmSecGasConfig')) $('sumAdmSecGasConfig').innerText = t('set_gas_cfg_summary_fmt', { gas: maxGas, float: initFloat });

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
  const months = typeof getFullMonths === 'function' ? getFullMonths() : REPORT_ID_MONTHS;
  const [y, m] = String(ym || '').split('-').map(Number);
  if (!y || !m || m < 1 || m > 12) return String(ym || '-');
  return `${months[m - 1]} ${y}`;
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
        label: isYearly ? t('admin_archive_span_year', { year: key }) : formatMonthKeyIndo(key),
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
  pSel.innerHTML = `<option value="">${escapeHtml(t('admin_opt_all_posts'))}</option>` + posts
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
      showToast(t('admin_report_no_posts_title'), t('admin_report_no_posts_msg'), "warning");
      return;
    }
    if (!pSel.value) pSel.value = posts[0].id;
  } else if (targetMode === 'GUARD') {
    pSel.value = '';
    if (comp.guards.length === 0) {
      showToast(t('admin_report_no_guards_title'), t('admin_report_no_guards_msg'), "warning");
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
  const loc = typeof getAppLocale === 'function' ? getAppLocale() : 'id-ID';
  const el = $('lblAdminArchiveStatus');
  if (el) {
    const spanTxt = stats.minYear
      ? (stats.minYear === stats.maxYear ? t('admin_archive_span_year', { year: stats.minYear }) : `${stats.minYear}–${stats.maxYear}`)
      : t('admin_archive_no_hist');
    const blkTxt = stats.lastBlock > 0 ? t('admin_archive_block_fmt', { block: stats.lastBlock.toLocaleString(loc) }) : '';
    const idxTxt = stats.customIndexerUrl ? t('admin_archive_indexer') : '';
    el.innerText = t('admin_archive_status_fmt', {
      count: stats.count.toLocaleString(loc),
      span: spanTxt,
      block: blkTxt,
      indexer: idxTxt
    });
  }
}

async function adminRunDeltaSync() {
  showToast(t('admin_delta_sync_title'), t('admin_delta_sync_msg'), "info");
  await syncFromSmartContract(true);
  const comp = db.companies[db.activeAdminCompanyId];
  if (comp) {
    updateAdminArchiveStatusUI(comp);
    renderPostMatrixReport();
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
      nfcName: nObj?.name || (locNfcName && locNfcName !== 'Unk' ? locNfcName : formatNfcIdentifierLabel(nh)),
      tagType, isPosko, isMasterTag: isMasterTagType(tagType),
      tapIntent: Number(h.tapIntent || 0),
      isRotation: Boolean(h.isRotation) || Number(h.tapIntent || 0) === 1, rotationLabel: h.rotationLabel || '',
      guardUsername: uname, guardName: gObj?.name || h.guard || uname,
      dutyNum,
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
  const rangeLabel = startDate === endDate ? startDate : t('admin_range_to', { start: startDate, end: endDate });
  return {
    mode, startDate, endDate, rangeLabel, zoneId, postId, guardUser,
    logs, validTaps, untapped,
    activeDays: activeDaySet.size,
    activeGuards: activeGuardSet.size
  };
}

function computeRegionPatrolCoverage(comp, rep) {
  const patrolPoints = comp.nfcs.filter(n => Number(n.tagType) === 2 && !isPoskoTag(n) && (!rep.zoneId || sameEntityId(n.zoneId, rep.zoneId)));
  const patrolHashSet = new Set(patrolPoints.map(n => toBytes32(normalizeNfcUid(n.hash) || n.hash)));
  const coveredSet = new Set();
  const activeGuardsSet = new Set();
  let totalPatrolValidTaps = 0;
  (rep.logs || []).forEach(l => {
    if (l.status !== 'TAPPED') return;
    const nh = toBytes32(normalizeNfcUid(l.nfcHash || '') || l.nfcHash || '');
    if (!patrolHashSet.has(nh)) return;
    coveredSet.add(nh);
    totalPatrolValidTaps++;
    if (l.guardUsername) activeGuardsSet.add(l.guardUsername);
  });
  const uncoveredPoints = patrolPoints.filter(n => !coveredSet.has(toBytes32(normalizeNfcUid(n.hash) || n.hash)));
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
  if (items.length === 0) return t('admin_region_no_taps');
  if (items.length <= maxItems) return items.join(' | ');
  return `${items.slice(0, maxItems).join(' | ')} | ${t('admin_cov_more_points', { count: items.length - maxItems })}`;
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
  const loc = typeof getAppLocale === 'function' ? getAppLocale() : 'id-ID';
  const totalLogs = rep.logs.length;
  const validPct = totalLogs > 0 ? Math.round((rep.validTaps / totalLogs) * 100) : 0;
  const covPct = totalNfcs > 0 ? Math.round((coveredNfcs / totalNfcs) * 100) : 0;
  if ($('kpiReportValidTaps')) $('kpiReportValidTaps').innerText = rep.validTaps.toLocaleString(loc);
  if ($('kpiReportValidPct')) $('kpiReportValidPct').innerText = totalLogs > 0 ? t('admin_kpi_valid_pct', { pct: validPct, total: totalLogs.toLocaleString(loc) }) : t('admin_kpi_no_activity');
  if ($('kpiReportCoverage')) $('kpiReportCoverage').innerText = `${covPct}%`;
  if ($('kpiReportCoverageSub')) $('kpiReportCoverageSub').innerText = t('admin_kpi_coverage_sub', { covered: coveredNfcs.toLocaleString(loc), total: totalNfcs.toLocaleString(loc) });
  if ($('kpiReportIssues')) {
    $('kpiReportIssues').innerText = rep.untapped.toLocaleString(loc);
    $('kpiReportIssues').className = `text-xl font-bold font-mono tabular-nums block mt-1 ${rep.untapped > 0 ? 'text-amber-400' : 'text-slate-300'}`;
  }
  if ($('kpiReportIssuesSub')) $('kpiReportIssuesSub').innerText = t(rep.untapped > 0 ? 'admin_kpi_issues_warn' : 'admin_kpi_issues_ok');
  if ($('kpiReportActiveMeta')) $('kpiReportActiveMeta').innerText = t('admin_kpi_days_val', { days: rep.activeDays.toLocaleString(loc) });
  if ($('kpiReportActiveSub')) $('kpiReportActiveSub').innerText = t('admin_kpi_active_guards_sub', { guards: rep.activeGuards.toLocaleString(loc) });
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

  const loc = typeof getAppLocale === 'function' ? getAppLocale() : 'id-ID';
  if ($('lblFilteredLogCount')) {
    $('lblFilteredLogCount').innerText = t('admin_history_rows', { count: totalCount.toLocaleString(loc) });
  }
  if ($('lblReportPageRange')) {
    $('lblReportPageRange').innerText = totalCount === 0
      ? t('admin_page_range_empty')
      : t('admin_page_range_fmt', {
          from: (startIdx + 1).toLocaleString(loc),
          to: (startIdx + pageRows.length).toLocaleString(loc),
          total: totalCount.toLocaleString(loc)
        });
  }
  if ($('lblReportPageNum')) $('lblReportPageNum').innerText = `${reportLogPage} / ${totalPages}`;
  if ($('btnReportPrevPage')) $('btnReportPrevPage').disabled = reportLogPage <= 1;
  if ($('btnReportNextPage')) $('btnReportNextPage').disabled = reportLogPage >= totalPages;

  if ($('adminAllHistoryBody')) {
    $('adminAllHistoryBody').innerHTML = pageRows.length === 0
      ? `<tr><td colspan="6" class="py-6 text-center text-slate-500">${escapeHtml(t((q || statusFilter !== 'ALL') ? 'admin_history_no_match' : 'admin_history_empty'))}</td></tr>`
      : pageRows.map(h => {
          const rotTag = h.isRotation ? ` <span class="text-amber-300 text-[10px] font-medium">· ${escapeHtml(h.rotationLabel || t('admin_rot_default'))}</span>` : '';
          const statusHtml = h.status === "TAPPED"
            ? (Number(h.tapIntent) === 2 ? `<span class="text-sky-400 font-semibold">${escapeHtml(t('admin_status_depart'))}</span>` : (Number(h.tapIntent) === 3 ? `<span class="text-sky-300 font-semibold">${escapeHtml(t('admin_status_return'))}</span>` : `<span class="text-emerald-400 font-semibold">${escapeHtml(t('admin_status_recorded'))}</span>`))
            : ((h.isPosko || Number(h.tapIntent) === 3) ? `<span class="text-amber-400 font-semibold">${escapeHtml(t('admin_status_manual_report'))}</span>` : `<span class="text-amber-400 font-semibold">${escapeHtml(t('admin_status_issue'))}</span>`);
          return `<tr class="hover:bg-slate-900/40"><td class="py-2 px-3 font-mono tabular-nums text-slate-300 whitespace-nowrap">${escapeHtml(h.dateKey)} ${escapeHtml(h.time)}</td><td class="py-2 px-3 text-slate-300">${escapeHtml(h.shift)}</td><td class="py-2 px-3 font-semibold text-white">${escapeHtml(h.guardName)} <span class="text-slate-400 font-normal">(${escapeHtml(h.dutyType)})</span>${rotTag}</td><td class="py-2 px-3 text-slate-200">${escapeHtml(h.location)}</td><td class="py-2 px-3 whitespace-nowrap">${statusHtml}</td><td class="py-2 px-3 text-slate-300">${escapeHtml(h.note)}</td></tr>`;
        }).join('');
  }
}

function renderPostMatrixReport() {
  const comp = db.companies[db.activeAdminCompanyId];
  if (!comp) return;
  const loc = typeof getAppLocale === 'function' ? getAppLocale() : 'id-ID';
  comp.tapTargets = normalizeTapTargets(comp.tapTargets);
  const rep = computeUnifiedStandaloneReport(comp);
  lastComputedReportCache = rep;
  const gran = resolvePeriodGranularity(rep.startDate, rep.endDate);
  const modeLabel = rep.mode === 'PERIOD'
    ? t('admin_mode_period_gran', { gran: t(gran === 'YEARLY' ? 'admin_gran_yearly' : 'admin_gran_monthly') })
    : (rep.mode === 'GUARD' ? t('admin_mode_guard') : (rep.mode === 'POST' ? t('admin_mode_post') : t('admin_mode_region')));
  $('lblActiveReportMode').innerText = t('admin_report_mode_view', { mode: modeLabel, range: rep.rangeLabel });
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
    const granLabel = t(isYearly ? 'admin_gran_yearly' : 'admin_gran_monthly');
    const unitLc = t(isYearly ? 'admin_unit_year_lc' : 'admin_unit_month_lc');
    const unitCap = t(isYearly ? 'admin_unit_year_cap' : 'admin_unit_month_cap');
    $('lblMatrixPostTitle').innerText = t('admin_period_title_fmt', { gran: granLabel, range: rep.rangeLabel });
    $('lblMatrixGuardsOnDuty').innerText = t('admin_period_sub_fmt', { count: rollup.length, unit: unitLc });
    $('matrixReportTableHead').innerHTML = `<tr><th class="py-2.5 px-3">${escapeHtml(unitCap)}</th><th class="py-2.5 px-3">${escapeHtml(t('admin_period_col_days'))}</th><th class="py-2.5 px-3">${escapeHtml(t('admin_period_col_guards'))}</th><th class="py-2.5 px-3">${escapeHtml(t('admin_period_col_valid'))}</th><th class="py-2.5 px-3">${escapeHtml(t('admin_period_col_issues'))}</th><th class="py-2.5 px-3">${escapeHtml(t('admin_period_col_pct'))}</th><th class="py-2.5 px-3 text-right">${escapeHtml(t('admin_period_col_action'))}</th></tr>`;
    $('matrixReportTableBody').innerHTML = rollup.length === 0
      ? `<tr><td colspan="7" class="py-6 text-center text-slate-500">${t('admin_period_empty_html')}</td></tr>`
      : rollup.map(r => {
          const pctCls = r.validPct >= 95 ? 'text-emerald-400' : (r.validPct >= 80 ? 'text-sky-300' : 'text-amber-300');
          return `<tr class="hover:bg-slate-900/40"><td class="py-2.5 px-3 font-semibold text-white whitespace-nowrap">${escapeHtml(r.label)}</td><td class="py-2.5 px-3 font-mono tabular-nums text-slate-200">${r.activeDays.toLocaleString(loc)} ${escapeHtml(t('admin_unit_day_lc'))}</td><td class="py-2.5 px-3 font-mono tabular-nums text-slate-200">${r.activeGuards.toLocaleString(loc)} ${escapeHtml(t('admin_unit_guard_lc'))}</td><td class="py-2.5 px-3 font-mono tabular-nums font-bold text-emerald-400">${r.validTaps.toLocaleString(loc)}</td><td class="py-2.5 px-3 font-mono tabular-nums ${r.untapped > 0 ? 'text-amber-400' : 'text-slate-400'}">${r.untapped.toLocaleString(loc)}</td><td class="py-2.5 px-3 font-mono tabular-nums font-semibold ${pctCls}">${r.validPct}%</td><td class="py-2.5 px-3 text-right whitespace-nowrap"><button type="button" onclick="drillDownReportPeriod('${escapeAttr(r.startDate)}', '${escapeAttr(r.endDate)}', ${isYearly ? 'true' : 'false'})" class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-semibold text-sky-300 transition">${escapeHtml(t(isYearly ? 'admin_period_btn_monthly' : 'admin_period_btn_details'))} <i class="fa-solid fa-arrow-right text-[9px] ml-1"></i></button></td></tr>`;
        }).join('');
    $('lblMatrixSummaryBadges').innerHTML = `<span class="text-slate-200 font-mono tabular-nums">${rollup.length} ${escapeHtml(unitCap)}</span><span class="text-slate-700" aria-hidden="true">·</span><span class="text-emerald-400 font-mono tabular-nums">${escapeHtml(t('admin_badges_valid_fmt', { count: rep.validTaps.toLocaleString(loc) }))}</span><span class="text-slate-700" aria-hidden="true">·</span><span class="${rep.untapped > 0 ? 'text-amber-400' : 'text-slate-400'} font-mono tabular-nums">${escapeHtml(t('admin_badges_issues_fmt', { count: rep.untapped.toLocaleString(loc) }))}</span>`;
    renderReportActivityLogTable(rep);
    return;
  }

  if (rep.mode === 'REGION') {
    const zName = rep.zoneId ? (zoneNameById.get(toBytes32(rep.zoneId)) || t('common_zone_default')) : t('admin_opt_all_zones');
    const posts = rep.zoneId ? comp.posts.filter(p => sameEntityId(p.zoneId, rep.zoneId)) : comp.posts;
    const patrolCov = computeRegionPatrolCoverage(comp, rep);
    if (patrolCovBox) {
      const showCov = patrolCov.totalPatrolPoints > 0;
      patrolCovBox.classList.toggle('hidden', !showCov);
      if (showCov) {
        $('lblRegionPatrolSummary').innerText = t('admin_cov_summary_fmt', {
          covered: patrolCov.coveredUniqueCount,
          total: patrolCov.totalPatrolPoints,
          guards: patrolCov.activePatrolGuards,
          taps: patrolCov.totalPatrolValidTaps,
          left: patrolCov.uncoveredPoints.length
        });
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
            ? `<span class="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px] font-bold">${escapeHtml(t('admin_cov_more_points', { count: patrolCov.uncoveredPoints.length - MAX_CHIPS }))}</span>`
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
    $('lblMatrixPostTitle').innerText = t('admin_region_title_fmt', { zone: zName, posts: posts.length, range: rep.rangeLabel });
    $('lblMatrixGuardsOnDuty').innerText = t('admin_region_sub');
    $('matrixReportTableHead').innerHTML = `<tr><th class="py-2.5 px-3">${escapeHtml(t('admin_region_th_post'))}</th><th class="py-2.5 px-3">${escapeHtml(t('admin_region_th_cov'))}</th><th class="py-2.5 px-3">${escapeHtml(t('admin_region_th_details'))}</th><th class="py-2.5 px-3">${escapeHtml(t('admin_region_th_valid'))}</th><th class="py-2.5 px-3">${escapeHtml(t('admin_region_th_guards'))}</th></tr>`;
    let totalNfcs = 0, totalCovered = 0;
    $('matrixReportTableBody').innerHTML = posts.length === 0
      ? `<tr><td colspan="5" class="py-6 text-center text-slate-500">${escapeHtml(t('admin_region_empty'))}</td></tr>`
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
          ? `<span class="text-slate-500">${escapeHtml(t('admin_region_none_tapped_of', { count: pNfcs.length }))}</span>`
          : `<div class="space-y-0.5">${topLines}</div>${restCount > 0 ? `<details class="mt-1 text-[10px]"><summary class="cursor-pointer text-sky-400 font-semibold">${escapeHtml(t('admin_region_more_taps', { rest: restCount, un: pNfcs.length - tappedNfcs.length }))}</summary><div class="mt-1 space-y-0.5 max-h-32 overflow-y-auto">${tappedNfcs.slice(4).map(renderNfcLine).join('')}</div></details>` : `<span class="text-[10px] text-slate-400">${escapeHtml(t('admin_region_untapped_count', { count: pNfcs.length - tappedNfcs.length }))}</span>`}`;
      }

      return `<tr class="hover:bg-slate-900/40 align-top"><td class="py-2.5 px-3"><strong class="text-white">${escapeHtml(p.name)}</strong><span class="block text-[10px] text-slate-400">${escapeHtml(zn)} • ${pNfcs.length} NFC</span><button type="button" onclick="openPostReport('${escapeAttr(p.id)}')" class="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-[10px] font-bold transition">${escapeHtml(t('admin_region_post_btn'))} <i class="fa-solid fa-arrow-right text-[9px]"></i></button></td><td class="py-2.5 px-3 font-mono text-emerald-400 font-bold">${covered}/${pNfcs.length} (${pct}%)</td><td class="py-2.5 px-3">${detailHtml}</td><td class="py-2.5 px-3 font-mono whitespace-nowrap">${escapeHtml(t('admin_region_valid_issue_cell', { valid: pValidCount, issues: pLogs.length - pValidCount }))}</td><td class="py-2.5 px-3 text-slate-300">${escapeHtml(guards)}</td></tr>`;
    }).join('');
    const pctAll = totalNfcs ? Math.round((totalCovered / totalNfcs) * 100) : 0;
    const patrolChip = patrolCov.totalPatrolPoints > 0
      ? `<span class="text-slate-700" aria-hidden="true">·</span><span class="text-sky-300 font-mono tabular-nums">${escapeHtml(t('admin_badge_patrol_cov', { covered: patrolCov.coveredUniqueCount, total: patrolCov.totalPatrolPoints, pct: patrolCov.coveragePct }))}</span>`
      : '';
    $('lblMatrixSummaryBadges').innerHTML = `<span class="text-emerald-400 font-mono tabular-nums">${escapeHtml(t('admin_badge_cov_pct', { pct: pctAll }))}</span>${patrolChip}<span class="text-slate-700" aria-hidden="true">·</span><span class="text-slate-200 font-mono tabular-nums">${escapeHtml(t('admin_badges_valid_fmt', { count: rep.validTaps }))}</span><span class="text-slate-700" aria-hidden="true">·</span><span class="${rep.untapped > 0 ? 'text-amber-400' : 'text-slate-400'} font-mono tabular-nums">${escapeHtml(t('admin_badges_issues_fmt', { count: rep.untapped }))}</span>`;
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
          name: l.nfcName || t('admin_post_archived_nfc'),
          tagType: l.tagType,
          isPosko: l.isPosko,
          defaultTapNote: '-',
          isArchived: true
        });
      }
    }
    const postNfcs = [...activePostNfcs, ...extraArchivedNfcs];
    $('lblMatrixPostTitle').innerText = t('admin_post_title_fmt', { post: pObj?.name || '-', zone: zNamePost, range: rep.rangeLabel });
    $('lblMatrixGuardsOnDuty').innerText = t('admin_post_sub_fmt', { targets: getTapTargetsSummaryText(comp) });
    $('matrixReportTableHead').innerHTML = `<tr><th class="py-2.5 px-3">${escapeHtml(t('admin_post_th_nfc'))}</th><th class="py-2.5 px-3">${escapeHtml(t('admin_post_th_total'))}</th><th class="py-2.5 px-3">${escapeHtml(t('admin_post_th_times'))}</th><th class="py-2.5 px-3">${escapeHtml(t('admin_post_th_last_note'))}</th></tr>`;
    $('matrixReportTableBody').innerHTML = postNfcs.length === 0
      ? `<tr><td colspan="4" class="py-6 text-center text-slate-500">${t('admin_post_empty_html', { post: escapeHtml(pObj?.name || '-') })}</td></tr>`
      : postNfcs.map(nfc => {
      const nLogs = logsByNfc.get(toBytes32(normalizeNfcUid(nfc.hash) || nfc.hash)) || [];
      let validCount = 0;
      for (const l of nLogs) if (l.status === 'TAPPED') validCount++;
      const latest = nLogs[0];
      const role = getNfcRole(nfc);
      const badge = nfc.isArchived
        ? `<span class="text-rose-400 text-[10px] font-semibold mr-1.5">${escapeHtml(t('admin_post_tag_archived'))}</span>`
        : (role === 'PATROL_POSKO'
          ? `<span class="text-sky-400 text-[10px] font-semibold mr-1.5">${escapeHtml(t('admin_post_tag_posko'))}</span>`
          : (role === 'PATROL_POINT'
            ? `<span class="text-emerald-400 text-[10px] font-semibold mr-1.5">${escapeHtml(t('admin_post_tag_patrol'))}</span>`
            : (role === 'POST_MASTER'
              ? `<span class="text-amber-400 text-[10px] font-semibold mr-1.5">${escapeHtml(t('admin_post_tag_master'))}</span>`
              : `<span class="text-slate-400 text-[10px] font-semibold mr-1.5">${escapeHtml(t('admin_post_tag_sub'))}</span>`)));
      const groups = buildNfcTimestampGroups(nLogs);
      const groupHtml = groups.length === 0
        ? `<span class="text-slate-500">${escapeHtml(t('admin_post_no_taps_period'))}</span>`
        : `<div class="space-y-1.5">${groups.map(g => {
            const countLabel = `${g.validTimes.length}x Tap`;
            const chipCls = g.validTimes.length > 0 ? 'text-emerald-400' : 'text-amber-300';
            const timesChips = g.validTimes.map(tm => `<span class="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 font-mono text-[10px] text-sky-300">${escapeHtml(tm)}</span>`).join(' ');
            const manualTxt = g.manualTimes.length ? ` <span class="text-amber-300 font-mono text-[10px]">${escapeHtml(t('admin_post_manual_times', { count: g.manualTimes.length, times: g.manualTimes.join(', ') }))}</span>` : '';
            return `<div class="p-2 rounded-lg bg-slate-900/70 border border-slate-800 space-y-1"><div class="flex flex-wrap items-center justify-between gap-1.5"><span class="text-[11px] font-semibold text-white">${escapeHtml(g.guardName)} <span class="text-slate-400 font-normal">· ${escapeHtml(g.shift)} · ${escapeHtml(g.dateKey)}</span></span><span class="${chipCls} font-mono text-[10px] font-bold">${escapeHtml(countLabel)}</span></div><div class="flex flex-wrap items-center gap-1">${timesChips || `<span class="text-[10px] text-slate-500">${escapeHtml(t('admin_post_no_phys_tap'))}</span>`}${manualTxt}</div></div>`;
          }).join('')}</div>`;
      const nfcIdLabel = formatNfcIdentifierLabel(nfc.hash);
      const nfcIdTitle = BYTES32_HEX_RE.test(String(nfc.hash || '').trim())
        ? t('admin_nfc_fp_title')
        : String(nfc.hash || '');
      return `<tr class="hover:bg-slate-900/40 align-top"><td class="py-2.5 px-3">${badge}<strong class="text-white">${escapeHtml(nfc.name)}</strong><span class="block font-mono text-[10px] text-slate-400" title="${escapeAttr(nfcIdTitle)}">${escapeHtml(nfcIdLabel)}</span></td><td class="py-2.5 px-3 font-mono text-emerald-400 font-bold whitespace-nowrap">${validCount}x</td><td class="py-2.5 px-3">${groupHtml}</td><td class="py-2.5 px-3 text-slate-300">${escapeHtml(latest ? latest.note : nfc.defaultTapNote)}</td></tr>`;
    }).join('');
    $('lblMatrixSummaryBadges').innerHTML = `<span class="text-slate-300 font-mono tabular-nums">${escapeHtml(t('admin_post_nfc_count_badge', { count: activePostNfcs.length }))}</span><span class="text-slate-700" aria-hidden="true">·</span><span class="text-emerald-400 font-mono tabular-nums">${escapeHtml(t('admin_badges_valid_fmt', { count: rep.validTaps }))}</span><span class="text-slate-700" aria-hidden="true">·</span><span class="${rep.untapped > 0 ? 'text-amber-400' : 'text-slate-400'} font-mono tabular-nums">${escapeHtml(t('admin_badges_issues_fmt', { count: rep.untapped }))}</span>`;
  } else {
    if (patrolCovBox) patrolCovBox.classList.add('hidden');
    const gObj = comp.guards.find(g => g.username.toLowerCase() === rep.guardUser);
    const dailyRows = buildStandaloneGuardDailyRows(comp, rep);
    $('lblMatrixPostTitle').innerText = t('admin_guard_title_fmt', { name: gObj?.name || rep.guardUser, duty: formatDutyTypeLabel(gObj?.dutyType), range: rep.rangeLabel });
    $('lblMatrixGuardsOnDuty').innerText = t('admin_guard_sub_fmt', { target: patrolDailyTarget });
    $('matrixReportTableHead').innerHTML = `<tr><th class="py-2.5 px-3">${escapeHtml(t('admin_guard_th_date'))}</th><th class="py-2.5 px-3">${escapeHtml(t('admin_guard_th_role_shift'))}</th><th class="py-2.5 px-3">${escapeHtml(t('admin_guard_th_summary'))}</th><th class="py-2.5 px-3">${escapeHtml(t('admin_guard_th_points'))}</th><th class="py-2.5 px-3">${escapeHtml(t('admin_guard_th_valid'))}</th></tr>`;
    $('matrixReportTableBody').innerHTML = dailyRows.length === 0
      ? `<tr><td colspan="5" class="py-4 text-center text-slate-500">${escapeHtml(t('admin_guard_empty'))}</td></tr>`
      : dailyRows.map(day => {
          let poskoTargetCell = '';
          if (day.hasPatrol) {
            const depTxt = day.depTapped
              ? `<span class="text-emerald-300">${escapeHtml(t('admin_guard_dep_short', { val: day.depShortTime }))}</span>`
              : `<span class="text-amber-300">${escapeHtml(t('admin_guard_dep_short', { val: t('admin_guard_manual') }))}</span>`;
            const retTxt = day.retState === 'TAPPED'
              ? `<span class="text-sky-300">${escapeHtml(t('admin_guard_ret_short', { val: day.retShortTime }))}</span>`
              : (day.retState === 'ACTIVE'
                ? `<span class="text-slate-400">${escapeHtml(t('admin_guard_ret_short', { val: t('admin_guard_active') }))}</span>`
                : `<span class="text-amber-300">${escapeHtml(t('admin_guard_ret_short', { val: t('admin_guard_manual') }))}</span>`);
            const pMet = day.uniquePatrolPts >= patrolDailyTarget;
            poskoTargetCell += `<div class="font-mono text-[10px] space-y-0.5"><div>${depTxt} • ${retTxt}</div><div><span class="px-1.5 py-0.5 rounded ${pMet ? 'bg-emerald-500/20 text-emerald-300' : 'bg-sky-500/20 text-sky-300'} font-bold">${escapeHtml(t('admin_guard_pts_ratio', { done: day.uniquePatrolPts, target: patrolDailyTarget }))}</span></div></div>`;
          }
          if (day.hasStatic) {
            poskoTargetCell += `<div class="font-mono text-[10px] ${day.hasPatrol ? 'mt-1 pt-1 border-t border-slate-800' : ''}"><span class="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">${escapeHtml(t('admin_guard_static_ratio', { taps: day.staticValidCount, nfcs: day.staticUniqueNfcs }))}</span></div>`;
          }
          if (!poskoTargetCell) poskoTargetCell = '<span class="text-slate-500">-</span>';

          const renderNfcEntry = e => `<div class="text-[11px]"><span class="text-amber-300 font-semibold">[${escapeHtml(e.postName)}]</span> <span class="text-white font-semibold">${escapeHtml(e.nfcName)}</span> <span class="font-mono text-emerald-400 font-bold">(${e.validTimes.length}x)</span>: <span class="font-mono text-sky-300">${escapeHtml(e.validTimes.join(', ') || '-')}</span></div>`;
          let detailCol = '';
          if (day.perNfcEntries.length === 0) {
            detailCol = `<span class="text-slate-400">${escapeHtml(day.trailText)}</span>`;
          } else if (day.perNfcEntries.length <= 5) {
            detailCol = `<div class="space-y-0.5">${day.perNfcEntries.map(renderNfcEntry).join('')}</div>`;
          } else {
            const routeLine = `<div class="text-[11px] font-semibold text-amber-300 mb-1">${escapeHtml(day.trailText)}</div>`;
            const preview = day.perNfcEntries.slice(0, 3).map(renderNfcEntry).join('');
            detailCol = `${routeLine}<div class="space-y-0.5">${preview}</div><details class="mt-1 text-[10px]"><summary class="cursor-pointer text-sky-400 font-semibold">${escapeHtml(t('admin_guard_see_all_times', { count: day.perNfcEntries.length }))}</summary><div class="mt-1 space-y-0.5 max-h-40 overflow-y-auto">${day.perNfcEntries.slice(3).map(renderNfcEntry).join('')}</div></details>`;
          }

          const rotBadge = day.hasRot ? ` <span class="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[9px] font-bold">${escapeHtml(t('admin_guard_switch_badge'))}</span>` : '';
          return `<tr class="hover:bg-slate-900/40 align-top"><td class="py-2.5 px-3 font-mono font-bold text-white whitespace-nowrap">${escapeHtml(day.dateKey)}</td><td class="py-2.5 px-3"><span class="font-semibold text-emerald-300">${escapeHtml(day.rolesUi)}${rotBadge}</span><span class="block text-[10px] text-slate-400">${escapeHtml(day.shifts)}</span></td><td class="py-2.5 px-3">${poskoTargetCell}</td><td class="py-2.5 px-3">${detailCol}</td><td class="py-2.5 px-3 font-mono text-sky-300 whitespace-nowrap">${escapeHtml(t('admin_guard_valid_issue_cell', { valid: day.validCount, issues: day.untappedCount }))}</td></tr>`;
        }).join('');
    $('lblMatrixSummaryBadges').innerHTML = `<span class="text-emerald-400 font-mono tabular-nums">${escapeHtml(t('admin_badges_valid_fmt', { count: rep.validTaps }))}</span><span class="text-slate-700" aria-hidden="true">·</span><span class="${rep.untapped > 0 ? 'text-amber-400' : 'text-slate-400'} font-mono tabular-nums">${escapeHtml(t('admin_badges_issues_fmt', { count: rep.untapped }))}</span>`;
  }

  renderReportActivityLogTable(rep);
}

// --- EDIT WILAYAH (V5.0) ---
function adminEditZone(zoneId) {
  if (blockIfPimpinanReadOnly()) return;
  const z = db.companies[db.activeAdminCompanyId]?.zones.find(x => x.id === zoneId);
  if (!z) return;
  editingZoneTargetId = zoneId;
  $('inputEditZoneNameValue').value = z.name;
  $('modalEditZone').classList.remove('hidden');
}
function closeEditZoneModal() { editingZoneTargetId = null; $('modalEditZone').classList.add('hidden'); }
async function saveEditedZoneName() {
  if (blockIfPimpinanReadOnly()) return;
  const comp = db.companies[db.activeAdminCompanyId];
  const z = comp?.zones.find(x => x.id === editingZoneTargetId);
  const val = $('inputEditZoneNameValue').value.trim();
  if (!z || !val) return showToast(t('hier_err_empty_name'), t('hier_err_zone_name_req'), "warning");
  if (val === z.name) { closeEditZoneModal(); return showToast(t('common_no_changes'), t('hier_err_zone_same'), "info"); }
  if (utf8ByteLength(val) > 128) return showToast(t('common_too_long'), t('hier_err_zone_len'), "warning");
  const txHash = await trySendOnChainTx("editZoneName", [toBytes32(z.id), val], "0", `${t('hier_edit_zone_title')}: "${val}"`);
  if (txHash) {
    z.name = val;
    closeEditZoneModal(); saveStateToStorage(); initAdminPanel();
    showToast(t('hier_zone_updated_title'), t('hier_zone_updated_msg', { name: val }), "success", txHash);
  }
}

// --- EDIT POS (V5.0) ---
function adminEditPost(postId) {
  if (blockIfPimpinanReadOnly()) return;
  const p = db.companies[db.activeAdminCompanyId]?.posts.find(x => x.id === postId);
  if (!p) return;
  editingPostTargetId = postId;
  $('inputEditPostNameValue').value = p.name;
  $('modalEditPost').classList.remove('hidden');
}
function closeEditPostModal() { editingPostTargetId = null; $('modalEditPost').classList.add('hidden'); }
async function saveEditedPostName() {
  if (blockIfPimpinanReadOnly()) return;
  const comp = db.companies[db.activeAdminCompanyId];
  const p = comp?.posts.find(x => x.id === editingPostTargetId);
  const val = $('inputEditPostNameValue').value.trim();
  if (!p || !val) return showToast(t('hier_err_empty_name'), t('hier_err_post_name_req'), "warning");
  if (val === p.name) { closeEditPostModal(); return showToast(t('common_no_changes'), t('hier_err_post_same'), "info"); }
  if (utf8ByteLength(val) > 128) return showToast(t('common_too_long'), t('hier_err_post_len'), "warning");
  const txHash = await trySendOnChainTx("editPostName", [toBytes32(p.id), val], "0", `${t('hier_edit_post_title')}: "${val}"`);
  if (txHash) {
    p.name = val;
    closeEditPostModal(); saveStateToStorage(); initAdminPanel();
    showToast(t('hier_post_updated_title'), t('hier_post_updated_msg', { name: val }), "success", txHash);
  }
}

// --- EDIT KETERANGAN NFC ---
function adminEditNfcDefaultNote(hash) {
  if (blockIfPimpinanReadOnly()) return;
  const nfc = db.companies[db.activeAdminCompanyId]?.nfcs.find(n => n.hash === hash);
  if (!nfc) return;
  editingNfcTargetHash = hash;
  $('lblEditNfcTarget').innerText = `${nfc.name} · ${formatNfcIdentifierLabel(nfc.hash)}`;
  $('inputEditNfcNoteValue').value = nfc.defaultTapNote;
  $('modalEditNfcNote').classList.remove('hidden');
}
function closeEditNfcModal() { editingNfcTargetHash = null; $('modalEditNfcNote').classList.add('hidden'); }
async function saveEditedNfcNote() {
  if (blockIfPimpinanReadOnly()) return;
  const comp = db.companies[db.activeAdminCompanyId];
  const nfc = comp?.nfcs.find(n => n.hash === editingNfcTargetHash);
  const val = $('inputEditNfcNoteValue').value.trim();
  if (!nfc || !val) return;
  if (val === String(nfc.defaultTapNote || "").trim()) { closeEditNfcModal(); return showToast(t('common_no_changes'), t('hier_err_nfc_note_same'), "info"); }
  if (utf8ByteLength(val) > 256) return showToast(t('common_too_long'), t('hier_err_nfc_note_len'), "warning");
  const txHash = await trySendOnChainTx("editNfcDefaultNote", [toBytes32(nfc.hash), val], "0", `${t('hier_edit_note')}: ${nfc.name}`);
  if (txHash) {
    nfc.defaultTapNote = val;
    const todayKey = getCompanyLocalParts(comp).dateKey;
    const normTarget = normalizeNfcUid(nfc.hash), bytesTarget = toBytes32(nfc.hash);
    if (nfc.dailyRecords[todayKey]?.status === "TAPPED") nfc.dailyRecords[todayKey].note = val;
    for (const h of comp.allHistoryLogs) {
      if (h.dateKey === todayKey && h.status === "TAPPED" && (normalizeNfcUid(h.nfcHash) === normTarget || String(h.nfcHash).toLowerCase() === bytesTarget)) h.note = val;
    }
    closeEditNfcModal(); saveStateToStorage(); initAdminPanel();
    showToast(t('hier_nfc_note_updated_title'), t('hier_nfc_note_updated_msg', { name: nfc.name }), "success", txHash);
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
  $('lblSelectedZoneName').innerText = comp.zones.find(z => z.id === db.activeAdminSelectedZoneId)?.name || t('hier_select_or_add_zone');
  $('listZonesContainer').innerHTML = comp.zones.length === 0
    ? `<div class="p-3 rounded-xl bg-slate-900/50 border border-slate-800 text-xs text-slate-400">${escapeHtml(t('hier_no_zones'))}</div>`
    : comp.zones.map(z => {
      const pCount = comp.posts.filter(p => p.zoneId === z.id).length;
      const sel = z.id === db.activeAdminSelectedZoneId;
      const isOpen = expandedHierarchyAction.zone === z.id;
      return `<div onclick="selectAdminZone('${escapeAttr(z.id)}')" class="p-3 rounded-xl border cursor-pointer transition ${sel ? 'bg-emerald-500/15 border-shido-500' : 'bg-slate-900 border-slate-800 hover:border-slate-700'}"><div class="flex justify-between items-center gap-2"><div class="min-w-0"><p class="text-xs font-bold text-white truncate">${escapeHtml(z.name)}</p><span class="text-[11px] text-slate-400">${pCount} ${escapeHtml(t('lbl_post'))}</span></div><button type="button" onclick="event.stopPropagation(); toggleHierarchyItemActions('zone', '${escapeAttr(z.id)}')" aria-expanded="${isOpen ? 'true' : 'false'}" title="${escapeAttr(t(isOpen ? 'hier_opt_hide' : 'hier_opt_show'))}" class="w-7 h-7 rounded-lg bg-slate-950/70 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white flex items-center justify-center transition shrink-0"><i class="fa-solid fa-chevron-down text-[10px] transition-transform duration-200 ${isOpen ? 'rotate-180 text-white' : ''}"></i></button></div>${isOpen ? `<div onclick="event.stopPropagation()" class="ivg-action-tray mt-2.5 pt-2.5 border-t border-slate-800/80 flex flex-wrap items-center justify-end gap-1.5"><button type="button" onclick="adminEditZone('${escapeAttr(z.id)}')" class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-medium text-slate-200 transition"><i class="fa-solid fa-pen text-[10px] text-emerald-400"></i>${escapeHtml(t('hier_edit_name'))}</button><button type="button" onclick="adminDeleteZone('${escapeAttr(z.id)}')" class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-[11px] font-medium text-rose-300 transition"><i class="fa-solid fa-trash text-[10px]"></i>${escapeHtml(t('hier_delete'))}</button></div>` : ''}</div>`;
    }).join('');

  const zonePosts = comp.posts.filter(p => p.zoneId === db.activeAdminSelectedZoneId);
  if (!zonePosts.some(p => p.id === db.activeAdminSelectedPostId)) db.activeAdminSelectedPostId = zonePosts[0]?.id || null;
  if (!zonePosts.some(p => p.id === expandedHierarchyAction.post)) expandedHierarchyAction.post = null;
  $('lblSelectedPostName').innerText = comp.posts.find(p => p.id === db.activeAdminSelectedPostId)?.name || t('hier_select_or_add_post');
  $('listPostsContainer').innerHTML = zonePosts.length === 0
    ? `<div class="p-3 rounded-xl bg-slate-900/50 border border-slate-800 text-xs text-slate-400">${escapeHtml(t('hier_no_posts'))}</div>`
    : zonePosts.map(p => {
      const nCount = comp.nfcs.filter(n => n.postId === p.id).length;
      const sel = p.id === db.activeAdminSelectedPostId;
      const isOpen = expandedHierarchyAction.post === p.id;
      return `<div onclick="selectAdminPost('${escapeAttr(p.id)}')" class="p-3 rounded-xl border cursor-pointer transition ${sel ? 'bg-amber-500/15 border-amber-400' : 'bg-slate-900 border-slate-800 hover:border-slate-700'}"><div class="flex justify-between items-center gap-2"><div class="min-w-0"><p class="text-xs font-bold text-white truncate">${escapeHtml(p.name)}</p><span class="text-[11px] text-amber-300">${nCount} NFC</span></div><button type="button" onclick="event.stopPropagation(); toggleHierarchyItemActions('post', '${escapeAttr(p.id)}')" aria-expanded="${isOpen ? 'true' : 'false'}" title="${escapeAttr(t(isOpen ? 'hier_opt_hide' : 'hier_opt_show'))}" class="w-7 h-7 rounded-lg bg-slate-950/70 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white flex items-center justify-center transition shrink-0"><i class="fa-solid fa-chevron-down text-[10px] transition-transform duration-200 ${isOpen ? 'rotate-180 text-white' : ''}"></i></button></div>${isOpen ? `<div onclick="event.stopPropagation()" class="ivg-action-tray mt-2.5 pt-2.5 border-t border-slate-800/80 flex flex-wrap items-center justify-end gap-1.5"><button type="button" onclick="adminEditPost('${escapeAttr(p.id)}')" class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-medium text-slate-200 transition"><i class="fa-solid fa-pen text-[10px] text-amber-400"></i>${escapeHtml(t('hier_edit_name'))}</button><button type="button" onclick="adminDeletePost('${escapeAttr(p.id)}')" class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-[11px] font-medium text-rose-300 transition"><i class="fa-solid fa-trash text-[10px]"></i>${escapeHtml(t('hier_delete'))}</button></div>` : ''}</div>`;
    }).join('');

  const postNfcs = comp.nfcs.filter(n => n.postId === db.activeAdminSelectedPostId);
  if (!postNfcs.some(n => n.hash === expandedHierarchyAction.nfc)) expandedHierarchyAction.nfc = null;
  $('listNfcsContainer').innerHTML = postNfcs.length === 0
    ? `<div class="p-3 rounded-xl bg-slate-900/50 border border-slate-800 text-xs text-slate-400">${escapeHtml(t('hier_no_nfcs'))}</div>`
    : postNfcs.map(n => {
        const role = getNfcRole(n);
        const isOpen = expandedHierarchyAction.nfc === n.hash;
        const borderCls = role === 'PATROL_POSKO' ? 'border-sky-500/40' : (role === 'PATROL_POINT' ? 'border-emerald-500/40' : (role === 'POST_MASTER' ? 'border-amber-500/40' : 'border-slate-800'));
        const badgeCls = role === 'PATROL_POSKO' ? 'text-sky-400' : (role === 'PATROL_POINT' ? 'text-emerald-400' : (role === 'POST_MASTER' ? 'text-amber-400' : 'text-slate-400'));
        const badgeText = role === 'PATROL_POSKO'
          ? t('tag_type_posko')
          : (role === 'PATROL_POINT'
            ? t('tag_type_patrol_pt')
            : (role === 'POST_MASTER'
              ? t('tag_type_master')
              : t('tag_type_sub')));
        const nfcIdLabel = formatNfcIdentifierLabel(n.hash);
        const nfcIdTitle = BYTES32_HEX_RE.test(String(n.hash || '').trim())
          ? t('admin_nfc_fp_title')
          : String(n.hash || '');
        return `<div class="p-3 rounded-xl bg-slate-900 border ${borderCls} transition overflow-hidden"><div class="flex justify-between items-start gap-2"><div class="min-w-0 flex-1"><span class="text-xs font-semibold text-white block truncate">${escapeHtml(n.name)}</span><div class="text-[11px] mt-0.5 flex flex-wrap items-center gap-x-1"><span class="font-medium ${badgeCls} shrink-0">${escapeHtml(badgeText)}</span><span class="text-slate-600">·</span><span class="font-mono text-slate-400 truncate max-w-full" title="${escapeAttr(nfcIdTitle)}">${escapeHtml(nfcIdLabel)}</span></div><p class="text-[11px] text-slate-400 mt-1 break-words">${escapeHtml(t('hier_note_prefix', { note: n.defaultTapNote }))}</p></div><button type="button" onclick="toggleHierarchyItemActions('nfc', '${escapeAttr(n.hash)}')" aria-expanded="${isOpen ? 'true' : 'false'}" title="${escapeAttr(t(isOpen ? 'hier_opt_hide' : 'hier_opt_show_nfc'))}" class="w-7 h-7 rounded-lg bg-slate-950/70 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white flex items-center justify-center transition shrink-0"><i class="fa-solid fa-chevron-down text-[10px] transition-transform duration-200 ${isOpen ? 'rotate-180 text-white' : ''}"></i></button></div>${isOpen ? `<div class="ivg-action-tray mt-2.5 pt-2.5 border-t border-slate-800/80 flex flex-wrap items-center justify-end gap-1.5"><button type="button" onclick="adminCycleNfcTagType('${escapeAttr(n.hash)}')" class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-medium text-slate-200 transition"><i class="fa-solid fa-repeat text-[10px] text-sky-400"></i>${escapeHtml(t('hier_change_type'))}</button><button type="button" onclick="adminEditNfcDefaultNote('${escapeAttr(n.hash)}')" class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-medium text-slate-200 transition"><i class="fa-solid fa-pen text-[10px] text-emerald-400"></i>${escapeHtml(t('hier_edit_note'))}</button><button type="button" onclick="adminDeleteNfc('${escapeAttr(n.hash)}')" class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-[11px] font-medium text-rose-300 transition"><i class="fa-solid fa-trash text-[10px]"></i>${escapeHtml(t('hier_delete'))}</button></div>` : ''}</div>`;
      }).join('');
}

async function adminAddZone() {
  if (blockIfPimpinanReadOnly()) return;
  const comp = db.companies[db.activeAdminCompanyId];
  const name = $('inputNewZone').value.trim();
  if (!comp || !name) return showToast(t('hier_zone_empty_title'), t('hier_zone_empty_msg'), "warning");
  if (utf8ByteLength(name) > 128) return showToast(t('common_too_long'), t('hier_err_zone_len'), "warning");
  const id = `zone_${Date.now()}`;
  const txHash = await trySendOnChainTx("saveZone", [toBytes32(id), name, true], "0", `${t('hier_zone_added_title')}: ${name}`);
  if (txHash) {
    comp.zones.push({ id, name }); $('inputNewZone').value = ''; db.activeAdminSelectedZoneId = id;
    saveStateToStorage(); initAdminPanel();
    showToast(t('hier_zone_added_title'), t('hier_zone_added_msg', { name }), "success", txHash);
  }
}
async function adminDeleteZone(id) {
  if (blockIfPimpinanReadOnly()) return;
  const c = db.companies[db.activeAdminCompanyId]; if (!c) return;
  const txHash = await trySendOnChainTx("saveZone", [toBytes32(id), "", false], "0", `${t('hier_zone_deleted_title')}: ${id}`);
  if (txHash) {
    c.zones = c.zones.filter(z => z.id !== id); c.posts = c.posts.filter(p => p.zoneId !== id); c.nfcs = c.nfcs.filter(n => n.zoneId !== id);
    saveStateToStorage(); initAdminPanel();
    showToast(t('hier_zone_deleted_title'), t('hier_zone_deleted_msg'), "info", txHash);
  }
}
async function adminAddPost() {
  if (blockIfPimpinanReadOnly()) return;
  const comp = db.companies[db.activeAdminCompanyId];
  const name = $('inputNewPost').value.trim(), zoneId = db.activeAdminSelectedZoneId;
  if (!comp || !name) return showToast(t('hier_post_empty_title'), t('hier_post_empty_msg'), "warning");
  if (utf8ByteLength(name) > 128) return showToast(t('common_too_long'), t('hier_err_post_len'), "warning");
  if (!zoneId || !comp.zones.some(z => z.id === zoneId)) return showToast(t('hier_post_need_zone_title'), t('hier_post_need_zone_msg'), "warning");
  const id = `post_${Date.now()}`;
  const txHash = await trySendOnChainTx("savePost", [toBytes32(zoneId), toBytes32(id), name, true], "0", `${t('hier_post_added_title')}: ${name}`);
  if (txHash) {
    comp.posts.push({ id, zoneId, name }); $('inputNewPost').value = ''; db.activeAdminSelectedPostId = id;
    saveStateToStorage(); initAdminPanel();
    showToast(t('hier_post_added_title'), t('hier_post_added_msg', { name }), "success", txHash);
  }
}
async function adminDeletePost(id) {
  if (blockIfPimpinanReadOnly()) return;
  const c = db.companies[db.activeAdminCompanyId], p = c?.posts.find(x => x.id === id); if (!p) return;
  const txHash = await trySendOnChainTx("savePost", [toBytes32(p.zoneId), toBytes32(id), "", false], "0", `${t('hier_post_deleted_title')}: ${p.name}`);
  if (txHash) {
    c.posts = c.posts.filter(x => x.id !== id); c.nfcs = c.nfcs.filter(n => n.postId !== id);
    saveStateToStorage(); initAdminPanel();
    showToast(t('hier_post_deleted_title'), t('hier_post_deleted_msg', { name: p.name }), "info", txHash);
  }
}
function parseNfcRoleSelection(val) {
  if (val === 'SUB' || val === '0') return { tagType: 0, isPosko: false };
  if (val === 'PATROL_POINT') return { tagType: 2, isPosko: false };
  if (val === 'PATROL_POSKO' || val === '2') return { tagType: 2, isPosko: true };
  return { tagType: 1, isPosko: false };
}
async function adminAddNfc() {
  if (blockIfPimpinanReadOnly()) return;
  const c = db.companies[db.activeAdminCompanyId], name = $('inputNewNfcName').value.trim();
  const zoneId = db.activeAdminSelectedZoneId, postId = db.activeAdminSelectedPostId;
  if (!c || !name) return showToast(t('hier_nfc_empty_title'), t('hier_nfc_empty_msg'), "warning");
  if (!zoneId || !postId || !c.posts.some(p => p.id === postId && p.zoneId === zoneId)) return showToast(t('hier_nfc_need_parent_title'), t('hier_nfc_need_parent_msg'), "warning");
  const hash = normalizeNfcUid($('inputNewNfcUid').value) || `${c.id}_NFC_${c.nfcs.length + 1}_${Date.now().toString().slice(-4)}`;
  const { tagType, isPosko } = parseNfcRoleSelection($('inputNewNfcType')?.value || 'POST_MASTER');
  const zName = c.zones.find(z => z.id === zoneId)?.name || t('common_zone_default'), pName = c.posts.find(p => p.id === postId)?.name || t('common_post_default');
  const defNote = $('inputNewNfcDefaultNote').value.trim() || t('hier_nfc_default_note_fmt', { zone: zName, post: pName, name });
  // Jangan tulis UID mentah chip NFC secara plaintext ke metadata on-chain (kontrak sudah memetakan via toBytes32(hash))
  const metaJson = tagType === 2 ? JSON.stringify({ name, isPosko }) : JSON.stringify({ name });
  if (utf8ByteLength(metaJson) > 256) return showToast(t('hier_nfc_meta_len_title'), t('hier_nfc_meta_len_msg'), "warning");
  if (utf8ByteLength(defNote) > 256) return showToast(t('hier_nfc_note_len_title'), t('hier_err_nfc_note_len'), "warning");
  const roleLabel = formatTagTypeLabel(tagType, isPosko);
  const txHash = await trySendOnChainTx("saveNFCPoint", [toBytes32(zoneId), toBytes32(postId), toBytes32(hash), metaJson, defNote, tagType, true], "0", `${t('hier_nfc_added_title')}: ${name} (${roleLabel})`);
  if (txHash) {
    c.nfcs.push({ hash, zoneId, postId, name, defaultTapNote: defNote, tagType, isPosko, dailyRecords: {} });
    ['inputNewNfcName', 'inputNewNfcUid', 'inputNewNfcDefaultNote'].forEach(id => $(id).value = '');
    saveStateToStorage(); initAdminPanel();
    showToast(t('hier_nfc_added_title'), t('hier_nfc_added_msg', { name, role: roleLabel }), "success", txHash);
  }
}
async function adminCycleNfcTagType(hash) {
  if (blockIfPimpinanReadOnly()) return;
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
  if (utf8ByteLength(metaJson) > 256) return showToast(t('hier_nfc_meta_len_title'), t('hier_nfc_meta_len_short'), "warning");
  const nextLabel = formatTagTypeLabel(next.tagType, next.isPosko);
  const txHash = await trySendOnChainTx(
    "saveNFCPoint",
    [toBytes32(n.zoneId), toBytes32(n.postId), toBytes32(hash), metaJson, defNote, next.tagType, true],
    "0",
    `${t('hier_change_type')}: ${n.name} -> ${nextLabel}`
  );
  if (txHash) {
    n.tagType = next.tagType;
    n.isPosko = next.isPosko;
    saveStateToStorage(); initAdminPanel();
    showToast(t('hier_nfc_type_changed_title'), t('hier_nfc_type_changed_msg', { name: n.name, role: nextLabel }), "success", txHash);
  }
}
async function adminScanNfcUid() {
  if (blockIfPimpinanReadOnly()) return;
  if (!('NDEFReader' in window)) {
    return showToast(t('hier_scan_need_android_title'), t('hier_scan_need_android_msg'), "info");
  }
  try {
    const ndef = new NDEFReader();
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    await ndef.scan(ctrl ? { signal: ctrl.signal } : undefined);
    showToast(t('hier_scan_tap_title'), t('hier_scan_tap_msg'), "info");
    ndef.onreading = event => {
      const serial = normalizeNfcUid(event.serialNumber || "");
      if (ctrl) { try { ctrl.abort(); } catch (_) {} }
      ndef.onreading = null;
      ndef.onreadingerror = null;
      if (!serial) {
        showToast(t('hier_scan_no_uid_title'), t('hier_scan_no_uid_msg'), "warning");
        return;
      }
      if ($('inputNewNfcUid')) $('inputNewNfcUid').value = serial;
      if (navigator.vibrate) navigator.vibrate(100);
      showToast(t('hier_scan_ok_title'), t('hier_scan_ok_msg', { uid: serial }), "success");
    };
    ndef.onreadingerror = () => {
      showToast(t('hier_scan_err_title'), t('hier_scan_err_msg'), "warning");
    };
  } catch (_) {
    showToast(t('hier_scan_off_title'), t('hier_scan_off_msg'), "warning");
  }
}
async function adminDeleteNfc(hash) {
  if (blockIfPimpinanReadOnly()) return;
  const c = db.companies[db.activeAdminCompanyId], n = c?.nfcs.find(x => x.hash === hash); if (!n) return;
  const txHash = await trySendOnChainTx("saveNFCPoint", [toBytes32(n.zoneId), toBytes32(n.postId), toBytes32(hash), "", "", 0, false], "0", `${t('hier_nfc_deleted_title')}: ${n.name}`);
  if (txHash) {
    c.nfcs = c.nfcs.filter(x => x.hash !== hash);
    saveStateToStorage(); initAdminPanel();
    showToast(t('hier_nfc_deleted_title'), t('hier_nfc_deleted_msg', { name: n.name }), "info", txHash);
  }
}

function onAdminGuardRoleChange() {
  const role = $('admGuardRole')?.value === 'pimpinan' ? 'pimpinan' : 'guard';
  const isLeader = role === 'pimpinan';
  if ($('admGuardDutyType')) $('admGuardDutyType').classList.toggle('hidden', isLeader);
  if ($('admLeaderRoleHint')) $('admLeaderRoleHint').classList.toggle('hidden', !isLeader);
  const floatWarn = $('admLeaderFloatWarn');
  if (floatWarn) {
    const comp = db.companies[db.activeAdminCompanyId];
    const initFloat = Number(comp?.initialGuardFloat || 0);
    const isV6 = typeof getDetectedContractVersionSync === 'function' && getDetectedContractVersionSync() >= 6;
    if (!isLeader) {
      floatWarn.classList.add('hidden');
    } else if (isV6) {
      floatWarn.className = 'text-emerald-300 font-medium';
      floatWarn.innerText = t('adm_leader_v6_zero_float');
      floatWarn.classList.remove('hidden');
    } else if (initFloat > 0) {
      floatWarn.className = 'text-amber-300/90';
      floatWarn.innerText = t('adm_leader_float_warn', { float: initFloat });
      floatWarn.classList.remove('hidden');
    } else {
      floatWarn.classList.add('hidden');
    }
  }
}

function renderAdminGuards(comp) {
  onAdminGuardRoleChange();
  $('adminGuardsTableBody').innerHTML = comp.guards.length === 0
    ? `<tr><td colspan="4" class="py-6 text-center text-slate-500">${escapeHtml(t('adm_guard_empty'))}</td></tr>`
    : comp.guards.map(g => {
    const dt = Number(g.dutyType || 0);
    const dutyLabel = dt === 2
      ? `<span class="text-sky-400 font-medium">${escapeHtml(t('duty_type_patrol'))}</span>`
      : (dt === 1
        ? `<span class="text-amber-300 font-medium">${escapeHtml(t('duty_type_static'))}</span>`
        : `<span class="text-slate-400">${escapeHtml(t('duty_type_none'))}</span>`);
    const addr = g.stealthAddress || t('adm_guard_unsynced');
    const balDomId = `guardBal_${String(g.username || '').replace(/[^a-zA-Z0-9_-]/g, '_')}`;
    const copyBtn = addr.startsWith('0x') ? `<button onclick="copyStealthAddr('${escapeAttr(addr)}')" class="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-[10px]" title="${escapeAttr(t('adm_guard_copy_addr_title'))}"><i class="fa-regular fa-copy"></i></button>` : '';
    const balPill = addr.startsWith('0x') ? `<div id="${balDomId}" class="mt-1 text-[11px] font-mono tabular-nums text-slate-400">${escapeHtml(t('adm_guard_bal_loading'))}</div>` : '';
    const wdBtn = addr.startsWith('0x') ? `<button onclick="adminOpenWithdrawGuardModal('${escapeAttr(g.username)}', 'guard')" class="text-amber-400 hover:text-amber-300 font-semibold">${escapeHtml(t('adm_guard_withdraw_btn'))}</button>` : '';
    return `<tr class="hover:bg-slate-900/40 align-top"><td class="py-2.5 px-3"><span class="font-semibold text-white block">${escapeHtml(g.name)}</span><div class="text-[11px] text-slate-400 mt-0.5"><span class="font-mono text-emerald-400">${escapeHtml(g.username)}</span> · ${dutyLabel}</div></td><td class="py-2.5 px-3 font-mono text-slate-300 text-[11px]"><div class="flex items-center gap-1.5 flex-wrap"><span>${escapeHtml(addr.slice(0, 8))}...${escapeHtml(addr.slice(-4))}</span>${copyBtn}</div>${balPill}</td><td class="py-2.5 px-3"><span class="text-xs text-slate-200 block">${escapeHtml(getGuardScopeSummary(comp, g))}</span></td><td class="py-2.5 px-3 text-right space-y-1.5"><button onclick="adminToggleGuardDutyType('${escapeAttr(g.username)}')" class="block ml-auto px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-emerald-300 hover:bg-slate-700 text-[11px] font-semibold whitespace-nowrap transition">${escapeHtml(t(dt === 2 ? 'adm_guard_switch_static' : 'adm_guard_switch_patrol'))}</button><div class="space-x-2.5 text-[11px] flex flex-wrap justify-end gap-x-2.5 gap-y-1"><button onclick="adminTopUpGuardFloat('${escapeAttr(g.username)}')" class="text-sky-400 hover:text-sky-300 font-semibold">${escapeHtml(t('adm_guard_topup_float'))}</button>${wdBtn}<button onclick="adminDeleteGuard('${escapeAttr(g.username)}', 'guard')" class="text-rose-400 hover:text-rose-300 font-semibold">${escapeHtml(t('hier_delete'))}</button></div></td></tr>`;
  }).join('');

  const leaders = Array.isArray(comp.leaders) ? comp.leaders : [];
  if ($('adminLeadersTableBody')) {
    $('adminLeadersTableBody').innerHTML = leaders.length === 0
      ? `<tr><td colspan="3" class="py-6 text-center text-slate-500">${escapeHtml(t('adm_leader_empty'))}</td></tr>`
      : leaders.map(l => {
          const addr = l.stealthAddress || t('adm_guard_unsynced');
          const balDomId = `leaderBal_${String(l.username || '').replace(/[^a-zA-Z0-9_-]/g, '_')}`;
          const copyBtn = addr.startsWith('0x') ? `<button onclick="copyStealthAddr('${escapeAttr(addr)}')" class="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-[10px]" title="${escapeAttr(t('adm_guard_copy_addr_title'))}"><i class="fa-regular fa-copy"></i></button>` : '';
          const balPill = addr.startsWith('0x') ? `<div id="${balDomId}" class="mt-1 text-[11px] font-mono tabular-nums text-slate-400">${escapeHtml(t('adm_guard_bal_loading'))}</div>` : '';
          const wdBtn = addr.startsWith('0x') ? `<button onclick="adminOpenWithdrawGuardModal('${escapeAttr(l.username)}', 'pimpinan')" class="text-amber-400 hover:text-amber-300 font-semibold">${escapeHtml(t('adm_guard_withdraw_btn'))}</button>` : '';
          return `<tr class="hover:bg-slate-900/40 align-top"><td class="py-2.5 px-3"><span class="font-semibold text-white block">${escapeHtml(l.name)}</span><div class="text-[11px] text-slate-400 mt-0.5 flex flex-wrap items-center gap-1.5"><span class="font-mono text-sky-400">${escapeHtml(l.username)}</span><span class="px-1.5 py-0.5 rounded bg-sky-500/15 border border-sky-500/30 text-sky-300 text-[10px] font-semibold">${escapeHtml(t('adm_leader_badge'))}</span></div></td><td class="py-2.5 px-3 font-mono text-slate-300 text-[11px]"><div class="flex items-center gap-1.5 flex-wrap"><span>${escapeHtml(addr.slice(0, 8))}...${escapeHtml(addr.slice(-4))}</span>${copyBtn}</div>${balPill}</td><td class="py-2.5 px-3 text-right"><div class="inline-flex flex-wrap justify-end items-center gap-2.5 text-[11px]">${wdBtn}<button onclick="adminDeleteGuard('${escapeAttr(l.username)}', 'pimpinan')" class="px-2.5 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-rose-400 font-semibold">${escapeHtml(t('hier_delete'))}</button></div></td></tr>`;
        }).join('');
  }
  refreshAdminGuardBalances(comp);
  if (typeof detectContractVersion === 'function') {
    detectContractVersion(browserProvider || rpcReadProvider).then(() => onAdminGuardRoleChange()).catch(() => {});
  }
}
async function refreshAdminGuardBalances(comp, force = false) {
  const allAccounts = [
    ...(comp?.guards || []).map(g => ({ ...g, _balPrefix: 'guardBal_' })),
    ...(comp?.leaders || []).map(l => ({ ...l, _balPrefix: 'leaderBal_' }))
  ].filter(a => a.stealthAddress?.startsWith('0x'));
  if (!allAccounts.length) return;
  // Hemat RPC: hanya cek saldo Shadow Wallet saat Tab 3 (Sekuriti & Pimpinan) sedang dibuka
  const tab3Visible = $('adminContentGuards') && !$('adminContentGuards').classList.contains('hidden');
  if (!force && !tab3Visible) return;
  try {
    const prov = browserProvider || await ensureWorkingRpcProvider(false);
    const targetFloat = Number(comp.initialGuardFloat || 150);
    const now = Date.now();
    await runBatched(allAccounts, 5, async g => {
      const balDomId = `${g._balPrefix}${String(g.username || '').replace(/[^a-zA-Z0-9_-]/g, '_')}`;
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
        const isLeader = g._balPrefix === 'leaderBal_';
        const low = !isLeader && shido < Math.max(40, targetFloat * 0.5);
        el.className = `mt-1 text-[10px] font-mono ${low ? 'text-rose-400 font-bold' : 'text-emerald-400'}`;
        el.innerText = t('adm_guard_bal_val', { bal: shido.toFixed(2), warn: low ? t('adm_guard_bal_low') : '' });
      } catch (_) {
        el.innerText = t('adm_guard_bal_dash');
      }
    });
  } catch (_) {}
}
async function adminAddGuard() {
  if (blockIfPimpinanReadOnly()) return;
  const comp = db.companies[db.activeAdminCompanyId];
  const name = $('admGuardName').value.trim(), username = $('admGuardUser').value.trim().toLowerCase(), pass = $('admGuardPass').value.trim();
  if (!comp || !name || !username || !pass) return showToast(t('reg_err_incomplete'), t('adm_guard_err_incomplete'), "warning");
  const role = $('admGuardRole')?.value === 'pimpinan' ? 'pimpinan' : 'guard';
  if (role === 'pimpinan' && (comp.guards || []).some(g => g.username.toLowerCase() === username)) {
    return showToast(t('adm_err_user_role_conflict_title'), t('adm_err_user_role_conflict_msg', { user: username, role: t('adm_role_guard_short') }), "warning");
  }
  if (role === 'guard' && (comp.leaders || []).some(l => l.username.toLowerCase() === username)) {
    return showToast(t('adm_err_user_role_conflict_title'), t('adm_err_user_role_conflict_msg', { user: username, role: t('adm_role_leader_short') }), "warning");
  }
  const dutyType = role === 'pimpinan' ? 0 : Number($('admGuardDutyType').value || 0);
  const stealth = deriveStealthWallet(comp.id, username, pass);
  const safeProfile = role === 'pimpinan' ? JSON.stringify({ name, username, role: 'pimpinan' }) : JSON.stringify({ name, username });
  if (utf8ByteLength(safeProfile) > 256) return showToast(t('adm_guard_err_profile_len_title'), t('adm_guard_err_profile_len_msg'), "warning");
  const ver = typeof detectContractVersion === 'function' ? await detectContractVersion(browserProvider || rpcReadProvider) : 6;
  const actionTitle = role === 'pimpinan'
    ? `${t('adm_leader_added_title')}: ${name} (${username})`
    : `${t('adm_guard_add_title')}: ${name} (${formatDutyTypeLabel(dutyType)})`;
  const txHash = (role === 'pimpinan' && ver >= 6)
    ? await trySendOnChainTx("saveLeader", [toBytes32(username), stealth.address, safeProfile, true], "0", actionTitle)
    : await trySendOnChainTx("saveGuard", [toBytes32(username), stealth.address, safeProfile, dutyType, true], "0", actionTitle);
  if (txHash) {
    if (role === 'pimpinan') {
      if (!Array.isArray(comp.leaders)) comp.leaders = [];
      const rec = { username, name, role: 'pimpinan', dutyUpdatedAt: Math.floor(Date.now() / 1000), stealthAddress: stealth.address };
      const idx = comp.leaders.findIndex(l => l.username === username);
      idx >= 0 ? (comp.leaders[idx] = rec) : comp.leaders.push(rec);
    } else {
      const rec = { username, name, role: 'guard', dutyType, currentZoneId: "", currentPostId: "", dutyUpdatedAt: Math.floor(Date.now() / 1000), stealthAddress: stealth.address };
      const i = comp.guards.findIndex(g => g.username === username);
      i >= 0 ? (comp.guards[i] = rec) : comp.guards.push(rec);
    }
    guardBalanceCache.delete(stealth.address.toLowerCase());
    if (comp.adminWallet && _adminVaultKeyCache?.has(comp.adminWallet.toLowerCase())) {
      try { await saveGuardKeyToAdminVault(comp.adminWallet, username, stealth.privateKey); } catch (_) {}
    }
    ['admGuardName', 'admGuardUser', 'admGuardPass'].forEach(id => { if ($(id)) $(id).value = ''; });
    if (browserProvider && comp.adminWallet) {
      try {
        const { cData } = await fetchCompanyHeaderCompat(browserProvider, comp.adminWallet);
        if (cData?.isRegistered) comp.gasTank = Number(ethers.formatEther(cData.gasTankBalance));
      } catch (_) {}
    }
    saveStateToStorage(); initAdminPanel();
    if (role === 'pimpinan') {
      showToast(t('adm_leader_added_title'), t('adm_leader_added_msg', { name, user: username }), "success", txHash);
    } else {
      showToast(t('adm_guard_added_title'), t('adm_guard_added_msg', { name, user: username }), "success", txHash);
    }
  }
}
async function adminToggleGuardDutyType(username) {
  if (blockIfPimpinanReadOnly()) return;
  const comp = db.companies[db.activeAdminCompanyId];
  const g = comp?.guards.find(x => x.username === username);
  if (!comp || !g) return;
  const nextDuty = Number(g.dutyType || 0) === 2 ? 1 : 2;
  const txHash = await trySendOnChainTx("setGuardDutyType", [toBytes32(g.username), nextDuty], "0", `${t('adm_guard_duty_changed_title')}: ${g.name} -> ${formatDutyTypeLabel(nextDuty)}`);
  if (txHash) {
    g.dutyType = nextDuty;
    g.currentZoneId = "";
    g.currentPostId = "";
    g.dutyUpdatedAt = Math.floor(Date.now() / 1000);
    saveStateToStorage(); initAdminPanel();
    showToast(t('adm_guard_duty_changed_title'), t('adm_guard_duty_changed_msg', { name: g.name, duty: formatDutyTypeLabel(nextDuty) }), "success", txHash);
  }
}
async function adminTopUpGuardFloat(u) {
  if (blockIfPimpinanReadOnly()) return;
  const comp = db.companies[db.activeAdminCompanyId]; if (!comp) return;
  const guard = comp.guards.find(g => g.username === u);
  const txHash = await trySendOnChainTx("topUpGuardFloat", [toBytes32(u)], "0", `${t('adm_guard_topup_float')} ${u}`);
  if (txHash) {
    if (guard?.stealthAddress) guardBalanceCache.delete(guard.stealthAddress.toLowerCase());
    await syncFromSmartContract(false);
    showToast(t('adm_guard_float_ok_title'), t('adm_guard_float_ok_msg', { user: u }), "success", txHash);
  }
}
async function adminDeleteGuard(u, role = 'guard') {
  if (blockIfPimpinanReadOnly()) return;
  const comp = db.companies[db.activeAdminCompanyId]; if (!comp) return;
  const isLeader = role === 'pimpinan';
  const account = isLeader
    ? (comp.leaders || []).find(l => l.username === u)
    : (comp.guards || []).find(g => g.username === u);
  if (!account) return;
  const exAddr = account.stealthAddress || ethers.ZeroAddress;
  if (exAddr.startsWith('0x') && exAddr !== ethers.ZeroAddress) {
    let balShido = guardBalanceCache.get(exAddr.toLowerCase())?.shido;
    if (balShido === undefined) {
      try {
        const prov = browserProvider || await ensureWorkingRpcProvider(false);
        const balWei = await withTimeout(prov.getBalance(exAddr), 2500, "Bal");
        balShido = Number(ethers.formatEther(balWei));
        guardBalanceCache.set(exAddr.toLowerCase(), { shido: balShido, at: Date.now() });
      } catch (_) { balShido = 0; }
    }
    if (Number(balShido || 0) > 0.01) {
      const ok = await openAppConfirm(
        t('confirm_default_title'),
        t('adm_delete_guard_bal_confirm', { user: u, bal: Number(balShido).toFixed(4) }),
        t('btn_confirm_continue')
      );
      if (!ok) return;
    }
  }
  const txTitle = t(isLeader ? 'adm_leader_deleted_title' : 'adm_guard_deleted_title');
  const ver = (isLeader && typeof detectContractVersion === 'function') ? await detectContractVersion(browserProvider || rpcReadProvider) : 6;
  const txHash = (isLeader && ver >= 6)
    ? await trySendOnChainTx("saveLeader", [toBytes32(u), exAddr, "", false], "0", `${txTitle}: ${u}`)
    : await trySendOnChainTx("saveGuard", [toBytes32(u), exAddr, "", 0, false], "0", `${txTitle}: ${u}`);
  if (txHash) {
    if (isLeader) {
      comp.leaders = (comp.leaders || []).filter(l => l.username !== u);
    } else {
      comp.guards = comp.guards.filter(g => g.username !== u);
    }
    saveStateToStorage(); initAdminPanel();
    showToast(
      txTitle,
      t(isLeader ? 'adm_leader_deleted_msg' : 'adm_guard_deleted_msg', { user: u }),
      "info",
      txHash
    );
  }
}

let activeWithdrawState = null;
async function adminOpenWithdrawGuardModal(username, role = 'guard') {
  if (blockIfPimpinanReadOnly()) return;
  const comp = db.companies[db.activeAdminCompanyId];
  if (!comp) return;
  const isLeader = role === 'pimpinan';
  const account = isLeader
    ? (comp.leaders || []).find(l => l.username === username)
    : (comp.guards || []).find(g => g.username === username);
  if (!account || !account.stealthAddress || !account.stealthAddress.startsWith('0x')) return;

  activeWithdrawState = {
    compId: comp.id,
    username: account.username,
    name: account.name,
    role: isLeader ? 'pimpinan' : 'guard',
    address: account.stealthAddress,
    balWei: 0n,
    gasPriceWei: ethers.parseUnits("25", "gwei"),
    unlockedWallet: null
  };

  if ($('lblWithdrawGuardTarget')) $('lblWithdrawGuardTarget').innerText = `${account.name} (${account.username})`;
  if ($('lblWithdrawGuardAddr')) $('lblWithdrawGuardAddr').innerText = account.stealthAddress;
  if ($('lblWithdrawGuardBal')) $('lblWithdrawGuardBal').innerText = t('adm_guard_bal_loading');
  if ($('inputWithdrawGuardPass')) $('inputWithdrawGuardPass').value = '';
  if ($('lblWithdrawPassStatus')) $('lblWithdrawPassStatus').classList.add('hidden');
  if ($('chkWithdrawSaveVault')) $('chkWithdrawSaveVault').checked = false;
  if ($('inputWithdrawDestAddr')) $('inputWithdrawDestAddr').value = connectedMetaMaskAddress || comp.adminWallet || '';
  if ($('inputWithdrawAmount')) $('inputWithdrawAmount').value = '';
  if ($('lblWithdrawFeeNote')) $('lblWithdrawFeeNote').innerText = t('wd_fee_note', { gas: '0.0005' });

  const hasVault = Boolean(comp.adminWallet && hasSavedAdminVaultEntry(comp.adminWallet, account.username));
  if ($('boxWithdrawVaultStatus')) $('boxWithdrawVaultStatus').classList.toggle('hidden', !hasVault);
  if (hasVault && comp.adminWallet && _adminVaultKeyCache?.has(comp.adminWallet.toLowerCase())) {
    try {
      const w = await unlockGuardKeyFromAdminVault(comp.adminWallet, account.username, account.stealthAddress);
      if (w && activeWithdrawState) {
        activeWithdrawState.unlockedWallet = w;
        if ($('btnWithdrawUnlockVault')) $('btnWithdrawUnlockVault').classList.add('hidden');
        if ($('lblWithdrawVaultStatus')) $('lblWithdrawVaultStatus').innerText = t('wd_vault_ready_hint');
      }
    } catch (_) {}
  } else if (hasVault && $('btnWithdrawUnlockVault')) {
    $('btnWithdrawUnlockVault').classList.remove('hidden');
  }

  $('modalWithdrawGuard')?.classList.remove('hidden');

  try {
    const prov = await ensureWorkingRpcProvider(false);
    const [balWei, rawGp] = await Promise.all([
      withTimeout(prov.getBalance(account.stealthAddress), 6000, "Balance Timeout"),
      getCachedGasPrice(prov)
    ]);
    if (!activeWithdrawState || activeWithdrawState.username !== account.username) return;
    activeWithdrawState.balWei = balWei;
    activeWithdrawState.gasPriceWei = rawGp > 0n ? rawGp : ethers.parseUnits("25", "gwei");
    const balStr = Number(ethers.formatEther(balWei)).toFixed(6);
    if ($('lblWithdrawGuardBal')) $('lblWithdrawGuardBal').innerText = `${balStr} SHIDO`;
    const estFeeWei = 21000n * activeWithdrawState.gasPriceWei;
    if ($('lblWithdrawFeeNote')) {
      $('lblWithdrawFeeNote').innerText = t('wd_fee_note', { gas: Number(ethers.formatEther(estFeeWei)).toFixed(6) });
    }
    const maxWei = balWei > estFeeWei ? (balWei - estFeeWei) : 0n;
    if (maxWei > 0n && $('inputWithdrawAmount')) {
      $('inputWithdrawAmount').value = Number(ethers.formatEther(maxWei)).toFixed(6);
    }
    guardBalanceCache.set(account.stealthAddress.toLowerCase(), { shido: Number(ethers.formatEther(balWei)), at: Date.now() });
  } catch (_) {
    if ($('lblWithdrawGuardBal')) $('lblWithdrawGuardBal').innerText = t('adm_guard_bal_dash');
  }
}

function closeWithdrawGuardModal() {
  activeWithdrawState = null;
  $('modalWithdrawGuard')?.classList.add('hidden');
}

function setWithdrawDestAdminWallet() {
  const comp = db.companies[db.activeAdminCompanyId];
  if ($('inputWithdrawDestAddr')) {
    $('inputWithdrawDestAddr').value = comp?.adminWallet || connectedMetaMaskAddress || '';
  }
}

function setWithdrawMaxAmount() {
  if (!activeWithdrawState || !$('inputWithdrawAmount')) return;
  const estFeeWei = 21000n * (activeWithdrawState.gasPriceWei || ethers.parseUnits("25", "gwei"));
  const maxWei = activeWithdrawState.balWei > estFeeWei ? (activeWithdrawState.balWei - estFeeWei) : 0n;
  $('inputWithdrawAmount').value = maxWei > 0n ? ethers.formatEther(maxWei) : '0';
}

function onWithdrawGuardPassInput() {
  const st = activeWithdrawState;
  const comp = db.companies[st?.compId || db.activeAdminCompanyId];
  const passEl = $('inputWithdrawGuardPass');
  const statusEl = $('lblWithdrawPassStatus');
  if (!st || !comp || !passEl || !statusEl) return;
  const pass = passEl.value.trim();
  if (!pass) {
    statusEl.classList.add('hidden');
    return;
  }
  const matchedWallet = deriveStealthWalletForAccount(comp, st.username, pass, st.address);
  statusEl.classList.remove('hidden');
  if (matchedWallet) {
    statusEl.className = 'text-[11px] mt-1 text-emerald-400 font-medium';
    statusEl.innerText = t('wd_pass_hint_match');
  } else {
    statusEl.className = 'text-[11px] mt-1 text-rose-400 font-medium';
    statusEl.innerText = t('wd_pass_hint_mismatch');
  }
}

async function unlockWithdrawVaultKeyInModal() {
  const st = activeWithdrawState;
  const comp = db.companies[st?.compId || db.activeAdminCompanyId];
  if (!st || !comp?.adminWallet) return;
  try {
    const w = await unlockGuardKeyFromAdminVault(comp.adminWallet, st.username, st.address);
    if (w) {
      st.unlockedWallet = w;
      if ($('btnWithdrawUnlockVault')) $('btnWithdrawUnlockVault').classList.add('hidden');
      if ($('lblWithdrawVaultStatus')) $('lblWithdrawVaultStatus').innerText = t('wd_vault_ready_hint');
      showToast(t('common_info'), t('wd_vault_ready_hint'), "success");
    }
  } catch (err) {
    showToast(t('wd_fail_title'), err?.message || t('wd_err_no_signer_msg'), "warning");
  }
}

async function submitWithdrawGuardBalance() {
  if (blockIfPimpinanReadOnly()) return;
  const st = activeWithdrawState;
  const comp = db.companies[st?.compId || db.activeAdminCompanyId];
  if (!st || !comp) return;

  const destAddr = String($('inputWithdrawDestAddr')?.value || '').trim();
  if (!ethers.isAddress(destAddr)) {
    return showToast(t('wd_err_bad_dest'), t('wd_err_bad_dest_msg'), "warning");
  }

  let signerWallet = st.unlockedWallet;
  const pass = String($('inputWithdrawGuardPass')?.value || '').trim();
  if (pass) {
    signerWallet = deriveStealthWalletForAccount(comp, st.username, pass, st.address);
  } else if (!signerWallet && comp.adminWallet && hasSavedAdminVaultEntry(comp.adminWallet, st.username)) {
    try { signerWallet = await unlockGuardKeyFromAdminVault(comp.adminWallet, st.username, st.address); } catch (_) {}
  }
  if (!signerWallet) {
    return showToast(t('wd_err_no_signer'), t('wd_err_no_signer_msg'), "warning");
  }

  if ($('chkWithdrawSaveVault')?.checked && comp.adminWallet) {
    try {
      const saved = await saveGuardKeyToAdminVault(comp.adminWallet, st.username, signerWallet.privateKey);
      if (saved) showToast(t('common_info'), t('wd_vault_saved_note', { user: st.username }), "info");
    } catch (_) {}
  }

  const estFeeWei = 21000n * (st.gasPriceWei || ethers.parseUnits("25", "gwei"));
  const maxWei = st.balWei > estFeeWei ? (st.balWei - estFeeWei) : 0n;
  const rawAmtStr = String($('inputWithdrawAmount')?.value || '').trim();
  const rawAmtNum = parseFloat(rawAmtStr);
  if (!rawAmtStr || isNaN(rawAmtNum) || rawAmtNum <= 0) {
    return showToast(t('wd_err_bad_amt'), t('wd_err_bad_amt_msg', { max: Number(ethers.formatEther(maxWei)).toFixed(6) }), "warning");
  }

  let requestedWei;
  try {
    requestedWei = ethers.parseEther(rawAmtStr);
  } catch (_) {
    return showToast(t('wd_err_bad_amt'), t('wd_err_bad_amt_msg', { max: Number(ethers.formatEther(maxWei)).toFixed(6) }), "warning");
  }
  const sweepMax = maxWei > 0n && requestedWei >= maxWei;
  const btn = $('btnSubmitWithdrawGuard');
  const prevLabel = btn ? btn.innerText : '';
  if (btn) { btn.disabled = true; btn.innerText = t('wd_processing'); }

  try {
    showToast(t('wd_sending_title'), t('wd_sending_msg', { amt: rawAmtNum.toFixed(4), user: st.username, dest: `${destAddr.slice(0, 6)}...${destAddr.slice(-4)}` }), "info");
    const res = await sendStealthNativeWithdrawal({
      stealthWallet: signerWallet,
      toAddress: destAddr,
      amountWei: requestedWei,
      sweepMax,
      summary: t('wd_tx_summary', { user: st.username, amt: rawAmtNum.toFixed(4), dest: destAddr })
    });
    if (res.errorCode === "LOW_BALANCE") {
      return showToast(t('wd_err_low_bal'), t('wd_err_low_bal_msg', { bal: Number(ethers.formatEther(res.balWei || 0n)).toFixed(6) }), "warning");
    }
    if (res.errorCode === "INVALID_AMOUNT") {
      return showToast(t('wd_err_bad_amt'), t('wd_err_bad_amt_msg', { max: Number(ethers.formatEther(res.maxWei || 0n)).toFixed(6) }), "warning");
    }
    if (res.txHash) {
      const sentFmt = Number(ethers.formatEther(res.sentWei || requestedWei)).toFixed(4);
      guardBalanceCache.delete(st.address.toLowerCase());
      closeWithdrawGuardModal();
      await refreshAdminGuardBalances(comp, true);
      showToast(t('wd_success_title'), t('wd_success_msg', { amt: sentFmt, user: st.username, dest: `${destAddr.slice(0, 8)}...${destAddr.slice(-4)}` }), "success", res.txHash);
    }
  } catch (err) {
    showToast(t('wd_fail_title'), formatContractError(err), "error");
  } finally {
    if (btn) { btn.disabled = false; btn.innerText = prevLabel; }
  }
}

function toggleAdminShiftInputs() {
  const is2 = $('admShiftModeSelect').value === "2";
  $('boxShift3Input').classList.toggle('hidden', is2);
  $('lblShift1Input').innerText = t(is2 ? 'set_shift1_label_2' : 'set_shift1_label_3');
  $('lblShift2Input').innerText = t(is2 ? 'set_shift2_label_2' : 'set_shift2_label_3');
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
    $('sumAdmSecPortal').innerText = t('set_portal_summary_fmt', { id: comp.id });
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
      ? `<i class="fa-solid fa-angles-up mr-1"></i>${escapeHtml(t('set_collapse_all'))}`
      : `<i class="fa-solid fa-angles-down mr-1"></i>${escapeHtml(t('set_expand_all'))}`;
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
      statusEl.innerText = t('branding_err_url_bad');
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
    $('sumAdmSecBranding').innerText = t('set_branding_summary_fmt', {
      header: headerName,
      hLogo: headerLogo ? t('set_branding_logo_tag') : '',
      hero: heroName,
      heroLogo: heroLogo ? t('set_branding_logo_tag') : ''
    });
  }
  refreshAdminPrivatePortalInput(comp);
}
async function adminSaveHeaderBranding() {
  if (blockIfPimpinanReadOnly()) return;
  if (!headerBrandingUnlocked) return showToast(t('set_err_locked_title'), t('set_err_locked_header'), "warning");
  const comp = db.companies[db.activeAdminCompanyId]; if (!comp) return;
  const check = validateOnChainBrandingPayload($('admHeaderName')?.value, $('admHeaderLogoUrl')?.value);
  if (!check.ok) return showToast(t('set_err_header_bad'), check.error, "warning");
  await commitBrandingChange(comp, 'header', check.name, check.logoUrl, `Header ${comp.id}`, {
    toastTitle: t('set_header_saved_title'),
    onChainMsg: t('set_header_saved_msg', { name: check.name || comp.id })
  });
}
async function adminClearHeaderLogo() {
  if (blockIfPimpinanReadOnly()) return;
  if (!headerBrandingUnlocked) return showToast(t('set_err_locked_title'), t('set_err_locked_header'), "warning");
  const comp = db.companies[db.activeAdminCompanyId]; if (!comp) return;
  const curName = comp.headerCustomized ? String(comp.headerBujpName || "").trim() : getHeaderDisplayName(comp);
  await commitBrandingChange(comp, 'header', curName, "", `Clear Header Logo ${comp.id}`, {
    toastTitle: t('set_header_logo_cleared_title'), onChainMsg: t('set_header_logo_cleared_msg')
  });
}
async function adminResetHeaderBranding() {
  if (blockIfPimpinanReadOnly()) return;
  if (!headerBrandingUnlocked) return showToast(t('set_err_locked_title'), t('set_err_locked_header'), "warning");
  const comp = db.companies[db.activeAdminCompanyId]; if (!comp) return;
  await commitBrandingChange(comp, 'header', "", "", `Reset Header ${comp.id}`, {
    toastTitle: t('set_header_reset_title'), onChainMsg: t('set_header_reset_msg')
  });
}
function updateAdminHeroLogoPreview(url) {
  const trimmed = String(url || "").trim();
  const statusEl = $('admHeroLogoStatus');
  if (trimmed && !normalizeLogoUrl(trimmed)) {
    setLogoImgWithFallback($('admHeroLogoPreviewImg'), $('admHeroLogoPreviewFallback'), "");
    if (statusEl) {
      statusEl.className = 'text-[10px] text-rose-400';
      statusEl.innerText = t('branding_err_url_bad');
    }
    return;
  }
  setLogoImgWithFallback($('admHeroLogoPreviewImg'), $('admHeroLogoPreviewFallback'), trimmed, statusEl);
}
function previewAdminHeroLogoUrl() {
  updateAdminHeroLogoPreview($('admHeroLogoUrl')?.value || "");
}
async function adminSaveHeroBranding() {
  if (blockIfPimpinanReadOnly()) return;
  const comp = db.companies[db.activeAdminCompanyId]; if (!comp) return;
  const check = validateOnChainBrandingPayload($('admHeroName')?.value, $('admHeroLogoUrl')?.value);
  if (!check.ok) return showToast(t('set_err_hero_bad'), check.error, "warning");
  await commitBrandingChange(comp, 'hero', check.name, check.logoUrl, `Banner ${comp.id}`, {
    toastTitle: t('set_hero_saved_title'),
    onChainMsg: t('set_hero_saved_msg', { name: check.name || comp.id })
  });
}
async function adminClearHeroLogo() {
  if (blockIfPimpinanReadOnly()) return;
  const comp = db.companies[db.activeAdminCompanyId]; if (!comp) return;
  const curName = comp.heroCustomized ? String(comp.heroCompanyName || "").trim() : getHeroDisplayName(comp);
  await commitBrandingChange(comp, 'hero', curName, "", `Clear Banner Logo ${comp.id}`, {
    toastTitle: t('set_hero_logo_cleared_title'), onChainMsg: t('set_hero_logo_cleared_msg')
  });
}
async function adminResetHeroBranding() {
  if (blockIfPimpinanReadOnly()) return;
  const comp = db.companies[db.activeAdminCompanyId]; if (!comp) return;
  await commitBrandingChange(comp, 'hero', "", "", `Reset Banner ${comp.id}`, {
    toastTitle: t('set_hero_reset_title'), onChainMsg: t('set_hero_reset_msg')
  });
}
function adminSaveTapTargets() {
  if (blockIfPimpinanReadOnly()) return;
  const comp = db.companies[db.activeAdminCompanyId]; if (!comp) return;
  const pd = parseInt($('admTargetPatrolDaily')?.value, 10);
  if (isNaN(pd) || pd < 1 || pd > 5000) {
    return showToast(t('common_invalid_value'), t('set_patrol_invalid_msg'), "warning");
  }
  comp.tapTargets = normalizeTapTargets({ patrolDailyTarget: pd });
  saveStateToStorage();
  initAdminPanel();
  showToast(t('set_patrol_saved_title'), t('set_patrol_saved_msg', { summary: getTapTargetsSummaryText(comp) }), "success");
}
async function adminSaveShiftRule() {
  if (blockIfPimpinanReadOnly()) return;
  const comp = db.companies[db.activeAdminCompanyId]; if (!comp) return;
  const mode = Number($('admShiftModeSelect').value);
  const s1 = $('admShift1Time').value || "06:00", s2 = $('admShift2Time').value || (mode === 2 ? "17:00" : "14:00"), s3 = $('admShift3Time').value || "22:00";
  const tzOffset = getLocalTzOffsetInt8();
  const cur = comp.shiftRule || {};
  if (Number(cur.mode) === mode && cur.shift1Start === s1 && cur.shift2Start === s2 && (mode === 2 || cur.shift3Start === s3) && Number(cur.timezoneOffset) === tzOffset) {
    return showToast(t('common_no_changes'), t('set_shift_same_msg'), "info");
  }
  const txHash = await trySendOnChainTx("updateShiftRule", [mode, timeStrToMinutes(s1), timeStrToMinutes(s2), timeStrToMinutes(s3), tzOffset], "0", `Update Shift ${comp.id}`);
  if (txHash) { comp.shiftRule = { mode, shift1Start: s1, shift2Start: s2, shift3Start: s3, timezoneOffset: tzOffset }; saveStateToStorage(); initAdminPanel(); showToast(t('set_shift_saved_title'), getShiftSummaryText(comp), "success", txHash); }
}
async function adminSaveGasConfig() {
  if (blockIfPimpinanReadOnly()) return;
  const comp = db.companies[db.activeAdminCompanyId]; if (!comp) return;
  const maxGwei = parseFloat($('admMaxGasGwei').value), initFloat = parseFloat($('admInitGuardFloat').value);
  if (isNaN(maxGwei) || maxGwei <= 0) return showToast(t('common_invalid_value'), t('set_gas_invalid_gwei'), "warning");
  if (isNaN(initFloat) || initFloat < 0 || initFloat > 5000) return showToast(t('common_invalid_value'), t('set_gas_invalid_float'), "warning");
  if (Number(comp.maxGasPriceGwei) === maxGwei && Number(comp.initialGuardFloat) === initFloat) {
    return showToast(t('common_no_changes'), t('set_gas_same_msg'), "info");
  }
  const txHash = await trySendOnChainTx("updateGasConfig", [ethers.parseUnits(String(maxGwei), "gwei"), ethers.parseEther(String(initFloat))], "0", `Update Gas Config (${maxGwei} Gwei, Float ${initFloat} SHIDO)`);
  if (txHash) { comp.maxGasPriceGwei = maxGwei; comp.initialGuardFloat = initFloat; saveStateToStorage(); initAdminPanel(); showToast(t('set_gas_saved_title'), t('set_gas_saved_msg', { gas: maxGwei, float: initFloat }), "success", txHash); }
}
async function adminSaveSecurityConfig() {
  if (blockIfPimpinanReadOnly()) return;
  const comp = db.companies[db.activeAdminCompanyId]; if (!comp) return;
  const cdMin = parseInt($('admCooldownMin').value, 10), offHours = parseInt($('admMaxOfflineHours').value, 10);
  if (isNaN(cdMin) || cdMin < 0 || cdMin > 1440) return showToast(t('common_invalid_value'), t('set_sec_invalid_cd'), "warning");
  if (isNaN(offHours) || offHours < 1 || offHours > 168) return showToast(t('common_invalid_value'), t('set_sec_invalid_off'), "warning");
  const cdSec = cdMin * 60, offSec = offHours * 3600;
  if (Number(comp.nfcTapCooldownSec) === cdSec && Number(comp.maxOfflineAgeSec) === offSec) {
    return showToast(t('common_no_changes'), t('set_sec_same_msg'), "info");
  }
  const txHash = await trySendOnChainTx("updateSecurityConfig", [cdSec, offSec], "0", `Security Config (${cdMin}m, ${offHours}h)`);
  if (txHash) { comp.nfcTapCooldownSec = cdSec; comp.maxOfflineAgeSec = offSec; saveStateToStorage(); initAdminPanel(); showToast(t('set_sec_saved_title'), t('set_sec_saved_msg', { cd: cdMin, off: offHours }), "success", txHash); }
}
async function adminTopupGas() {
  if (blockIfPimpinanReadOnly()) return;
  const comp = db.companies[db.activeAdminCompanyId], val = parseFloat($('admTopupVal').value) || 0;
  if (!comp || val <= 0) return showToast(t('set_amt_invalid_title'), t('set_topup_need_pos'), "warning");
  const txHash = await trySendOnChainTx("depositGasTank", [], String(val), `Top-Up ${comp.id} (${val} SHIDO)`);
  if (txHash) {
    const fee = val * (db.platformFeeBps / 10000);
    db.platformFeeBalance += fee; db.totalPlatformRevenue += fee; comp.gasTank += (val - fee);
    saveStateToStorage(); initAdminPanel();
    showToast(t('set_topup_ok_title'), t('set_topup_ok_msg', { pct: (db.platformFeeBps / 100), fee: fee.toFixed(4), net: (val - fee).toFixed(4) }), "success", txHash);
  }
}
async function adminWithdrawGas() {
  if (blockIfPimpinanReadOnly()) return;
  const comp = db.companies[db.activeAdminCompanyId], val = parseFloat($('admTopupVal').value) || 0;
  if (!comp || val <= 0) return showToast(t('set_amt_invalid_title'), t('set_withdraw_need_pos'), "warning");
  if (comp.gasTank < val) return showToast(t('set_withdraw_insufficient_title'), t('set_withdraw_insufficient_msg', { val }), "warning");
  const txHash = await trySendOnChainTx("withdrawGasTank", [ethers.parseEther(String(val))], "0", `Withdraw ${val} SHIDO (${comp.id})`);
  if (txHash) { comp.gasTank = Math.max(0, comp.gasTank - val); saveStateToStorage(); initAdminPanel(); showToast(t('set_withdraw_ok_title'), t('set_withdraw_ok_msg', { val }), "info", txHash); }
}

function formatStandaloneLogStatus(l) {
  if (l.status !== 'TAPPED') {
    return Number(l.tapIntent) === 3 ? t('log_status_manual_forgot') : t('log_status_untapped');
  }
  if (l.isRotation || Number(l.tapIntent) === 1) return l.rotationLabel ? t('log_status_switch_fmt', { rot: l.rotationLabel }) : t('log_status_switch');
  if (Number(l.tapIntent) === 2) return t('log_status_depart');
  if (Number(l.tapIntent) === 3) return t('log_status_return');
  return t('log_status_tapped');
}

function buildStandaloneGuardDailyRows(comp, rep) {
  const targets = normalizeTapTargets(comp?.tapTargets);
  const chrono = [...(rep.logs || [])].sort((a, b) => `${a.dateKey} ${a.time}`.localeCompare(`${b.dateKey} ${b.time}`));
  const byDay = new Map();
  for (const l of chrono) {
    const arr = byDay.get(l.dateKey);
    if (arr) arr.push(l); else byDay.set(l.dateKey, [l]);
  }
  const todayStr = getCompanyLocalParts(comp).dateKey;
  return Array.from(byDay.entries()).reverse().map(([dKey, dLogs]) => {
    const trail = [];
    const roleSet = new Set();
    const shiftSet = new Set();
    const perNfcMap = new Map();
    const patrolNfcSet = new Set();
    const staticNfcSet = new Set();
    let hasPatrol = false, hasStatic = false, hasRot = false;
    let validCount = 0, untappedCount = 0, staticValidCount = 0;
    let depIntent2 = null, depFallbackPosko = null, lastRetIntent3 = null;

    for (const l of dLogs) {
      const isValid = l.status === 'TAPPED';
      const intent = Number(l.tapIntent || 0);
      const isPatrolRole = l.dutyNum === 2 || l.dutyType === 'Patroli' || l.dutyType === 'Patrol';
      const isStaticRole = l.dutyNum === 1 || l.dutyType === 'Statis' || l.dutyType === 'Static';
      roleSet.add(l.dutyType);
      shiftSet.add(l.shift);
      if (isPatrolRole) hasPatrol = true;
      if (isStaticRole) hasStatic = true;
      if (l.isRotation) hasRot = true;
      if (intent === 2 && !depIntent2) depIntent2 = l;
      if (l.isPosko && intent !== 3 && isValid && !depFallbackPosko) depFallbackPosko = l;
      if (intent === 3) lastRetIntent3 = l;

      if (isValid) {
        validCount++;
        if (!l.isPosko && trail[trail.length - 1] !== l.postName) trail.push(l.postName);
        if (isPatrolRole && !l.isPosko) patrolNfcSet.add(l.nfcHash);
        if (isStaticRole) { staticValidCount++; staticNfcSet.add(l.nfcHash); }
      } else {
        untappedCount++;
      }

      if (!l.isPosko) {
        const k = `${l.postName}|${l.nfcHash}`;
        let entry = perNfcMap.get(k);
        if (!entry) {
          entry = { postName: l.postName, nfcName: l.nfcName, dutyType: l.dutyType, shift: l.shift, validTimes: [], manualCount: 0 };
          perNfcMap.set(k, entry);
        }
        if (isValid) entry.validTimes.push(formatShortTime(l.time));
        else entry.manualCount++;
      }
    }

    const perNfcEntries = Array.from(perNfcMap.values());
    const dep = depIntent2 || depFallbackPosko;
    const depTapped = Boolean(dep && dep.status === 'TAPPED');
    const depShortTime = depTapped ? formatShortTime(dep.time) : '';
    const retState = lastRetIntent3
      ? (lastRetIntent3.status === 'TAPPED' ? 'TAPPED' : 'MANUAL')
      : (dKey < todayStr ? 'MANUAL' : 'ACTIVE');
    const retShortTime = retState === 'TAPPED' ? formatShortTime(lastRetIntent3.time) : '';
    const uniquePatrolPts = patrolNfcSet.size;
    const staticUniqueNfcs = staticNfcSet.size;

    const targetParts = [];
    if (hasPatrol) targetParts.push(t('admin_guard_patrol_target_str', { done: uniquePatrolPts, target: targets.patrolDailyTarget }));
    if (hasStatic) targetParts.push(t('admin_guard_static_target_str', { taps: staticValidCount, nfcs: staticUniqueNfcs }));
    const roleArr = Array.from(roleSet);
    const detailItems = perNfcEntries
      .filter(e => e.validTimes.length > 0)
      .map(e => `${e.postName} - ${e.nfcName} (${e.validTimes.length}x: ${e.validTimes.join(', ')})`);

    return {
      dateKey: dKey,
      roles: roleArr.join(' -> '),
      rolesUi: roleArr.join(' → '),
      shifts: Array.from(shiftSet).join(', '),
      hasPatrol,
      hasStatic,
      hasRot,
      depTapped,
      depShortTime,
      retState,
      retShortTime,
      departTxt: hasPatrol ? (depTapped ? t('admin_guard_tap_suffix', { time: depShortTime }) : t('admin_guard_manual_forgot')) : '-',
      returnTxt: hasPatrol ? (retState === 'TAPPED' ? t('admin_guard_tap_suffix', { time: retShortTime }) : (retState === 'ACTIVE' ? t('admin_guard_not_returned') : t('admin_guard_manual_forgot'))) : '-',
      uniquePatrolPts,
      staticValidCount,
      staticUniqueNfcs,
      targetProgress: targetParts.join(' | ') || '-',
      trailText: trail.join(' -> ') || '-',
      perNfcEntries,
      nfcDetailText: detailItems.length ? detailItems.join(' ; ') : '-',
      validCount,
      untappedCount
    };
  });
}

function buildRegionPostSummaryRows(comp, rep, maxDetailItems = 50) {
  const zoneNameByKey = new Map();
  for (const z of (comp.zones || [])) zoneNameByKey.set(toBytes32(z.id), z.name);
  const nfcsByPost = new Map();
  for (const n of (comp.nfcs || [])) {
    const pk = toBytes32(n.postId);
    const arr = nfcsByPost.get(pk);
    if (arr) arr.push(n); else nfcsByPost.set(pk, [n]);
  }
  const logsByPost = new Map();
  for (const l of (rep.logs || [])) {
    const pk = toBytes32(l.postId);
    const arr = logsByPost.get(pk);
    if (arr) arr.push(l); else logsByPost.set(pk, [l]);
  }
  const posts = rep.zoneId ? comp.posts.filter(p => sameEntityId(p.zoneId, rep.zoneId)) : comp.posts;
  return posts.map(p => {
    const pk = toBytes32(p.id);
    const pNfcs = nfcsByPost.get(pk) || [];
    const pLogs = logsByPost.get(pk) || [];
    const validHashSet = new Set();
    const guardSet = new Set();
    let validCount = 0;
    for (const l of pLogs) {
      guardSet.add(`${l.guardName} (${l.dutyType})`);
      if (l.status === 'TAPPED') {
        validCount++;
        validHashSet.add(toBytes32(normalizeNfcUid(l.nfcHash) || l.nfcHash));
      }
    }
    let covered = 0;
    for (const n of pNfcs) {
      if (validHashSet.has(toBytes32(normalizeNfcUid(n.hash) || n.hash))) covered++;
    }
    return {
      zoneName: zoneNameByKey.get(toBytes32(p.zoneId)) || '-',
      postName: p.name,
      coverageText: `${covered}/${pNfcs.length}`,
      validCount,
      issueCount: pLogs.length - validCount,
      detailText: buildPostNfcDetailPlainText(pNfcs, pLogs, maxDetailItems),
      guardsText: guardSet.size ? Array.from(guardSet).join(', ') : '-'
    };
  });
}

function buildPostNfcSummaryRows(comp, rep, groupSep = ' | ') {
  const logsByNfc = new Map();
  for (const l of (rep.logs || [])) {
    const nk = toBytes32(normalizeNfcUid(l.nfcHash) || l.nfcHash);
    const arr = logsByNfc.get(nk);
    if (arr) arr.push(l); else logsByNfc.set(nk, [l]);
  }
  const postNfcs = comp.nfcs.filter(n => sameEntityId(n.postId, rep.postId));
  return postNfcs.map(nfc => {
    const nLogs = logsByNfc.get(toBytes32(normalizeNfcUid(nfc.hash) || nfc.hash)) || [];
    const groups = buildNfcTimestampGroups(nLogs);
    const validCount = nLogs.reduce((acc, l) => acc + (l.status === 'TAPPED' ? 1 : 0), 0);
    const summary = groups.map(g => `${g.dateKey} ${g.shift} - ${g.guardName} (${g.validTimes.length}x: ${g.validTimes.join(', ')})`).join(groupSep) || t('admin_post_no_taps_period');
    return {
      nfcName: nfc.name,
      tagLabel: formatTagTypeLabel(nfc.tagType, isPoskoTag(nfc)),
      validCount,
      summary
    };
  });
}

function exportUnifiedReportCSV() {
  const comp = db.companies[db.activeAdminCompanyId]; if (!comp) return;
  const rep = computeUnifiedStandaloneReport(comp);
  const bujpName = getCompanyDisplayName(comp);
  const lines = [
    [t('csv_header_bujp'), bujpName, t('csv_header_mode'), rep.mode, t('csv_header_period'), rep.rangeLabel, t('csv_header_rules'), getTapTargetsSummaryText(comp)].map(escapeCsvCell).join(',')
  ];
  if (rep.mode === 'REGION') {
    const patrolCov = computeRegionPatrolCoverage(comp, rep);
    if (patrolCov.totalPatrolPoints > 0) {
      lines.push([t('csv_cov_heading'), `${patrolCov.coveredUniqueCount}/${patrolCov.totalPatrolPoints} (${patrolCov.coveragePct}%)`, t('csv_cov_guards'), patrolCov.activePatrolGuards, t('csv_cov_uncovered'), patrolCov.uncoveredPoints.length].map(escapeCsvCell).join(','));
    }
    lines.push('');
    lines.push([t('csv_sec_post')].map(escapeCsvCell).join(','));
    lines.push([t('admin_lbl_zone'), t('lbl_post'), t('admin_region_th_cov'), t('admin_kpi_valid_taps'), t('admin_period_col_issues'), t('admin_region_th_details'), t('admin_region_th_guards')].map(escapeCsvCell).join(','));
    buildRegionPostSummaryRows(comp, rep, 50).forEach(r => {
      lines.push([r.zoneName, r.postName, r.coverageText, r.validCount, r.issueCount, r.detailText, r.guardsText].map(escapeCsvCell).join(','));
    });
    lines.push('');
  } else if (rep.mode === 'POST') {
    lines.push('');
    lines.push([t('csv_sec_nfc')].map(escapeCsvCell).join(','));
    lines.push([t('admin_post_th_nfc'), 'Type', t('admin_post_th_total'), t('admin_post_th_times')].map(escapeCsvCell).join(','));
    buildPostNfcSummaryRows(comp, rep, ' | ').forEach(r => {
      lines.push([r.nfcName, r.tagLabel, r.validCount, r.summary].map(escapeCsvCell).join(','));
    });
    lines.push('');
  } else if (rep.mode === 'PERIOD') {
    const gran = resolvePeriodGranularity(rep.startDate, rep.endDate);
    const rollup = buildPeriodRollupRows(rep.logs, gran);
    lines.push('');
    lines.push([t('csv_sec_period_fmt', { gran: t(gran === 'YEARLY' ? 'csv_gran_year_upper' : 'csv_gran_month_upper') })].map(escapeCsvCell).join(','));
    lines.push([t('admin_lbl_period'), t('admin_period_col_days'), t('admin_period_col_guards'), t('admin_period_col_valid'), t('admin_period_col_issues'), `${t('admin_period_col_pct')} (%)`].map(escapeCsvCell).join(','));
    rollup.forEach(r => {
      lines.push([r.label, r.activeDays, r.activeGuards, r.validTaps, r.untapped, `${r.validPct}%`].map(escapeCsvCell).join(','));
    });
    lines.push('');
  } else if (rep.mode === 'GUARD') {
    const daily = buildStandaloneGuardDailyRows(comp, rep);
    lines.push('');
    lines.push([t('csv_sec_guard')].map(escapeCsvCell).join(','));
    lines.push([t('admin_guard_th_date'), t('admin_guard_th_role_shift'), t('admin_guard_th_summary'), t('btn_tap_depart'), t('btn_tap_return'), t('lbl_post'), t('admin_guard_th_points'), t('admin_kpi_valid_taps'), t('admin_period_col_issues')].map(escapeCsvCell).join(','));
    daily.forEach(d => {
      lines.push([d.dateKey, d.roles, d.targetProgress, d.departTxt, d.returnTxt, d.trailText, d.nfcDetailText, d.validCount, d.untappedCount].map(escapeCsvCell).join(','));
    });
    lines.push('');
  }
  lines.push([t('admin_guard_th_date'), t('admin_th_time'), t('admin_th_shift'), t('admin_lbl_zone'), t('lbl_post'), 'Type', t('lbl_nfc_point'), 'UID', t('admin_th_guard'), 'Role', t('admin_th_status'), t('admin_th_note')].map(escapeCsvCell).join(','));
  rep.logs.forEach(l => {
    lines.push([l.dateKey, l.time, l.shift, l.zoneName, l.postName, formatTagTypeLabel(l.tagType, l.isPosko), l.nfcName, l.nfcHash, l.guardName, l.dutyType, formatStandaloneLogStatus(l), l.note].map(escapeCsvCell).join(','));
  });
  const blobUrl = URL.createObjectURL(new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' }));
  const a = document.createElement('a'); a.href = blobUrl;
  a.download = `${t('csv_file_prefix')}_${rep.mode.toLowerCase()}_${comp.id}_${rep.startDate}_${rep.endDate}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
  showToast(t('csv_done_title'), t('csv_done_msg', { mode: rep.mode, rows: rep.logs.length }), "success");
}

function exportUnifiedReportPDF() {
  const comp = db.companies[db.activeAdminCompanyId]; if (!comp) return;
  const rep = computeUnifiedStandaloneReport(comp);
  const bujpName = getCompanyDisplayName(comp);
  if (!window.jspdf?.jsPDF) { window.print(); return; }
  const doc = new window.jspdf.jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  doc.setFontSize(13); doc.text(t('pdf_title_fmt', { name: bujpName.toUpperCase(), mode: rep.mode }), 14, 15);
  doc.setFontSize(9); doc.text(t('pdf_sub_fmt', { id: comp.id, range: rep.rangeLabel }), 14, 21);
  doc.text(t('pdf_meta_fmt', { valid: rep.validTaps, issues: rep.untapped, targets: getTapTargetsSummaryText(comp) }), 14, 26);
  let cursorY = 31;
  if (typeof doc.autoTable === 'function') {
    if (rep.mode === 'REGION') {
      const patrolCov = computeRegionPatrolCoverage(comp, rep);
      if (patrolCov.totalPatrolPoints > 0) {
        doc.setFontSize(8.5);
        doc.text(t('pdf_cov_fmt', { cov: patrolCov.coveredUniqueCount, total: patrolCov.totalPatrolPoints, pct: patrolCov.coveragePct, guards: patrolCov.activePatrolGuards }), 14, cursorY);
        cursorY += 5;
      }
      const postRows = buildRegionPostSummaryRows(comp, rep, 10);
      doc.autoTable({
        startY: cursorY,
        styles: { fontSize: 7.5 },
        head: [[t('admin_region_th_post'), t('admin_region_th_cov'), t('admin_region_th_details'), t('admin_region_th_guards')]],
        body: postRows.length ? postRows.map(r => [`${r.postName} (${r.zoneName})`, r.coverageText, r.detailText, r.guardsText]) : [['-', '-', '-', '-']]
      });
      cursorY = ((doc.lastAutoTable && doc.lastAutoTable.finalY) || cursorY) + 7;
    } else if (rep.mode === 'POST') {
      const nfcRows = buildPostNfcSummaryRows(comp, rep, '\n');
      doc.autoTable({
        startY: cursorY,
        styles: { fontSize: 7.5 },
        head: [[t('admin_post_th_nfc'), 'Type', t('admin_post_th_total'), t('admin_post_th_times')]],
        body: nfcRows.length ? nfcRows.map(r => [r.nfcName, r.tagLabel, `${r.validCount}x`, r.summary]) : [['-', '-', '-', '-']]
      });
      cursorY = ((doc.lastAutoTable && doc.lastAutoTable.finalY) || cursorY) + 7;
    } else if (rep.mode === 'PERIOD') {
      const gran = resolvePeriodGranularity(rep.startDate, rep.endDate);
      const rollup = buildPeriodRollupRows(rep.logs, gran);
      doc.autoTable({
        startY: cursorY,
        styles: { fontSize: 8 },
        head: [[t(gran === 'YEARLY' ? 'admin_unit_year_cap' : 'admin_unit_month_cap'), t('admin_period_col_days'), t('admin_period_col_guards'), t('admin_period_col_valid'), t('admin_period_col_issues'), t('admin_period_col_pct')]],
        body: rollup.length
          ? rollup.map(r => [r.label, `${r.activeDays} ${t('admin_unit_day_lc')}`, `${r.activeGuards} ${t('admin_unit_guard_lc')}`, String(r.validTaps), String(r.untapped), `${r.validPct}%`])
          : [['-', '-', '-', '-', '-', '-']]
      });
      cursorY = ((doc.lastAutoTable && doc.lastAutoTable.finalY) || cursorY) + 7;
    } else if (rep.mode === 'GUARD') {
      const daily = buildStandaloneGuardDailyRows(comp, rep);
      doc.autoTable({
        startY: cursorY,
        styles: { fontSize: 7.5 },
        head: [[t('admin_guard_th_date'), t('admin_guard_th_role_shift'), t('lbl_posko_patrol'), t('admin_guard_th_points'), t('admin_guard_th_valid')]],
        body: daily.length
          ? daily.map(d => [d.dateKey, `${d.roles}\n${d.targetProgress}`, d.departTxt === '-' ? '-' : `${t('admin_guard_dep_short', { val: d.departTxt })}\n${t('admin_guard_ret_short', { val: d.returnTxt })}`, d.nfcDetailText, `${d.validCount} / ${d.untappedCount}`])
          : [['-', '-', '-', '-', '-']]
      });
      cursorY = ((doc.lastAutoTable && doc.lastAutoTable.finalY) || cursorY) + 7;
    }
    const pdfDetailRows = rep.logs.slice(0, 500);
    doc.autoTable({
      startY: cursorY,
      styles: { fontSize: 7.5 },
      head: [[t('admin_th_time'), t('admin_th_location_nfc'), 'Type', t('admin_th_guard'), t('admin_th_status'), t('admin_th_note')]],
      body: pdfDetailRows.length ? pdfDetailRows.map(l => [`${l.dateKey} ${l.time}`, `${l.postName} - ${l.nfcName}`, formatTagTypeLabel(l.tagType, l.isPosko), `${l.guardName} (${l.dutyType})`, formatStandaloneLogStatus(l), l.note]) : [['-', t('admin_history_empty'), '-', '-', '-', '-']]
    });
  }
  const sigY = Math.min(255, ((doc.lastAutoTable && doc.lastAutoTable.finalY) || 60) + 18);
  doc.text(t('pdf_sig_left'), 20, sigY);
  doc.text(t('pdf_sig_right'), 130, sigY);
  doc.line(20, sigY + 18, 70, sigY + 18);
  doc.line(130, sigY + 18, 180, sigY + 18);
  doc.save(`${t('csv_file_prefix')}_${rep.mode.toLowerCase()}_${comp.id}_${rep.startDate}_${rep.endDate}.pdf`);
  showToast(t('pdf_done_title'), t('pdf_done_msg', { mode: rep.mode }), "success");
}

