// =========================================================================
// MySatpam.com — IvanGuard Enterprise V6.0 · Guard Login & Patrol Module
// =========================================================================
// =========================================================================
// 9. PORTAL HP SEKURITI (MODE MULTI-PERUSAHAAN TERTUTUP)
// =========================================================================
function renderGuardLoginTenantUI() {
  const banner = $('guardLockedTenantBanner');
  const compWrap = $('guardCompInputWrapper');
  const compInput = $('guardLoginCompInput');
  const hasLock = Boolean(lockedTenant?.id && EVM_ADDR_RE.test(String(lockedTenant?.adminWallet || '')));
  if (banner) banner.classList.toggle('hidden', !hasLock);
  if (compWrap) compWrap.classList.toggle('hidden', hasLock);
  if (hasLock) {
    const comp = db.companies[lockedTenant.id];
    if ($('lblGuardLockedTenantName')) {
      $('lblGuardLockedTenantName').innerText = comp ? getCompanyDisplayName(comp) : (lockedTenant.heroCompanyName || lockedTenant.headerBujpName || lockedTenant.name || lockedTenant.id);
    }
    if ($('lblGuardLockedTenantCode')) $('lblGuardLockedTenantCode').innerText = t('guard_code_pt_prefix', { id: lockedTenant.id });
    if (compInput) compInput.value = lockedTenant.id;
  }
  if ($('lblGuardPrivacyHint')) {
    $('lblGuardPrivacyHint').innerHTML = hasLock
      ? t('guard_privacy_hint_locked_login_html')
      : t('guard_privacy_hint_open_html');
  }
}

function populateGuardCompanySelect() {
  // Mode tertutup: sengaja TIDAK pernah mengisi dropdown / datalist daftar perusahaan
  renderGuardLoginTenantUI();
}

async function verifyGuardDirectlyOnChain(comp, user, pass) {
  if (!comp?.adminWallet || !EVM_ADDR_RE.test(comp.adminWallet)) return null;
  try {
    const prov = browserProvider || await ensureWorkingRpcProvider(false);
    const derivedAddr = deriveStealthWallet(comp.id, user, pass).address.toLowerCase();
    const gData = await fetchGuardRecordCompat(prov, comp.adminWallet, toBytes32(user));
    if (!gData?.isActive || !gData?.activeWallet) return null;
    if (String(gData.activeWallet).toLowerCase() !== derivedAddr) return null;
    const role = gData.role === 'pimpinan' ? 'pimpinan' : 'guard';
    if (role === 'pimpinan') {
      if (!Array.isArray(comp.leaders)) comp.leaders = [];
      let leader = comp.leaders.find(l => l.username.toLowerCase() === user);
      if (!leader) {
        leader = {
          username: user,
          name: gData.name || user,
          role: 'pimpinan',
          dutyUpdatedAt: Number(gData.dutyUpdatedAt || 0),
          stealthAddress: gData.activeWallet
        };
        comp.leaders.push(leader);
      } else {
        leader.role = 'pimpinan';
        leader.stealthAddress = gData.activeWallet;
        leader.name = gData.name || leader.name;
      }
      return leader;
    }
    let guard = comp.guards.find(g => g.username.toLowerCase() === user);
    if (!guard) {
      guard = {
        username: user,
        name: gData.name || user,
        role: 'guard',
        dutyType: Number(gData.dutyType || 0),
        currentZoneId: gData.currentZoneId !== ethers.ZeroHash ? gData.currentZoneId : "",
        currentPostId: gData.currentPostId !== ethers.ZeroHash ? gData.currentPostId : "",
        dutyUpdatedAt: Number(gData.dutyUpdatedAt || 0),
        stealthAddress: gData.activeWallet
      };
      comp.guards.push(guard);
    } else {
      guard.role = 'guard';
      guard.stealthAddress = gData.activeWallet;
      guard.name = gData.name || guard.name;
    }
    return guard;
  } catch (_) {
    return null;
  }
}

async function resolvePrivateGuardLoginOnChain(rawCompInput, user, pass) {
  if (SHIDOGUARD_CONTRACT_ADDRESS === ethers.ZeroAddress) return null;
  try {
    const prov = browserProvider || await ensureWorkingRpcProvider(false);
    const readC = getContract(prov);
    const userHash = toBytes32(user);
    const cleanInput = String(rawCompInput || '').trim();
    const upperCode = cleanInput.toUpperCase().replace(/\s+/g, '_');

    // 1) Jika satpam memasukkan langsung alamat wallet Admin (0x...), cek hanya 1 perusahaan itu
    const normInputAddr = normalizeEvmAddress(cleanInput);
    if (normInputAddr) {
      const { cData, snap } = await fetchCompanyHeaderCompat(prov, normInputAddr);
      if (!cData?.isRegistered) return null;
      const fallbackCode = `PT_${normInputAddr.slice(2, 8).toUpperCase()}`;
      const derived = deriveStealthWallet(fallbackCode, user, pass).address.toLowerCase();
      const gData = await fetchGuardRecordCompat(prov, normInputAddr, userHash);
      if (!gData?.isActive || String(gData.activeWallet || '').toLowerCase() !== derived) return null;
      const comp = createEmptyCompany(fallbackCode, cData.name || fallbackCode, normInputAddr);
      if (snap) applyCompanySnapshotV5(comp, snap);
      else applyCompanyHeaderFromChain(comp, cData);
      const role = gData.role === 'pimpinan' ? 'pimpinan' : 'guard';
      let account;
      if (role === 'pimpinan') {
        if (!Array.isArray(comp.leaders)) comp.leaders = [];
        account = comp.leaders.find(l => l.username === user) || {
          username: user, name: gData.name || user, role: 'pimpinan',
          dutyUpdatedAt: Number(gData.dutyUpdatedAt || 0), stealthAddress: gData.activeWallet
        };
        if (!comp.leaders.includes(account)) comp.leaders.push(account);
      } else {
        account = comp.guards.find(g => g.username === user) || {
          username: user, name: gData.name || user, role: 'guard', dutyType: Number(gData.dutyType || 0),
          currentZoneId: gData.currentZoneId !== ethers.ZeroHash ? gData.currentZoneId : "",
          currentPostId: gData.currentPostId !== ethers.ZeroHash ? gData.currentPostId : "",
          dutyUpdatedAt: Number(gData.dutyUpdatedAt || 0), stealthAddress: gData.activeWallet
        };
        if (!comp.guards.includes(account)) comp.guards.push(account);
      }
      return { comp, guard: account };
    }

    // 2) Verifikasi kriptografis paralel per batch (8 PT/batch) dengan early exit begitu cocok
    const stealthAddr = deriveStealthWallet(upperCode, user, pass).address;
    const [regList, ver] = await Promise.all([
      withTimeout(readC.getRegisteredCompanies(), 8000).catch(() => []),
      detectContractVersion(prov)
    ]);
    const BATCH_SIZE = 8;
    let matchedAddr = null;
    for (let i = 0; i < regList.length && !matchedAddr; i += BATCH_SIZE) {
      const chunk = regList.slice(i, i + BATCH_SIZE);
      const checks = await Promise.all(chunk.map(async addr => {
        const [mappedUserHash, mappedLeaderHash] = await Promise.all([
          withTimeout(readC.walletToUsernameHash(addr, stealthAddr), 6000).catch(() => ethers.ZeroHash),
          ver >= 6
            ? withTimeout(readC.leaderWalletToHash(addr, stealthAddr), 6000).catch(() => ethers.ZeroHash)
            : Promise.resolve(ethers.ZeroHash)
        ]);
        if (mappedUserHash && mappedUserHash.toLowerCase() === userHash.toLowerCase()) return addr;
        if (mappedLeaderHash && mappedLeaderHash.toLowerCase() === userHash.toLowerCase()) return addr;
        return null;
      }));
      matchedAddr = checks.find(Boolean) || null;
    }
    if (matchedAddr) {
      const [hdr, gData] = await Promise.all([
        fetchCompanyHeaderCompat(prov, matchedAddr),
        fetchGuardRecordCompat(prov, matchedAddr, userHash)
      ]);
      if (hdr.cData?.isRegistered && gData?.isActive) {
        const comp = createEmptyCompany(upperCode, hdr.cData.name || upperCode, matchedAddr);
        if (hdr.snap) applyCompanySnapshotV5(comp, hdr.snap);
        else applyCompanyHeaderFromChain(comp, hdr.cData);
        const role = gData.role === 'pimpinan' ? 'pimpinan' : 'guard';
        let account;
        if (role === 'pimpinan') {
          if (!Array.isArray(comp.leaders)) comp.leaders = [];
          account = comp.leaders.find(l => l.username === user) || {
            username: user, name: gData.name || user, role: 'pimpinan',
            dutyUpdatedAt: Number(gData.dutyUpdatedAt || 0), stealthAddress: gData.activeWallet
          };
          if (!comp.leaders.includes(account)) comp.leaders.push(account);
        } else {
          account = comp.guards.find(g => g.username === user) || {
            username: user, name: gData.name || user, role: 'guard', dutyType: Number(gData.dutyType || 0),
            currentZoneId: gData.currentZoneId !== ethers.ZeroHash ? gData.currentZoneId : "",
            currentPostId: gData.currentPostId !== ethers.ZeroHash ? gData.currentPostId : "",
            dutyUpdatedAt: Number(gData.dutyUpdatedAt || 0), stealthAddress: gData.activeWallet
          };
          if (!comp.guards.includes(account)) comp.guards.push(account);
        }
        return { comp, guard: account };
      }
    }
  } catch (_) {}
  return null;
}

async function guardLogin() {
  unlockNfcAudio();
  const rawComp = lockedTenant?.id ? lockedTenant.id : String($('guardLoginCompInput')?.value || '').trim();
  const user = String($('guardLoginUser')?.value || '').trim().toLowerCase();
  const pass = String($('guardLoginPass')?.value || '').trim();
  if (!rawComp || !user || !pass) return showToast(t('guard_login_title_fail'), t('guard_login_missing_all'), "warning");

  const btn = $('btnGuardLoginSubmit');
  const prevBtnHtml = btn ? btn.innerHTML : '';
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin mr-2"></i>${escapeHtml(t('guard_login_verifying'))}`;
  }

  try {
    const rawLower = rawComp.toLowerCase();
    let comp = lockedTenant?.id
      ? db.companies[lockedTenant.id]
      : Object.values(db.companies).find(c => c.id.toLowerCase() === rawLower || c.name.toLowerCase() === rawLower || c.adminWallet?.toLowerCase() === rawLower);
    let guard = comp
      ? ((comp.guards || []).find(g => g.username.toLowerCase() === user) || (comp.leaders || []).find(l => l.username.toLowerCase() === user))
      : null;

    if (comp && guard?.stealthAddress) {
      if (deriveStealthWallet(comp.id, user, pass).address.toLowerCase() !== guard.stealthAddress.toLowerCase()) {
        guard = null;
      }
    } else if (comp && comp.adminWallet) {
      guard = await verifyGuardDirectlyOnChain(comp, user, pass);
    }

    if (!comp && !lockedTenant?.id) {
      const resolved = await resolvePrivateGuardLoginOnChain(rawComp, user, pass);
      if (resolved?.comp && resolved?.guard) {
        comp = resolved.comp;
        guard = resolved.guard;
        db.companies[comp.id] = comp;
      }
    }

    if (!comp || !guard) {
      return showToast(t('guard_login_title_fail'), t('guard_login_invalid_creds'), "error");
    }

    // Kunci HP ini secara otomatis ke perusahaan satpam yang berhasil login (tertutup dari PT lain)
    if (comp.adminWallet) {
      saveLockedTenant({
        id: comp.id,
        adminWallet: comp.adminWallet,
        name: comp.name,
        headerBujpName: comp.headerBujpName,
        headerBujpLogoUrl: comp.headerBujpLogoUrl,
        heroCompanyName: comp.heroCompanyName,
        heroCompanyLogoUrl: comp.heroCompanyLogoUrl
      });
    }
    guard.username = String(guard.username || user).trim().toLowerCase();
    const accountRole = guard.role === 'pimpinan' ? 'pimpinan' : 'guard';
    const stealthWallet = deriveStealthWallet(comp.id, guard.username, pass);
    guard.stealthAddress = guard.stealthAddress || stealthWallet.address;
    saveGuardSession({
      compId: comp.id,
      authCompId: comp.id,
      adminWallet: comp.adminWallet || "",
      username: guard.username,
      guardName: guard.name || guard.username,
      role: accountRole,
      stealthAddress: guard.stealthAddress,
      stealthKey: accountRole === 'pimpinan' ? "" : stealthWallet.privateKey
    });
    enforcePrivateDeviceIsolation();
    saveStateToStorage();

    if ($('guardLoginPass')) $('guardLoginPass').value = '';
    if (accountRole === 'pimpinan') {
      navigateIvgPage('pimpinan');
      return;
    }
    if (IVG_PAGE === 'login' || !$('guardPatrolBox')) {
      navigateIvgPage('satpam');
      return;
    }
    $('guardLoginBox')?.classList.add('hidden');
    $('guardPatrolBox')?.classList.remove('hidden');
    if ($('guardPatrolBox')) playViewEnterAnimation($('guardPatrolBox'));
    renderGuardLoginTenantUI();
    applyBujpBrandingUI(comp);
    startClockTicker(); initGuardSelectors(); refreshGuardView();
    if (db.isOnline && db.offlineQueue.length) processOfflineQueue();
    else if (db.isOnline) syncFromSmartContract(false);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = prevBtnHtml;
    }
  }
}

function guardLogout() {
  saveGuardSession(null); stopClockTicker();
  if (activeNdefAbortCtrl) { try { activeNdefAbortCtrl.abort(); } catch (_) {} activeNdefAbortCtrl = null; }
  if (activeNdefReader) { activeNdefReader.onreading = null; activeNdefReader.onreadingerror = null; activeNdefReader = null; }
  document.documentElement.classList.remove('ivg-has-guard-session');
  if (IVG_PAGE === 'satpam' || IVG_PAGE === 'pimpinan' || !$('guardLoginBox')) {
    navigateIvgPage('login');
    return;
  }
  $('guardLoginBox')?.classList.remove('hidden');
  $('guardPatrolBox')?.classList.add('hidden');
  if ($('guardLoginBox')) playViewEnterAnimation($('guardLoginBox'));
  guardClockDetailManualOpen = false;
  toggleGuardAccordion('manualLocation', false);
  toggleGuardAccordion('untappedReport', false);
}

function toggleGuardAccordion(section, forceOpen) {
  const map = {
    manualLocation: { panel: 'panelManualLocation', btn: 'btnToggleManualLocation', icon: 'iconManualLocation' },
    untappedReport: { panel: 'panelUntappedReport', btn: 'btnToggleUntappedReport', icon: 'iconUntappedReport' }
  };
  const cfg = map[section];
  if (!cfg) return;
  const panel = $(cfg.panel);
  const btn = $(cfg.btn);
  const icon = $(cfg.icon);
  if (!panel) return;
  const shouldOpen = typeof forceOpen === 'boolean' ? forceOpen : panel.classList.contains('hidden');
  panel.classList.toggle('hidden', !shouldOpen);
  if (btn) btn.setAttribute('aria-expanded', shouldOpen ? 'true' : 'false');
  if (icon) icon.style.transform = shouldOpen ? 'rotate(180deg)' : 'rotate(0deg)';
  if (shouldOpen && section === 'untappedReport') {
    updateManualSelectionPreview();
    updateUntappedCharCount();
    setTimeout(() => $('txtUntappedReason')?.focus(), 40);
  }
}

function updateManualSelectionPreview() {
  const postSel = $('guardManualPost');
  const nfcSel = $('guardManualNfcSelect');
  const postTxt = postSel?.selectedOptions?.[0]?.textContent?.trim() || '';
  const nfcTxt = nfcSel?.selectedOptions?.[0]?.textContent?.trim() || '';
  const combined = [postTxt, nfcTxt].filter(Boolean).join(' · ');
  if ($('lblManualSelectionPreview')) {
    $('lblManualSelectionPreview').innerText = combined || t('guard_manual_pick_all');
  }
  if ($('lblUntappedTargetPreview')) {
    $('lblUntappedTargetPreview').innerText = combined || t('guard_manual_not_selected');
  }
}

function updateUntappedCharCount() {
  const el = $('lblUntappedCharCount');
  const input = $('txtUntappedReason');
  if (!el || !input) return;
  const bytes = utf8ByteLength(input.value || '');
  el.innerText = `${bytes}/256`;
  el.className = bytes > 256 ? 'font-mono text-rose-400 font-semibold tabular-nums' : 'font-mono text-slate-500 tabular-nums';
}

function initGuardSelectors() {
  if (!activeGuardSession) return;
  const comp = db.companies[activeGuardSession.compId];
  const guard = findActiveGuard(comp, activeGuardSession);
  if (!comp || !guard) return;
  $('guardManualZone').innerHTML = (comp.zones || []).map(z => `<option value="${escapeAttr(z.id)}" ${z.id === guard.currentZoneId ? 'selected' : ''}>${escapeHtml(z.name)}</option>`).join('');
  onGuardManualZoneChange(guard.currentPostId);
}
function onGuardManualZoneChange(defPostId) {
  if (!activeGuardSession) return;
  const comp = db.companies[activeGuardSession.compId];
  if (!comp) return;
  const zId = $('guardManualZone').value;
  $('guardManualPost').innerHTML = (comp.posts || []).filter(p => p.zoneId === zId).map(p => `<option value="${escapeAttr(p.id)}" ${p.id === defPostId ? 'selected' : ''}>${escapeHtml(p.name)}</option>`).join('');
  onGuardManualPostChange();
}
function onGuardManualPostChange() {
  if (!activeGuardSession) return;
  const comp = db.companies[activeGuardSession.compId];
  if (!comp) return;
  const pId = $('guardManualPost').value;
  $('guardManualNfcSelect').innerHTML = (comp.nfcs || []).filter(n => n.postId === pId).map(n => `<option value="${escapeAttr(n.hash)}">${escapeHtml(n.name)}</option>`).join('');
  updateManualSelectionPreview();
}


function setGuardTapIntent(intent) {
  activeGuardTapIntent = Number(intent || 0);
  const isPoskoMode = activeGuardTapIntent === 2 || activeGuardTapIntent === 3;
  if ($('btnCancelPoskoMode')) {
    $('btnCancelPoskoMode').classList.toggle('hidden', !isPoskoMode);
  }
  if ($('lblTapIntentTitle')) {
    $('lblTapIntentTitle').innerText = activeGuardTapIntent === 2
      ? t('tap_depart_title')
      : (activeGuardTapIntent === 3
        ? t('tap_return_title')
        : t('tap_ready_title'));
  }
  if ($('lblTapIntentHint')) {
    $('lblTapIntentHint').innerText = activeGuardTapIntent === 2
      ? t('guard_intent_depart_hint')
      : (activeGuardTapIntent === 3
        ? t('guard_intent_return_hint')
        : t('tap_ready_hint'));
  }
}

function setGuardPoskoScanMode(intent) {
  setGuardTapIntent(intent);
  showToast(
    t(intent === 2 ? 'guard_posko_toast_depart_title' : 'guard_posko_toast_return_title'),
    t('guard_posko_toast_msg'),
    "info"
  );
}

function openSmartSwitchModal({ serial, nfc, evalRes, targetLabel }) {
  pendingSmartSwitch = { serial, confirmIntent: Number(evalRes.confirmIntent || 1) };
  if ($('lblSmartSwitchTitle')) $('lblSmartSwitchTitle').innerText = evalRes.confirmTitle || t('guard_smart_switch_fallback_title');
  if ($('lblSmartSwitchDetail')) $('lblSmartSwitchDetail').innerText = evalRes.confirmDetail || t('guard_smart_switch_fallback_detail');
  if ($('lblSmartSwitchNfc')) $('lblSmartSwitchNfc').innerText = `${nfc.name} (${formatNfcRoleLabel(nfc)})`;
  if ($('lblSmartSwitchTarget')) $('lblSmartSwitchTarget').innerText = targetLabel || "-";
  $('modalSmartSwitchDuty')?.classList.remove('hidden');
}

function cancelSmartSwitchDuty() {
  pendingSmartSwitch = null;
  $('modalSmartSwitchDuty')?.classList.add('hidden');
}

async function confirmSmartSwitchDuty() {
  const pending = pendingSmartSwitch;
  cancelSmartSwitchDuty();
  if (!pending?.serial) return;
  await executePhysicalNfcTap(pending.serial, pending.confirmIntent || 1);
}

function evaluateGuardNfcTap(comp, guard, nfc, isPhysicallyTapped = true, tapIntent = 0) {
  if (!comp || !guard || !nfc) return { allowed: false, code: "NFC_INACTIVE", message: t('eval_err_invalid_point') };
  const tagType = Number(nfc.tagType ?? 1);
  const role = getNfcRole(nfc);
  const dutyType = Number(guard.dutyType ?? 0);
  const intent = Number(tapIntent ?? 0);
  const pName = comp.posts.find(p => p.id === nfc.postId)?.name || t('common_post_default');
  const zName = comp.zones.find(z => z.id === nfc.zoneId)?.name || t('common_zone_default');
  const curPostName = comp.posts.find(p => p.id === guard.currentPostId)?.name || t('guard_active_post_default');
  const curZoneName = comp.zones.find(z => z.id === guard.currentZoneId)?.name || t('guard_active_zone_default');

  // 1. Confirmed Smart Rotation (INTENT_SWITCH_DUTY = 1)
  if (intent === 1) {
    if (!isPhysicallyTapped) return { allowed: false, code: "PHYSICAL_TAP_REQUIRED_FOR_ROTATION", message: t('eval_err_phys_rot_req') };
    if (tagType === 0) return { allowed: false, code: "MASTER_TAG_REQUIRED", message: t('eval_err_sub_not_master', { name: nfc.name }) };
    if (tagType === 2) {
      return { allowed: true, isRotation: true, nextDutyType: 2, nextZoneId: nfc.zoneId, nextPostId: nfc.postId, rotationLabel: t('eval_rot_to_patrol_arrow', { zone: zName }) };
    }
    return { allowed: true, isRotation: true, nextDutyType: 1, nextZoneId: nfc.zoneId, nextPostId: nfc.postId, rotationLabel: t('eval_rot_to_static_arrow', { post: pName }) };
  }

  // 2. Log Posko Utama Patroli: Berangkat (2) / Pulang (3) termasuk manual Lupa Tap
  if (intent === 2 || intent === 3) {
    if (role !== 'PATROL_POSKO') return { allowed: false, code: "PATROL_MASTER_TAG_REQUIRED", message: t('eval_err_posko_not_match', { name: nfc.name }) };
    if (dutyType === 0) {
      if (!isPhysicallyTapped) return { allowed: false, code: "PHYSICAL_TAP_REQUIRED_FOR_ROTATION", message: t('eval_err_day1_posko_phys') };
      return { allowed: true, isRotation: true, nextDutyType: 2, nextZoneId: nfc.zoneId, nextPostId: nfc.postId, rotationLabel: t('eval_rot_start_patrol_arrow', { zone: zName }) };
    }
    if (dutyType !== 2) {
      if (isPhysicallyTapped) {
        return {
          allowed: false, needsConfirmation: true, confirmIntent: 1,
          confirmTitle: t('eval_confirm_to_patrol_title', { zone: zName }),
          confirmDetail: t('eval_confirm_to_patrol_detail', { curPost: curPostName, zone: zName })
        };
      }
      return { allowed: false, code: "OUT_OF_GUARD_SCOPE", message: t('eval_err_static_posko_phys') };
    }
    if (guard.currentZoneId && nfc.zoneId !== guard.currentZoneId) {
      if (isPhysicallyTapped) {
        return {
          allowed: false, needsConfirmation: true, confirmIntent: 1,
          confirmTitle: t('eval_confirm_patrol_zone_title', { zone: zName }),
          confirmDetail: t('eval_confirm_patrol_zone_detail', { curZone: curZoneName, zone: zName })
        };
      }
      return { allowed: false, code: "OUT_OF_GUARD_SCOPE", message: t('eval_err_posko_out_zone', { curZone: curZoneName }) };
    }
    return { allowed: true, isRotation: false, nextDutyType: 2, nextZoneId: nfc.zoneId, nextPostId: nfc.postId };
  }

  // 3. Scan Harian Normal (INTENT_NORMAL = 0 — Smart Confirmation Opsi 1)
  if (dutyType === 0) {
    if (!isPhysicallyTapped) return { allowed: false, code: "PHYSICAL_TAP_REQUIRED_FOR_ROTATION", message: t('eval_err_no_duty_phys') };
    if (tagType === 0) return { allowed: false, code: "MASTER_TAG_REQUIRED", message: t('eval_err_day1_master_req') };
    if (tagType === 2) return { allowed: true, isRotation: true, nextDutyType: 2, nextZoneId: nfc.zoneId, nextPostId: nfc.postId, rotationLabel: t('eval_rot_start_patrol_arrow', { zone: zName }) };
    return { allowed: true, isRotation: true, nextDutyType: 1, nextZoneId: nfc.zoneId, nextPostId: nfc.postId, rotationLabel: t('eval_rot_start_static_arrow', { post: pName }) };
  }

  // 3b. Guard PATROLI: hanya tap tagType === 2 (Posko Utama & Titik Patroli Pos) di wilayahnya.
  //     Tap TAG_POST_MASTER (1) => ZERO AMBIGUITY -> Smart Confirmation pindah ke Statis!
  if (dutyType === 2) {
    if (tagType === 0) return { allowed: false, code: "PATROL_MASTER_ONLY", message: t('eval_err_patrol_sub_tag', { name: nfc.name }) };
    if (tagType === 1) {
      if (isPhysicallyTapped) {
        return {
          allowed: false, needsConfirmation: true, confirmIntent: 1,
          confirmTitle: t('eval_confirm_patrol_to_static_title', { post: pName }),
          confirmDetail: t('eval_confirm_patrol_to_static_detail', { curZone: curZoneName, name: nfc.name, post: pName, zone: zName })
        };
      }
      return { allowed: false, code: "OUT_OF_GUARD_SCOPE", message: t('eval_err_patrol_tap_master_nonphys', { name: nfc.name }) };
    }
    if (guard.currentZoneId && nfc.zoneId !== guard.currentZoneId) {
      if (isPhysicallyTapped) {
        return {
          allowed: false, needsConfirmation: true, confirmIntent: 1,
          confirmTitle: t('eval_confirm_patrol_zone_title', { zone: zName }),
          confirmDetail: t('eval_confirm_patrol_zone_detail_switch', { curZone: curZoneName, zone: zName })
        };
      }
      return { allowed: false, code: "OUT_OF_GUARD_SCOPE", message: t('eval_err_point_out_zone', { name: nfc.name, curZone: curZoneName }) };
    }
    return { allowed: true, isRotation: false, nextDutyType: 2, nextZoneId: guard.currentZoneId || nfc.zoneId, nextPostId: nfc.postId };
  }

  // 3c. Guard STATIS belum punya pos aktif
  if (!guard.currentPostId) {
    if (!isPhysicallyTapped) return { allowed: false, code: "PHYSICAL_TAP_REQUIRED_FOR_ROTATION", message: t('eval_err_static_nopost_phys') };
    if (tagType === 2) {
      return {
        allowed: false, needsConfirmation: true, confirmIntent: 1,
        confirmTitle: t('eval_confirm_to_patrol_title', { zone: zName }),
        confirmDetail: t('eval_confirm_static_nopost_to_patrol_detail', { zone: zName })
      };
    }
    if (tagType !== 1) return { allowed: false, code: "MASTER_TAG_REQUIRED", message: t('eval_err_tap_master_before_sub') };
    return { allowed: true, isRotation: true, nextDutyType: 1, nextZoneId: nfc.zoneId, nextPostId: nfc.postId, rotationLabel: t('eval_rot_start_static_short', { post: pName }) };
  }

  // 3d. Guard STATIS sudah punya pos aktif
  if (tagType === 2) {
    if (isPhysicallyTapped) {
      return {
        allowed: false, needsConfirmation: true, confirmIntent: 1,
        confirmTitle: t('eval_confirm_to_patrol_title', { zone: zName }),
        confirmDetail: t('eval_confirm_static_to_patrol_detail', { curPost: curPostName, zone: zName })
      };
    }
    return { allowed: false, code: "OUT_OF_GUARD_SCOPE", message: t('eval_err_static_tap_patrol_phys', { curPost: curPostName }) };
  }
  if (nfc.postId !== guard.currentPostId || nfc.zoneId !== guard.currentZoneId) {
    if (tagType === 1 && isPhysicallyTapped) {
      return {
        allowed: false, needsConfirmation: true, confirmIntent: 1,
        confirmTitle: t('eval_confirm_move_post_title', { post: pName }),
        confirmDetail: t('eval_confirm_move_post_detail', { curPost: curPostName, curZone: curZoneName, post: pName, zone: zName })
      };
    }
    return { allowed: false, code: "OUT_OF_GUARD_SCOPE", message: t('eval_err_static_other_post', { curPost: curPostName }) };
  }
  return { allowed: true, isRotation: false, nextDutyType: 1, nextZoneId: nfc.zoneId, nextPostId: nfc.postId };
}

function getGuardRequiredNfcs(comp, guard) {
  if (!comp || !guard) return [];
  const dutyType = Number(guard.dutyType || 0);
  if (dutyType === 2) return comp.nfcs.filter(n => Number(n.tagType) === 2 && (!guard.currentZoneId || n.zoneId === guard.currentZoneId));
  if (dutyType === 1 && guard.currentPostId) return comp.nfcs.filter(n => n.postId === guard.currentPostId && n.zoneId === guard.currentZoneId && Number(n.tagType) !== 2);
  return [];
}


function refreshGuardView() {
  if (!activeGuardSession) return;
  const comp = db.companies[activeGuardSession.compId];
  const guard = findActiveGuard(comp, activeGuardSession);
  if (!comp || !guard) return;
  if (!comp.guardDailyRecords) comp.guardDailyRecords = {};
  comp.tapTargets = normalizeTapTargets(comp.tapTargets);

  const todayKey = getCompanyLocalParts(comp).dateKey;
  const dutyType = Number(guard.dutyType || 0);
  const scopeSummary = getGuardScopeSummary(comp, guard);
  const activeShiftIdx = detectCompanyShiftIndex(comp);
  const activeShiftLabel = formatShiftLabel(comp, activeShiftIdx);
  const patrolDailyTarget = comp.tapTargets.patrolDailyTarget;
  const gUserLower = guard.username.toLowerCase();
  const displayName = getCompanyDisplayName(comp);

  if ($('guardPhoneTitle')) $('guardPhoneTitle').innerText = displayName;
  $('lblActiveGuardName').innerText = `${guard.name} (${guard.username})`;
  $('lblActiveGuardComp').innerText = displayName;
  $('lblActiveGuardLocation').innerText = scopeSummary;
  $('lblActiveGuardShift').innerText = activeShiftLabel;
  $('lblGuardReportDateBadge').innerText = todayKey;
  applyBujpBrandingUI(comp);
  $('lblGuardScopeSubtitle').innerText = dutyType === 2
    ? t('guard_subtitle_patrol_dyn', { target: patrolDailyTarget })
    : (dutyType === 1 && guard.currentPostId
      ? t('guard_subtitle_static_dyn', { post: comp.posts.find(p => p.id === guard.currentPostId)?.name || t('common_post_default') })
      : t('guard_subtitle_unassigned'));
  setGuardTapIntent(activeGuardTapIntent);

  const poskoTag = comp.nfcs.find(n => isPoskoTag(n) && (!guard.currentZoneId || n.zoneId === guard.currentZoneId)) || comp.nfcs.find(n => isPoskoTag(n));
  if ($('boxGuardPoskoPatrol')) {
    const showPosko = dutyType === 2 && Boolean(poskoTag);
    $('boxGuardPoskoPatrol').classList.toggle('hidden', !showPosko);
    if (showPosko && $('lblPoskoTagName')) $('lblPoskoTagName').innerText = poskoTag.name;
  }

  const myNfcs = getGuardRequiredNfcs(comp, guard);
  const todayAllLogs = (comp.allHistoryLogs || []).filter(h => h.dateKey === todayKey);
  const myTodayByNfc = new Map();
  const anyTodayTappedSet = new Set();
  const anyTodayLastByNfc = new Map();

  const extractLogUser = gStr => (String(gStr || '').match(/\(([^)]+)\)/)?.[1] || String(gStr || '')).trim().toLowerCase();
  todayAllLogs.forEach(h => {
    const nhRaw = normalizeNfcUid(h.nfcHash || '');
    if (!nhRaw) return;
    const nh = toBytes32(nhRaw);
    const u = extractLogUser(h.guard);
    if (h.status === 'TAPPED') {
      anyTodayTappedSet.add(nh);
      if (!anyTodayLastByNfc.has(nh)) anyTodayLastByNfc.set(nh, h);
    }
    if (u === gUserLower) {
      if (!myTodayByNfc.has(nh)) myTodayByNfc.set(nh, []);
      myTodayByNfc.get(nh).push({
        status: h.status || 'TAPPED',
        time: h.time || '-',
        shift: h.shift || activeShiftLabel,
        note: h.note || '-',
        guardName: h.guard || `${guard.name} (${guard.username})`
      });
    }
  });

  myNfcs.forEach(nfc => {
    const nh = toBytes32(normalizeNfcUid(nfc.hash) || nfc.hash);
    const rec = comp.guardDailyRecords[guardDailyKey(guard.username, nfc.hash, todayKey)];
    if (rec) {
      const arr = myTodayByNfc.get(nh) || [];
      const exists = arr.some(x => formatShortTime(x.time) === formatShortTime(rec.time) && x.status === rec.status);
      if (!exists) {
        arr.push({
          status: rec.status || 'TAPPED',
          time: rec.time || '-',
          shift: rec.shift || activeShiftLabel,
          note: rec.note || nfc.defaultTapNote,
          guardName: rec.guardName || `${guard.name} (${guard.username})`
        });
      }
      myTodayByNfc.set(nh, arr);
    }
    if (nfc.dailyRecords?.[todayKey]?.status === 'TAPPED') {
      anyTodayTappedSet.add(nh);
    }
  });

  const postNameById = new Map((comp.posts || []).map(p => [p.id, p.name || '-']));
  const myTappedNfcSet = new Set();
  myTodayByNfc.forEach((arr, nh) => {
    if (arr.some(x => x.status === 'TAPPED')) myTappedNfcSet.add(nh);
  });

  const renderRoleText = nfc => {
    const role = getNfcRole(nfc);
    if (role === 'PATROL_POSKO') return t('guard_role_patrol_posko');
    if (role === 'PATROL_POINT') return t('guard_role_patrol_point');
    if (role === 'POST_MASTER') return t('guard_role_post_master');
    return t('guard_role_post_sub');
  };

  const filterBox = $('boxGuardPatrolFilter');
  if (dutyType === 2) {
    if (filterBox) filterBox.classList.remove('hidden');
    const activeBtnCls = "min-h-[36px] px-2 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-bold transition";
    const idleBtnCls = "min-h-[36px] px-2 py-1.5 rounded-lg text-slate-300 hover:text-white transition";
    if ($('btnPatrolFilterUncovered')) $('btnPatrolFilterUncovered').className = guardPatrolListFilter === 'UNCOVERED' ? activeBtnCls : idleBtnCls;
    if ($('btnPatrolFilterMine')) $('btnPatrolFilterMine').className = guardPatrolListFilter === 'MINE' ? activeBtnCls : idleBtnCls;
    if ($('btnPatrolFilterAll')) $('btnPatrolFilterAll').className = guardPatrolListFilter === 'ALL' ? activeBtnCls : idleBtnCls;

    const patrolPoints = myNfcs.filter(n => !isPoskoTag(n));
    let myUniquePatrolPoints = 0;
    let zoneCoveredTodayCount = 0;
    const searchQ = String($('inputGuardPatrolSearch')?.value || '').trim().toLowerCase();
    const filtered = [];
    for (const nfc of patrolPoints) {
      const nh = toBytes32(normalizeNfcUid(nfc.hash) || nfc.hash);
      const myDone = myTappedNfcSet.has(nh);
      const anyDone = anyTodayTappedSet.has(nh);
      if (myDone) myUniquePatrolPoints++;
      if (anyDone) zoneCoveredTodayCount++;
      if (guardPatrolListFilter === 'UNCOVERED' && anyDone) continue;
      if (guardPatrolListFilter === 'MINE' && !myDone) continue;
      if (searchQ) {
        const pName = (postNameById.get(nfc.postId) || '').toLowerCase();
        if (!nfc.name.toLowerCase().includes(searchQ) && !pName.includes(searchQ) && !nfc.hash.toLowerCase().includes(searchQ)) continue;
      }
      filtered.push(nfc);
    }
    const zoneUncoveredCount = Math.max(0, patrolPoints.length - zoneCoveredTodayCount);

    if ($('lblGuardPatrolCoverageInfo')) {
      const pctZone = patrolPoints.length ? Math.round((zoneCoveredTodayCount / patrolPoints.length) * 100) : 0;
      $('lblGuardPatrolCoverageInfo').innerText = t('guard_patrol_coverage_line', {
        covered: zoneCoveredTodayCount,
        total: patrolPoints.length,
        pct: pctZone,
        remaining: zoneUncoveredCount,
        mine: myUniquePatrolPoints,
        target: patrolDailyTarget
      });
    }

    const MAX_RENDER = 60;
    const slice = filtered.slice(0, MAX_RENDER);
    if (patrolPoints.length === 0) {
      $('guardDailyReportContainer').innerHTML = `<div class="p-4 text-center text-amber-300 text-xs bg-amber-500/10 border border-amber-500/25 rounded-xl">${escapeHtml(t('guard_patrol_none_in_zone'))}</div>`;
    } else if (slice.length === 0) {
      const emptyMsg = guardPatrolListFilter === 'UNCOVERED'
        ? (searchQ ? t('guard_patrol_empty_uncovered_q', { q: escapeHtml(searchQ) }) : t('guard_patrol_empty_uncovered_all'))
        : (guardPatrolListFilter === 'MINE' ? t('guard_patrol_empty_mine') : t('guard_patrol_empty_q', { q: escapeHtml(searchQ) }));
      $('guardDailyReportContainer').innerHTML = `<div class="p-4 text-center text-slate-400 text-xs bg-slate-900/70 border border-slate-800 rounded-xl">${emptyMsg}</div>`;
    } else {
      const cardsHtml = slice.map(nfc => {
        const nh = toBytes32(normalizeNfcUid(nfc.hash) || nfc.hash);
        const pName = postNameById.get(nfc.postId) || "-";
        const myLogs = [...(myTodayByNfc.get(nh) || [])].sort((a, b) => a.time.localeCompare(b.time));
        const myValid = myLogs.filter(x => x.status === 'TAPPED');
        const anyDone = anyTodayTappedSet.has(nh);
        if (myValid.length > 0) {
          const timesTxt = myValid.map(x => escapeHtml(formatShortTime(x.time))).join(' · ');
          return `<div class="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-1 text-xs"><div class="flex justify-between items-start gap-2"><div class="min-w-0"><p class="font-bold text-white truncate">${escapeHtml(nfc.name)}</p><p class="text-[11px] text-slate-400 truncate">${escapeHtml(pName)} · ${escapeHtml(renderRoleText(nfc))}</p></div><span class="text-emerald-400 font-mono text-[11px] font-bold shrink-0 tabular-nums">${escapeHtml(t('guard_card_taps_badge', { count: myValid.length }))}</span></div><div class="text-[11px] text-emerald-300/90 font-mono tabular-nums">${escapeHtml(t('guard_card_time_label', { times: '' })).trim()} ${timesTxt}</div></div>`;
        }
        if (anyDone) {
          const other = anyTodayLastByNfc.get(nh);
          const otherGuardLabel = t('guard_patrol_other_guard');
          const otherTxt = other ? `${other.guard || otherGuardLabel} (${formatShortTime(other.time)})` : otherGuardLabel;
          return `<div class="p-3 rounded-xl bg-sky-500/10 border border-sky-500/25 flex justify-between items-center gap-2 text-xs"><div class="min-w-0"><p class="font-bold text-slate-100 truncate">${escapeHtml(nfc.name)}</p><p class="text-[11px] text-slate-400 truncate">${escapeHtml(pName)} · ${escapeHtml(t('guard_patrol_tapped_by', { by: otherTxt }))}</p></div><span class="text-sky-300 text-[11px] font-semibold shrink-0">${escapeHtml(t('guard_patrol_badge_covered'))}</span></div>`;
        }
        return `<div class="p-3 rounded-xl bg-slate-900 border border-slate-800 flex justify-between items-center gap-2 text-xs"><div class="min-w-0"><p class="font-bold text-slate-100 truncate">${escapeHtml(nfc.name)}</p><p class="text-[11px] text-slate-400 truncate">${escapeHtml(pName)} · ${escapeHtml(renderRoleText(nfc))}</p></div><span class="text-amber-300 text-[11px] font-semibold shrink-0">${escapeHtml(t('guard_patrol_badge_untapped'))}</span></div>`;
      }).join('');
      const moreHtml = filtered.length > MAX_RENDER
        ? `<div class="p-2.5 text-center text-[11px] text-slate-400 bg-slate-900/60 border border-slate-800 rounded-xl">${escapeHtml(t('guard_patrol_showing_more', { shown: MAX_RENDER, total: filtered.length }))}</div>`
        : '';
      $('guardDailyReportContainer').innerHTML = cardsHtml + moreHtml;
    }
    $('lblGuardTodayProgress').innerText = t('guard_progress_patrol_target', { done: myUniquePatrolPoints, target: patrolDailyTarget });
    return;
  }

  if (filterBox) filterBox.classList.add('hidden');
  let totalValidTaps = 0;
  let tappedNfcCount = 0;
  $('guardDailyReportContainer').innerHTML = myNfcs.length === 0
    ? `<div class="p-4 text-center text-amber-300 text-xs bg-amber-500/10 border border-amber-500/25 rounded-xl">${t('guard_static_empty_html')}</div>`
    : myNfcs.map(nfc => {
      const nh = toBytes32(normalizeNfcUid(nfc.hash) || nfc.hash);
      const pName = postNameById.get(nfc.postId) || "-";
      const logs = [...(myTodayByNfc.get(nh) || [])].sort((a, b) => a.time.localeCompare(b.time));
      const validLogs = logs.filter(x => x.status === 'TAPPED');
      const manualLogs = logs.filter(x => x.status !== 'TAPPED');
      totalValidTaps += validLogs.length;
      if (validLogs.length > 0) tappedNfcCount++;

      if (logs.length === 0) {
        return `<div class="p-3 rounded-xl bg-slate-900 border border-slate-800 flex justify-between items-center gap-2 text-xs"><div class="min-w-0"><p class="font-bold text-slate-100 truncate">${escapeHtml(nfc.name)}</p><p class="text-[11px] text-slate-400 truncate">${escapeHtml(pName)} · ${escapeHtml(renderRoleText(nfc))}</p></div><span class="text-slate-400 text-[11px] font-mono font-semibold shrink-0 tabular-nums">${escapeHtml(t('guard_card_zero_tap'))}</span></div>`;
      }
      const hasValid = validLogs.length > 0;
      const cardCls = hasValid ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-amber-500/10 border-amber-500/30';
      const statusCls = hasValid ? 'text-emerald-400' : 'text-amber-300';
      const timesTxt = validLogs.map(x => escapeHtml(formatShortTime(x.time))).join(' · ');
      const manualRowsHtml = manualLogs.length
        ? `<div class="pt-1.5 border-t border-slate-800/70 space-y-1">${manualLogs.map(x => `<div class="text-[11px] text-amber-300/90 leading-snug"><span class="font-mono tabular-nums">${escapeHtml(formatShortTime(x.time))}</span> · ${escapeHtml(t('guard_card_issue_line', { note: x.note }))}</div>`).join('')}</div>`
        : '';
      return `<div class="p-3 rounded-xl ${cardCls} border space-y-1.5 text-xs"><div class="flex justify-between items-start gap-2"><div class="min-w-0"><p class="font-bold text-white truncate">${escapeHtml(nfc.name)}</p><p class="text-[11px] text-slate-400 truncate">${escapeHtml(pName)} · ${escapeHtml(renderRoleText(nfc))}</p></div><span class="${statusCls} text-[11px] font-bold font-mono shrink-0 tabular-nums">${escapeHtml(hasValid ? t('guard_card_taps_badge', { count: validLogs.length }) : t('guard_card_issue_badge'))}</span></div>${timesTxt ? `<div class="text-[11px] text-emerald-300/90 font-mono tabular-nums">${escapeHtml(t('guard_card_tap_time_label', { times: '' })).trim()} ${timesTxt}</div>` : ''}${manualRowsHtml}</div>`;
    }).join('');
  $('lblGuardTodayProgress').innerText = myNfcs.length
    ? t('guard_progress_static', { taps: totalValidTaps, done: tappedNfcCount, total: myNfcs.length })
    : t('guard_progress_zero');
}

async function verifyGuardPostReportOnChain() {
  if (!activeGuardSession) return;
  const comp = db.companies[activeGuardSession.compId];
  const guard = findActiveGuard(comp, activeGuardSession);
  if (!comp || !guard) return;
  if (!comp.guardDailyRecords) comp.guardDailyRecords = {};
  const prov = await ensureWorkingRpcProvider(false);
  const myNfcs = getGuardRequiredNfcs(comp, guard);
  const todayKey = getCompanyLocalParts(comp).dateKey;

  try {
    const readContract = getContract(prov);
    const todayTaps = await withTimeout(readContract.getCompanyTodayTaps(comp.adminWallet), 10000);
    applyTodayTapsV5(comp, todayTaps, todayKey);
    const verified = myNfcs.filter(n => Boolean(n.dailyRecords?.[todayKey])).length;
    saveStateToStorage(); refreshGuardView();
    showToast(t('guard_verify_v5_title'), t('guard_verify_v5_msg', { count: verified }), "info");
  } catch (err) {
    showToast(t('guard_verify_fail_title'), formatContractError(err), "error");
  }
}

function unlockNfcAudio() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!nfcAudioCtx) nfcAudioCtx = new AudioCtx();
    if (nfcAudioCtx.state === 'suspended') nfcAudioCtx.resume().catch(() => {});
    return nfcAudioCtx;
  } catch (_) { return null; }
}
function playNfcSound() {
  try {
    if (navigator.vibrate) navigator.vibrate(120);
    const ctx = unlockNfcAudio();
    if (!ctx) return;
    const beep = () => {
      const now = ctx.currentTime, osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = 'sine'; osc.frequency.setValueAtTime(1046, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.45, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now); osc.stop(now + 0.17);
    };
    if (ctx.state === 'suspended') ctx.resume().then(beep).catch(() => {}); else beep();
  } catch (_) {}
}

async function scanRealWebNFC() {
  unlockNfcAudio();
  if (!('NDEFReader' in window)) return showToast(t('guard_nfc_unsupported_title'), t('guard_nfc_unsupported_msg'), "error");
  if (activeNdefReader) return showToast(t('guard_nfc_already_on_title'), t('guard_nfc_already_on_msg'), "info");
  try {
    const ndef = new NDEFReader();
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    await ndef.scan(ctrl ? { signal: ctrl.signal } : undefined);
    activeNdefReader = ndef;
    activeNdefAbortCtrl = ctrl;
    const comp = db.companies[activeGuardSession?.compId];
    const cdLabel = formatDurationLabel(comp?.nfcTapCooldownSec ?? 600);
    showToast(t('guard_nfc_active_title'), t('guard_nfc_active_msg', { cd: cdLabel }), "info");
    ndef.onreading = event => {
      const serial = normalizeNfcUid(event.serialNumber || "");
      if (serial && !inFlightNfcSet.has(serial)) executePhysicalNfcTap(serial);
    };
    ndef.onreadingerror = () => {
      showToast(t('guard_nfc_read_fail_title'), t('guard_nfc_read_fail_msg'), "warning");
    };
  } catch (_) {
    activeNdefReader = null;
    activeNdefAbortCtrl = null;
    showToast(t('guard_nfc_info_title'), t('guard_nfc_info_msg'), "warning");
  }
}

async function sendGuardPatrol({ comp, guard, targetNfc, manualHash, isTapped, note, onChainReason = "", tapIntent = 0, isRotation = false, rotationLabel = "", antiCheatAlert = "", rollbackFn = null }) {
  if (!comp.guardDailyRecords) comp.guardDailyRecords = {};
  const now = getTrueActualDate();
  const { dateKey: todayKey, timeStr } = getCompanyLocalParts(comp, now);
  const shiftStr = detectCompanyShift(comp, now);
  const zName = comp.zones.find(z => z.id === targetNfc.zoneId)?.name || "-";
  const pName = comp.posts.find(p => p.id === targetNfc.postId)?.name || "-";
  const status = isTapped ? "TAPPED" : "UNTAPPED";

  const gKey = guardDailyKey(guard.username, targetNfc.hash, todayKey);
  const prevNfcDaily = targetNfc.dailyRecords[todayKey];
  const prevGuardDaily = comp.guardDailyRecords[gKey];
  const rollbackOptimistic = () => {
    if (prevNfcDaily !== undefined) targetNfc.dailyRecords[todayKey] = prevNfcDaily;
    else delete targetNfc.dailyRecords[todayKey];
    if (prevGuardDaily !== undefined) comp.guardDailyRecords[gKey] = prevGuardDaily;
    else delete comp.guardDailyRecords[gKey];
    if (typeof rollbackFn === 'function') rollbackFn();
    saveStateToStorage(); refreshGuardView();
  };

  const record = { status, guardName: `${guard.name} (${guard.username})`, time: timeStr, dateKey: todayKey, shift: shiftStr, note };
  const historyEntry = {
    dateKey: todayKey, time: timeStr, shift: shiftStr,
    guard: record.guardName, dutyType: Number(guard.dutyType || 0),
    zoneId: targetNfc.zoneId, postId: targetNfc.postId,
    nfcHash: targetNfc.hash, tagType: Number(targetNfc.tagType ?? 1),
    isPosko: isPoskoTag(targetNfc),
    tapIntent: Number(tapIntent || 0),
    isRotation: Boolean(isRotation), rotationLabel: rotationLabel || "",
    location: `${zName} • ${pName} • ${targetNfc.name}`,
    status, syncInfo: db.isOnline ? "Online Real-Time" : t('guard_sync_offline_queue'), note
  };
  const reasonArg = isTapped
    ? (Number(targetNfc.tagType) === 2 ? String(onChainReason || "") : "")
    : note;
  const queueItem = {
    queueId: `q_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    compId: comp.id, guardUser: guard.username,
    nfcHash: targetNfc.hash, manualHash: manualHash || targetNfc.hash,
    isTapped, tapIntent: Number(tapIntent || 0), onChainReason: reasonArg,
    unixTime: Math.floor(now.getTime() / 1000), record, historyEntry
  };

  targetNfc.dailyRecords[todayKey] = record;
  comp.guardDailyRecords[gKey] = record;
  refreshGuardView();

  const isSpotty = db.isOnline && db.offlineQueue.length > 0;
  if (db.isOnline && !isSpotty) {
    const stealth = getGuardSignerFromSession(activeGuardSession);
    if (!stealth) {
      rollbackOptimistic();
      showToast(t('guard_invalid_wallet_title'), t('guard_invalid_wallet_msg'), "error");
      return;
    }
    const args = [comp.adminWallet, isTapped ? toBytes32(targetNfc.hash) : ethers.ZeroHash, toBytes32(manualHash || targetNfc.hash), isTapped, reasonArg, Number(tapIntent || 0)];
    const summary = isRotation
      ? `${rotationLabel}: ${targetNfc.name} (${guard.name})`
      : (isTapped ? t('guard_tx_sum_tap', { nfc: targetNfc.name, guard: guard.name }) : t('guard_tx_sum_manual', { nfc: targetNfc.name, note }));

    const txPromise = guardTxChain.then(() => sendOnChainTxDetailed("submitPatrolOnline", args, "0", summary, stealth));
    guardTxChain = txPromise.catch(() => ({ txHash: null, isNetworkError: true }));
    const txRes = await txPromise;

    if (txRes.txHash) {
      comp.allHistoryLogs.unshift(historyEntry);
      saveStateToStorage(); refreshGuardView();
      const rotLine = isRotation && rotationLabel ? t('guard_toast_new_duty_line', { rot: rotationLabel }) : "";
      showToast(
        isRotation ? t('guard_toast_rot_title', { rot: rotationLabel }) : (isTapped ? t('guard_toast_tap_ok_title') : t('guard_toast_manual_ok_title')),
        t('guard_toast_patrol_body', { nfc: targetNfc.name, date: todayKey, time: timeStr, shift: shiftStr, rotLine, note, alert: antiCheatAlert }),
        isTapped ? "success" : "warning", txRes.txHash
      );
      return;
    }

    // Jika ditolak Smart Contract (bukan gangguan jaringan), batalkan state optimistik & JANGAN masukkan antrean offline!
    if (!txRes.isNetworkError) {
      rollbackOptimistic();
      return;
    }
  }

  db.offlineQueue.push(queueItem);
  saveStateToStorage(); updateNetworkUI();
  if (isSpotty) processOfflineQueue();
  else showToast(t('guard_toast_offline_title'), t('guard_toast_offline_msg', { nfc: targetNfc.name, time: timeStr, alert: antiCheatAlert }), "warning");
}

async function executePhysicalNfcTap(scannedSerial, forcedIntent = null) {
  if (!activeGuardSession) return;
  const comp = db.companies[activeGuardSession.compId];
  const guard = findActiveGuard(comp, activeGuardSession);
  const normSerial = normalizeNfcUid(scannedSerial);
  if (!comp || !guard || !normSerial || inFlightNfcSet.has(normSerial)) return;
  playNfcSound();

  const manualHash = $('guardManualNfcSelect').value;
  const actualNfc = comp.nfcs.find(n => sameNfcHash(n.hash, normSerial));
  if (!actualNfc) return showToast(t('guard_nfc_unrecognized_title'), t('guard_nfc_unrecognized_msg', { serial: normSerial }), "error");
  const intentUsed = forcedIntent !== null ? Number(forcedIntent) : Number(activeGuardTapIntent || 0);
  const evalRes = evaluateGuardNfcTap(comp, guard, actualNfc, true, intentUsed);

  if (evalRes.needsConfirmation) {
    const pName = comp.posts.find(p => p.id === actualNfc.postId)?.name || t('common_post_default');
    const zName = comp.zones.find(z => z.id === actualNfc.zoneId)?.name || t('common_zone_default');
    const targetLabel = Number(actualNfc.tagType) === 2 ? t('guard_target_patrol', { zone: zName }) : t('guard_target_static', { post: pName, zone: zName });
    openSmartSwitchModal({ serial: normSerial, nfc: actualNfc, evalRes, targetLabel });
    return;
  }

  if (!evalRes.allowed) {
    return showToast(t('guard_tap_denied_sc_title'), evalRes.message, "error");
  }

  const cdMs = getCompCooldownMs(comp);
  const cdKey = `${comp.id}:${guard.username}:${normalizeNfcUid(actualNfc.hash)}${intentUsed === 3 ? ':RETURN' : ''}`;
  const nowMs = getTrueActualDate().getTime();
  const elapsed = nowMs - Number(db.nfcCooldowns[cdKey] || 0);
  if (cdMs > 0 && db.nfcCooldowns[cdKey] && elapsed >= 0 && elapsed < cdMs) {
    const rem = Math.ceil((cdMs - elapsed) / 1000);
    const h = Math.floor(rem / 3600), m = Math.floor((rem % 3600) / 60), s = rem % 60;
    const remText = h > 0 ? t('guard_rem_hms', { h, m, s }) : t('guard_rem_ms', { m, s });
    return showToast(t('guard_antidouble_title', { cd: formatDurationLabel(comp.nfcTapCooldownSec) }), t('guard_antidouble_msg', { nfc: actualNfc.name, rem: remText }), "warning");
  }

  let antiCheatAlert = "";
  if (manualHash && normalizeNfcUid(manualHash) !== normalizeNfcUid(actualNfc.hash) && intentUsed === 0) {
    const manualName = comp.nfcs.find(n => n.hash === manualHash)?.name || manualHash;
    antiCheatAlert = t('guard_anticheat_alert', { manual: manualName, actual: actualNfc.name });
  }

  const forgotDepartChecked = intentUsed === 3 && Boolean($('chkForgotDepartOnReturn')?.checked);
  const displayPoskoNote = truncateUtf8Bytes(
    forgotDepartChecked
      ? t('guard_posko_forgot_depart_note')
      : (intentUsed === 2 ? t('guard_patrol_depart_note', { name: actualNfc.name }) : (intentUsed === 3 ? t('guard_patrol_return_note', { name: actualNfc.name }) : "")),
    256
  );
  // Hemat gas calldata & event log: tapIntent (2/3) dan nfcHash sudah tercatat on-chain,
  // sehingga teks alasan on-chain hanya dikirim saat "Lupa tap berangkat" dicentang.
  const onChainPoskoReason = forgotDepartChecked ? "Pulang patroli di Posko — Lupa tap berangkat" : "";
  const finalNote = displayPoskoNote || actualNfc.defaultTapNote;

  const prevGuardState = {
    dutyType: guard.dutyType,
    currentZoneId: guard.currentZoneId,
    currentPostId: guard.currentPostId,
    dutyUpdatedAt: guard.dutyUpdatedAt
  };
  const hadPrevCd = Object.prototype.hasOwnProperty.call(db.nfcCooldowns, cdKey);
  const prevCdVal = db.nfcCooldowns[cdKey];

  if (evalRes.isRotation) {
    guard.dutyType = evalRes.nextDutyType;
    guard.currentZoneId = evalRes.nextZoneId;
    guard.currentPostId = evalRes.nextPostId;
    guard.dutyUpdatedAt = Math.floor(nowMs / 1000);
  } else if (Number(guard.dutyType || 0) === 2) {
    guard.currentZoneId = guard.currentZoneId || actualNfc.zoneId;
    guard.currentPostId = actualNfc.postId;
  }
  if (intentUsed !== 0) setGuardTapIntent(0);
  if (forgotDepartChecked && $('chkForgotDepartOnReturn')) $('chkForgotDepartOnReturn').checked = false;

  inFlightNfcSet.add(normSerial);
  db.nfcCooldowns[cdKey] = nowMs;
  saveStateToStorage();
  try {
    await sendGuardPatrol({
      comp, guard, targetNfc: actualNfc, manualHash, isTapped: true,
      note: finalNote, onChainReason: Number(actualNfc.tagType) === 2 ? onChainPoskoReason : "",
      tapIntent: intentUsed, isRotation: Boolean(evalRes.isRotation), rotationLabel: evalRes.rotationLabel || "", antiCheatAlert,
      rollbackFn: () => {
        guard.dutyType = prevGuardState.dutyType;
        guard.currentZoneId = prevGuardState.currentZoneId;
        guard.currentPostId = prevGuardState.currentPostId;
        guard.dutyUpdatedAt = prevGuardState.dutyUpdatedAt;
        if (hadPrevCd) db.nfcCooldowns[cdKey] = prevCdVal;
        else delete db.nfcCooldowns[cdKey];
      }
    });
  } finally { setTimeout(() => inFlightNfcSet.delete(normSerial), 2000); }
}

async function executeManualPoskoReport() {
  if (!activeGuardSession) return;
  const comp = db.companies[activeGuardSession.compId];
  const guard = findActiveGuard(comp, activeGuardSession);
  if (!comp || !guard) return;
  const poskoTag = comp.nfcs.find(n => isPoskoTag(n) && (!guard.currentZoneId || n.zoneId === guard.currentZoneId)) || comp.nfcs.find(n => isPoskoTag(n));
  if (!poskoTag) return showToast(t('guard_posko_not_found_title'), t('guard_posko_missing_admin_msg'), "warning");
  const reason = ($('txtPoskoManualNote')?.value || "").trim();
  if (!reason) return showToast(t('guard_manual_note_req_title'), t('guard_manual_note_req_msg'), "warning");
  if (utf8ByteLength(reason) > 256) return showToast(t('common_too_long'), t('guard_note_max_bytes'), "warning");
  const evalRes = evaluateGuardNfcTap(comp, guard, poskoTag, false, 3);
  if (!evalRes.allowed) return showToast(t('guard_not_allowed_title'), evalRes.message, "error");
  await sendGuardPatrol({ comp, guard, targetNfc: poskoTag, manualHash: poskoTag.hash, isTapped: false, note: reason, tapIntent: 3 });
}

async function executeUntappedReport() {
  if (!activeGuardSession) return;
  const comp = db.companies[activeGuardSession.compId];
  const guard = findActiveGuard(comp, activeGuardSession);
  const manualHash = $('guardManualNfcSelect').value;
  const targetNfc = comp?.nfcs.find(n => n.hash === manualHash);
  const reason = $('txtUntappedReason').value.trim();
  if (!comp || !guard || !targetNfc) return showToast(t('guard_pick_nfc_title'), t('guard_pick_nfc_msg'), "warning");
  const evalRes = evaluateGuardNfcTap(comp, guard, targetNfc, false, 0);
  if (!evalRes.allowed) {
    return showToast(t('guard_report_denied_title'), evalRes.message, "error");
  }
  if (!reason) return showToast(t('guard_reason_req_title'), t('guard_reason_req_msg'), "warning");
  if (utf8ByteLength(reason) > 256) return showToast(t('guard_reason_too_long_title'), t('guard_reason_max_bytes'), "warning");

  $('txtUntappedReason').value = '';
  updateUntappedCharCount();
  toggleGuardAccordion('untappedReport', false);
  await sendGuardPatrol({ comp, guard, targetNfc, manualHash, isTapped: false, note: reason, tapIntent: 0 });
}

