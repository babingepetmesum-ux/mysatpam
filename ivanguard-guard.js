// =========================================================================
// MySatpam.com — IvanGuard Enterprise V5.0 · Guard Login & Patrol Module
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
    if ($('lblGuardLockedTenantCode')) $('lblGuardLockedTenantCode').innerText = `Kode PT: ${lockedTenant.id}`;
    if (compInput) compInput.value = lockedTenant.id;
  }
  if ($('lblGuardPrivacyHint')) {
    $('lblGuardPrivacyHint').innerHTML = hasLock
      ? 'Portal ini <strong>terkunci khusus</strong> untuk perusahaan Anda. Cukup masukkan <strong>Username</strong> dan <strong>Password</strong> dari Admin untuk mulai patroli.'
      : 'Daftar perusahaan disembunyikan demi kerahasiaan antar-BUJP. Gunakan <strong>Link Portal Khusus PT</strong>, <strong>Kode Akses Admin</strong>, atau ketik <strong>Kode PT</strong> Anda secara langsung.';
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
    let guard = comp.guards.find(g => g.username.toLowerCase() === user);
    if (!guard) {
      guard = {
        username: user,
        name: gData.name || user,
        dutyType: Number(gData.dutyType || 0),
        currentZoneId: gData.currentZoneId !== ethers.ZeroHash ? gData.currentZoneId : "",
        currentPostId: gData.currentPostId !== ethers.ZeroHash ? gData.currentPostId : "",
        dutyUpdatedAt: Number(gData.dutyUpdatedAt || 0),
        stealthAddress: gData.activeWallet
      };
      comp.guards.push(guard);
    } else {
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
      const guard = comp.guards.find(g => g.username === user) || {
        username: user, name: gData.name || user, dutyType: Number(gData.dutyType || 0),
        currentZoneId: gData.currentZoneId !== ethers.ZeroHash ? gData.currentZoneId : "",
        currentPostId: gData.currentPostId !== ethers.ZeroHash ? gData.currentPostId : "",
        dutyUpdatedAt: Number(gData.dutyUpdatedAt || 0), stealthAddress: gData.activeWallet
      };
      if (!comp.guards.includes(guard)) comp.guards.push(guard);
      return { comp, guard };
    }

    // 2) Verifikasi kriptografis paralel per batch (8 PT/batch) dengan early exit begitu cocok
    const stealthAddr = deriveStealthWallet(upperCode, user, pass).address;
    const regList = await withTimeout(readC.getRegisteredCompanies(), 8000).catch(() => []);
    const BATCH_SIZE = 8;
    let matchedAddr = null;
    for (let i = 0; i < regList.length && !matchedAddr; i += BATCH_SIZE) {
      const chunk = regList.slice(i, i + BATCH_SIZE);
      const checks = await Promise.all(chunk.map(async addr => {
        const mappedUserHash = await withTimeout(readC.walletToUsernameHash(addr, stealthAddr), 6000).catch(() => ethers.ZeroHash);
        return (mappedUserHash && mappedUserHash.toLowerCase() === userHash.toLowerCase()) ? addr : null;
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
        const guard = comp.guards.find(g => g.username === user) || {
          username: user, name: gData.name || user, dutyType: Number(gData.dutyType || 0),
          currentZoneId: gData.currentZoneId !== ethers.ZeroHash ? gData.currentZoneId : "",
          currentPostId: gData.currentPostId !== ethers.ZeroHash ? gData.currentPostId : "",
          dutyUpdatedAt: Number(gData.dutyUpdatedAt || 0), stealthAddress: gData.activeWallet
        };
        if (!comp.guards.includes(guard)) comp.guards.push(guard);
        return { comp, guard };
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
  if (!rawComp || !user || !pass) return showToast("Login Gagal", "Kode Perusahaan, Username, dan Password wajib diisi!", "warning");

  const btn = $('btnGuardLoginSubmit');
  const prevBtnHtml = btn ? btn.innerHTML : '';
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-2"></i>Memverifikasi Kredensial...';
  }

  try {
    const rawLower = rawComp.toLowerCase();
    let comp = lockedTenant?.id
      ? db.companies[lockedTenant.id]
      : Object.values(db.companies).find(c => c.id.toLowerCase() === rawLower || c.name.toLowerCase() === rawLower || c.adminWallet?.toLowerCase() === rawLower);
    let guard = comp ? comp.guards.find(g => g.username.toLowerCase() === user) : null;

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
      return showToast("Login Gagal", "Kode Perusahaan, Username, atau Password tidak valid. Gunakan Link Portal Khusus atau Kode Akses dari Admin PT Anda.", "error");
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
    const stealthWallet = deriveStealthWallet(comp.id, guard.username, pass);
    guard.stealthAddress = guard.stealthAddress || stealthWallet.address;
    saveGuardSession({
      compId: comp.id,
      authCompId: comp.id,
      adminWallet: comp.adminWallet || "",
      username: guard.username,
      guardName: guard.name || guard.username,
      stealthAddress: guard.stealthAddress,
      stealthKey: stealthWallet.privateKey
    });
    enforcePrivateDeviceIsolation();
    saveStateToStorage();

    if ($('guardLoginPass')) $('guardLoginPass').value = '';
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
  if (IVG_PAGE === 'satpam' || !$('guardLoginBox')) {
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
    $('lblManualSelectionPreview').innerText = combined || 'Pilih wilayah, pos, dan titik NFC';
  }
  if ($('lblUntappedTargetPreview')) {
    $('lblUntappedTargetPreview').innerText = combined || 'Belum dipilih';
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
      ? 'Mode Posko: Catat Berangkat'
      : (activeGuardTapIntent === 3
        ? 'Mode Posko: Catat Pulang'
        : 'Siap Scan NFC');
  }
  if ($('lblTapIntentHint')) {
    $('lblTapIntentHint').innerText = activeGuardTapIntent === 2
      ? "Tempelkan ponsel ke stiker NFC Posko untuk mencatat waktu berangkat patroli."
      : (activeGuardTapIntent === 3
        ? "Tempelkan ponsel ke stiker NFC Posko untuk mencatat waktu pulang patroli."
        : "Tempelkan ponsel ke stiker NFC. Pindah pos atau mode patroli terdeteksi otomatis.");
  }
}

function setGuardPoskoScanMode(intent) {
  setGuardTapIntent(intent);
  showToast(
    intent === 2 ? "Mode Posko: Berangkat" : "Mode Posko: Pulang",
    "Tempelkan HP pada stiker NFC Posko Utama sekarang (atau klik Scan Sensor NFC HP).",
    "info"
  );
}

function openSmartSwitchModal({ serial, nfc, evalRes, targetLabel }) {
  pendingSmartSwitch = { serial, confirmIntent: Number(evalRes.confirmIntent || 1) };
  if ($('lblSmartSwitchTitle')) $('lblSmartSwitchTitle').innerText = evalRes.confirmTitle || "Konfirmasi Pindah Tugas?";
  if ($('lblSmartSwitchDetail')) $('lblSmartSwitchDetail').innerText = evalRes.confirmDetail || "Anda men-tap NFC di luar tugas aktif saat ini.";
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
  if (!comp || !guard || !nfc) return { allowed: false, code: "NFC_INACTIVE", message: "Titik NFC tidak valid." };
  const tagType = Number(nfc.tagType ?? 1);
  const role = getNfcRole(nfc);
  const dutyType = Number(guard.dutyType ?? 0);
  const intent = Number(tapIntent ?? 0);
  const pName = comp.posts.find(p => p.id === nfc.postId)?.name || "Pos";
  const zName = comp.zones.find(z => z.id === nfc.zoneId)?.name || "Wilayah";
  const curPostName = comp.posts.find(p => p.id === guard.currentPostId)?.name || "Pos Aktif";
  const curZoneName = comp.zones.find(z => z.id === guard.currentZoneId)?.name || "Wilayah Aktif";

  // 1. Confirmed Smart Rotation (INTENT_SWITCH_DUTY = 1)
  if (intent === 1) {
    if (!isPhysicallyTapped) return { allowed: false, code: "PHYSICAL_TAP_REQUIRED_FOR_ROTATION", message: "Pindah tugas wajib menggunakan tap fisik chip NFC Induk atau NFC Patroli." };
    if (tagType === 0) return { allowed: false, code: "MASTER_TAG_REQUIRED", message: `"${nfc.name}" adalah Titik Cabang. Untuk pindah tugas, tap NFC Induk Pos (Statis) atau NFC Posko/Patroli.` };
    if (tagType === 2) {
      return { allowed: true, isRotation: true, nextDutyType: 2, nextZoneId: nfc.zoneId, nextPostId: nfc.postId, rotationLabel: `Pindah Tugas → Patroli (${zName})` };
    }
    return { allowed: true, isRotation: true, nextDutyType: 1, nextZoneId: nfc.zoneId, nextPostId: nfc.postId, rotationLabel: `Pindah Tugas → Statis (${pName})` };
  }

  // 2. Log Posko Utama Patroli: Berangkat (2) / Pulang (3) termasuk manual Lupa Tap
  if (intent === 2 || intent === 3) {
    if (role !== 'PATROL_POSKO') return { allowed: false, code: "PATROL_MASTER_TAG_REQUIRED", message: `Berangkat/Pulang Patroli hanya berlaku pada NFC Posko Utama Patroli, bukan "${nfc.name}".` };
    if (dutyType === 0) {
      if (!isPhysicallyTapped) return { allowed: false, code: "PHYSICAL_TAP_REQUIRED_FOR_ROTATION", message: "Aktivasi hari pertama wajib tap fisik NFC Posko Utama." };
      return { allowed: true, isRotation: true, nextDutyType: 2, nextZoneId: nfc.zoneId, nextPostId: nfc.postId, rotationLabel: `Mulai Tugas → Patroli (${zName})` };
    }
    if (dutyType !== 2) {
      if (isPhysicallyTapped) {
        return {
          allowed: false, needsConfirmation: true, confirmIntent: 1,
          confirmTitle: `Pindah ke Tugas Patroli (${zName})?`,
          confirmDetail: `Tugas aktif Anda saat ini: Statis di ${curPostName}. Tap ini akan memindahkan status Anda menjadi Patroli di ${zName}.`
        };
      }
      return { allowed: false, code: "OUT_OF_GUARD_SCOPE", message: "Akun Anda sedang dalam mode Statis. Tap fisik NFC Posko Utama untuk pindah ke Patroli." };
    }
    if (guard.currentZoneId && nfc.zoneId !== guard.currentZoneId) {
      if (isPhysicallyTapped) {
        return {
          allowed: false, needsConfirmation: true, confirmIntent: 1,
          confirmTitle: `Pindah Wilayah Patroli ke ${zName}?`,
          confirmDetail: `Wilayah patroli aktif Anda: ${curZoneName}. Konfirmasi untuk memindahkan patroli ke ${zName}.`
        };
      }
      return { allowed: false, code: "OUT_OF_GUARD_SCOPE", message: `Posko ini berada di luar wilayah patroli aktif Anda (${curZoneName}).` };
    }
    return { allowed: true, isRotation: false, nextDutyType: 2, nextZoneId: nfc.zoneId, nextPostId: nfc.postId };
  }

  // 3. Scan Harian Normal (INTENT_NORMAL = 0 — Smart Confirmation Opsi 1)
  if (dutyType === 0) {
    if (!isPhysicallyTapped) return { allowed: false, code: "PHYSICAL_TAP_REQUIRED_FOR_ROTATION", message: "Anda belum memiliki tugas aktif. Tap fisik NFC Induk Pos atau NFC Posko/Patroli terlebih dahulu." };
    if (tagType === 0) return { allowed: false, code: "MASTER_TAG_REQUIRED", message: "Hari pertama kerja wajib tap NFC Induk Pos (untuk Statis) atau NFC Posko/Patroli." };
    if (tagType === 2) return { allowed: true, isRotation: true, nextDutyType: 2, nextZoneId: nfc.zoneId, nextPostId: nfc.postId, rotationLabel: `Mulai Tugas → Patroli (${zName})` };
    return { allowed: true, isRotation: true, nextDutyType: 1, nextZoneId: nfc.zoneId, nextPostId: nfc.postId, rotationLabel: `Mulai Tugas → Statis (${pName})` };
  }

  // 3b. Guard PATROLI: hanya tap tagType === 2 (Posko Utama & Titik Patroli Pos) di wilayahnya.
  //     Tap TAG_POST_MASTER (1) => ZERO AMBIGUITY -> Smart Confirmation pindah ke Statis!
  if (dutyType === 2) {
    if (tagType === 0) return { allowed: false, code: "PATROL_MASTER_ONLY", message: `"${nfc.name}" adalah Titik Cabang Pos (khusus petugas Statis). Untuk pindah menjadi Statis, tap NFC Induk Pos.` };
    if (tagType === 1) {
      if (isPhysicallyTapped) {
        return {
          allowed: false, needsConfirmation: true, confirmIntent: 1,
          confirmTitle: `Pindah ke Tugas Statis di ${pName}?`,
          confirmDetail: `Tugas aktif Anda saat ini: Patroli (${curZoneName}). Karena Anda men-tap NFC Induk Pos "${nfc.name}", konfirmasi untuk pindah menjadi petugas Statis di ${pName} (${zName}).`
        };
      }
      return { allowed: false, code: "OUT_OF_GUARD_SCOPE", message: `"${nfc.name}" adalah NFC Induk Pos (khusus Statis). Untuk melapor patroli, pilih Titik Patroli Pos atau Posko.` };
    }
    if (guard.currentZoneId && nfc.zoneId !== guard.currentZoneId) {
      if (isPhysicallyTapped) {
        return {
          allowed: false, needsConfirmation: true, confirmIntent: 1,
          confirmTitle: `Pindah Wilayah Patroli ke ${zName}?`,
          confirmDetail: `Wilayah patroli aktif Anda: ${curZoneName}. Konfirmasi untuk memindahkan tugas Patroli ke ${zName}.`
        };
      }
      return { allowed: false, code: "OUT_OF_GUARD_SCOPE", message: `Titik "${nfc.name}" berada di luar wilayah patroli aktif Anda (${curZoneName}).` };
    }
    return { allowed: true, isRotation: false, nextDutyType: 2, nextZoneId: guard.currentZoneId || nfc.zoneId, nextPostId: nfc.postId };
  }

  // 3c. Guard STATIS belum punya pos aktif
  if (!guard.currentPostId) {
    if (!isPhysicallyTapped) return { allowed: false, code: "PHYSICAL_TAP_REQUIRED_FOR_ROTATION", message: "Tap fisik NFC Induk Pos terlebih dahulu untuk menetapkan Pos jaga Anda." };
    if (tagType === 2) {
      return {
        allowed: false, needsConfirmation: true, confirmIntent: 1,
        confirmTitle: `Pindah ke Tugas Patroli (${zName})?`,
        confirmDetail: `Status akun Anda adalah Statis (belum memilih pos). Konfirmasi untuk mengubah tugas menjadi Patroli di ${zName}.`
      };
    }
    if (tagType !== 1) return { allowed: false, code: "MASTER_TAG_REQUIRED", message: "Tap NFC Induk Pos terlebih dahulu sebelum men-tap Titik Cabang." };
    return { allowed: true, isRotation: true, nextDutyType: 1, nextZoneId: nfc.zoneId, nextPostId: nfc.postId, rotationLabel: `Mulai Statis → ${pName}` };
  }

  // 3d. Guard STATIS sudah punya pos aktif
  if (tagType === 2) {
    if (isPhysicallyTapped) {
      return {
        allowed: false, needsConfirmation: true, confirmIntent: 1,
        confirmTitle: `Pindah ke Tugas Patroli (${zName})?`,
        confirmDetail: `Tugas aktif Anda saat ini: Statis di ${curPostName}. Konfirmasi untuk mulai bertugas sebagai Patroli di ${zName}.`
      };
    }
    return { allowed: false, code: "OUT_OF_GUARD_SCOPE", message: `Anda sedang Statis di ${curPostName}. Tap fisik NFC Posko/Patroli untuk pindah ke mode Patroli.` };
  }
  if (nfc.postId !== guard.currentPostId || nfc.zoneId !== guard.currentZoneId) {
    if (tagType === 1 && isPhysicallyTapped) {
      return {
        allowed: false, needsConfirmation: true, confirmIntent: 1,
        confirmTitle: `Pindah Pos Jaga ke ${pName}?`,
        confirmDetail: `Tugas aktif Anda saat ini: Statis di ${curPostName} (${curZoneName}). Konfirmasi untuk pindah menjaga ${pName} (${zName}).`
      };
    }
    return { allowed: false, code: "OUT_OF_GUARD_SCOPE", message: `Anda sedang Statis di ${curPostName}. Untuk pindah pos, tap fisik NFC Induk Pos tujuan.` };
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
    ? `Target patroli harian: ${patrolDailyTarget} titik NFC (prioritaskan titik belum ditap).`
    : (dutyType === 1 && guard.currentPostId
      ? `Penugasan di ${comp.posts.find(p => p.id === guard.currentPostId)?.name || "Pos"} — setiap hasil tap tercatat otomatis.`
      : "Belum ada penugasan aktif. Tempelkan ponsel ke stiker Induk Pos atau Posko Patroli untuk memulai.");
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
    const nh = normalizeNfcUid(h.nfcHash || '');
    if (!nh) return;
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
    const nh = normalizeNfcUid(nfc.hash);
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
    if (role === 'PATROL_POSKO') return 'Posko Patroli';
    if (role === 'PATROL_POINT') return 'Titik Patroli';
    if (role === 'POST_MASTER') return 'Induk Pos';
    return 'Cabang Pos';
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
      const nh = normalizeNfcUid(nfc.hash);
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
      $('lblGuardPatrolCoverageInfo').innerText = `Cakupan wilayah: ${zoneCoveredTodayCount}/${patrolPoints.length} (${pctZone}%) · Sisa: ${zoneUncoveredCount} · Capaian Anda: ${myUniquePatrolPoints}/${patrolDailyTarget}`;
    }

    const MAX_RENDER = 60;
    const slice = filtered.slice(0, MAX_RENDER);
    if (patrolPoints.length === 0) {
      $('guardDailyReportContainer').innerHTML = `<div class="p-4 text-center text-amber-300 text-xs bg-amber-500/10 border border-amber-500/25 rounded-xl">Belum ada titik patroli terdaftar di wilayah ini.</div>`;
    } else if (slice.length === 0) {
      const emptyMsg = guardPatrolListFilter === 'UNCOVERED'
        ? (searchQ ? `Tidak ditemukan titik belum tap untuk "${escapeHtml(searchQ)}".` : "Seluruh titik patroli wilayah ini sudah dikunjungi hari ini.")
        : (guardPatrolListFilter === 'MINE' ? "Belum ada titik patroli yang Anda tap hari ini." : `Tidak ditemukan titik untuk "${escapeHtml(searchQ)}".`);
      $('guardDailyReportContainer').innerHTML = `<div class="p-4 text-center text-slate-400 text-xs bg-slate-900/70 border border-slate-800 rounded-xl">${emptyMsg}</div>`;
    } else {
      const cardsHtml = slice.map(nfc => {
        const nh = normalizeNfcUid(nfc.hash);
        const pName = postNameById.get(nfc.postId) || "-";
        const myLogs = [...(myTodayByNfc.get(nh) || [])].sort((a, b) => a.time.localeCompare(b.time));
        const myValid = myLogs.filter(x => x.status === 'TAPPED');
        const anyDone = anyTodayTappedSet.has(nh);
        if (myValid.length > 0) {
          const timesTxt = myValid.map(x => escapeHtml(formatShortTime(x.time))).join(' · ');
          return `<div class="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-1 text-xs"><div class="flex justify-between items-start gap-2"><div class="min-w-0"><p class="font-bold text-white truncate">${escapeHtml(nfc.name)}</p><p class="text-[11px] text-slate-400 truncate">${escapeHtml(pName)} · ${renderRoleText(nfc)}</p></div><span class="text-emerald-400 font-mono text-[11px] font-bold shrink-0 tabular-nums">✓ ${myValid.length}x Tap</span></div><div class="text-[11px] text-emerald-300/90 font-mono tabular-nums">Waktu: ${timesTxt}</div></div>`;
        }
        if (anyDone) {
          const other = anyTodayLastByNfc.get(nh);
          const otherTxt = other ? `${other.guard || 'Petugas lain'} (${formatShortTime(other.time)})` : 'Petugas lain';
          return `<div class="p-3 rounded-xl bg-sky-500/10 border border-sky-500/25 flex justify-between items-center gap-2 text-xs"><div class="min-w-0"><p class="font-bold text-slate-100 truncate">${escapeHtml(nfc.name)}</p><p class="text-[11px] text-slate-400 truncate">${escapeHtml(pName)} · Ditap ${escapeHtml(otherTxt)}</p></div><span class="text-sky-300 text-[11px] font-semibold shrink-0">Tercakup</span></div>`;
        }
        return `<div class="p-3 rounded-xl bg-slate-900 border border-slate-800 flex justify-between items-center gap-2 text-xs"><div class="min-w-0"><p class="font-bold text-slate-100 truncate">${escapeHtml(nfc.name)}</p><p class="text-[11px] text-slate-400 truncate">${escapeHtml(pName)} · ${renderRoleText(nfc)}</p></div><span class="text-amber-300 text-[11px] font-semibold shrink-0">Belum Tap</span></div>`;
      }).join('');
      const moreHtml = filtered.length > MAX_RENDER
        ? `<div class="p-2.5 text-center text-[11px] text-slate-400 bg-slate-900/60 border border-slate-800 rounded-xl">Menampilkan ${MAX_RENDER} dari ${filtered.length} titik. Gunakan kolom pencarian di atas.</div>`
        : '';
      $('guardDailyReportContainer').innerHTML = cardsHtml + moreHtml;
    }
    $('lblGuardTodayProgress').innerText = `${myUniquePatrolPoints}/${patrolDailyTarget} Target`;
    return;
  }

  if (filterBox) filterBox.classList.add('hidden');
  let totalValidTaps = 0;
  let tappedNfcCount = 0;
  $('guardDailyReportContainer').innerHTML = myNfcs.length === 0
    ? `<div class="p-4 text-center text-amber-300 text-xs bg-amber-500/10 border border-amber-500/25 rounded-xl">Belum ada penugasan aktif. Tempelkan ponsel ke stiker <strong>Induk Pos</strong> atau <strong>Posko Patroli</strong>.</div>`
    : myNfcs.map(nfc => {
      const nh = normalizeNfcUid(nfc.hash);
      const pName = postNameById.get(nfc.postId) || "-";
      const logs = [...(myTodayByNfc.get(nh) || [])].sort((a, b) => a.time.localeCompare(b.time));
      const validLogs = logs.filter(x => x.status === 'TAPPED');
      const manualLogs = logs.filter(x => x.status !== 'TAPPED');
      totalValidTaps += validLogs.length;
      if (validLogs.length > 0) tappedNfcCount++;

      if (logs.length === 0) {
        return `<div class="p-3 rounded-xl bg-slate-900 border border-slate-800 flex justify-between items-center gap-2 text-xs"><div class="min-w-0"><p class="font-bold text-slate-100 truncate">${escapeHtml(nfc.name)}</p><p class="text-[11px] text-slate-400 truncate">${escapeHtml(pName)} · ${renderRoleText(nfc)}</p></div><span class="text-slate-400 text-[11px] font-mono font-semibold shrink-0 tabular-nums">0x Tap</span></div>`;
      }
      const hasValid = validLogs.length > 0;
      const cardCls = hasValid ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-amber-500/10 border-amber-500/30';
      const statusCls = hasValid ? 'text-emerald-400' : 'text-amber-300';
      const timesTxt = validLogs.map(x => escapeHtml(formatShortTime(x.time))).join(' · ');
      const manualRowsHtml = manualLogs.length
        ? `<div class="pt-1.5 border-t border-slate-800/70 space-y-1">${manualLogs.map(x => `<div class="text-[11px] text-amber-300/90 leading-snug"><span class="font-mono tabular-nums">${escapeHtml(formatShortTime(x.time))}</span> · Kendala: ${escapeHtml(x.note)}</div>`).join('')}</div>`
        : '';
      return `<div class="p-3 rounded-xl ${cardCls} border space-y-1.5 text-xs"><div class="flex justify-between items-start gap-2"><div class="min-w-0"><p class="font-bold text-white truncate">${escapeHtml(nfc.name)}</p><p class="text-[11px] text-slate-400 truncate">${escapeHtml(pName)} · ${renderRoleText(nfc)}</p></div><span class="${statusCls} text-[11px] font-bold font-mono shrink-0 tabular-nums">${hasValid ? '✓ ' + validLogs.length + 'x Tap' : 'Kendala'}</span></div>${timesTxt ? `<div class="text-[11px] text-emerald-300/90 font-mono tabular-nums">Waktu Tap: ${timesTxt}</div>` : ''}${manualRowsHtml}</div>`;
    }).join('');
  $('lblGuardTodayProgress').innerText = myNfcs.length
    ? `${totalValidTaps} Tap · ${tappedNfcCount}/${myNfcs.length} Titik`
    : `0 Tap`;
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
    showToast("Verifikasi V5.0 (1 RPC)", `${verified} titik NFC wajib Anda terverifikasi langsung dari Shido Chain.`, "info");
  } catch (err) {
    showToast("Verifikasi Gagal", formatContractError(err), "error");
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
  if (!('NDEFReader' in window)) return showToast("Sensor NFC Tidak Mendukung", "Fitur ini memerlukan HP Android dan browser Chrome HTTPS.", "error");
  if (activeNdefReader) return showToast("Sensor NFC Sudah Aktif", "Langsung tempelkan HP pada stiker chip fisik NFC...", "info");
  try {
    const ndef = new NDEFReader();
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    await ndef.scan(ctrl ? { signal: ctrl.signal } : undefined);
    activeNdefReader = ndef;
    activeNdefAbortCtrl = ctrl;
    const comp = db.companies[activeGuardSession?.compId];
    const cdLabel = formatDurationLabel(comp?.nfcTapCooldownSec ?? 600);
    showToast("Sensor NFC HP Aktif", `Tempelkan HP pada stiker chip NFC (Cooldown On-Chain: ${cdLabel})...`, "info");
    ndef.onreading = event => {
      const serial = normalizeNfcUid(event.serialNumber || "");
      if (serial && !inFlightNfcSet.has(serial)) executePhysicalNfcTap(serial);
    };
    ndef.onreadingerror = () => {
      showToast("Chip NFC Gagal Dibaca", "Coba tempelkan ulang bagian belakang HP ke stiker chip NFC dengan stabil.", "warning");
    };
  } catch (_) {
    activeNdefReader = null;
    activeNdefAbortCtrl = null;
    showToast("Info Sensor NFC", "Pastikan NFC di HP Android aktif dan menggunakan Chrome HTTPS.", "warning");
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
    status, syncInfo: db.isOnline ? "Online Real-Time" : "Antrean Offline", note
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
      showToast("Sesi Wallet Tidak Valid", "Silakan login ulang untuk menandatangani laporan patroli.", "error");
      return;
    }
    const args = [comp.adminWallet, isTapped ? toBytes32(targetNfc.hash) : ethers.ZeroHash, toBytes32(manualHash || targetNfc.hash), isTapped, reasonArg, Number(tapIntent || 0)];
    const summary = isRotation
      ? `${rotationLabel}: ${targetNfc.name} (${guard.name})`
      : (isTapped ? `Tap NFC: ${targetNfc.name} (${guard.name})` : `Keterangan Manual: ${targetNfc.name} - "${note}"`);

    const txPromise = guardTxChain.then(() => sendOnChainTxDetailed("submitPatrolOnline", args, "0", summary, stealth));
    guardTxChain = txPromise.catch(() => ({ txHash: null, isNetworkError: true }));
    const txRes = await txPromise;

    if (txRes.txHash) {
      comp.allHistoryLogs.unshift(historyEntry);
      saveStateToStorage(); refreshGuardView();
      const rotLine = isRotation && rotationLabel ? `\n• Tugas Baru: ${rotationLabel}` : "";
      showToast(
        isRotation ? `🔄 ${rotationLabel}` : (isTapped ? "✅ TAP NFC BERHASIL!" : "📝 KETERANGAN MANUAL TERCATAT!"),
        `• Titik: ${targetNfc.name}\n• Jam Aktual: ${todayKey} ${timeStr}\n• Shift: ${shiftStr}${rotLine}\n• Keterangan: "${note}"${antiCheatAlert}`,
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
  else showToast("💾 Disimpan ke Antrean Offline", `${targetNfc.name} (${timeStr}) tersimpan aman di HP dan akan dikirim otomatis ke Blockchain.${antiCheatAlert}`, "warning");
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
  if (!actualNfc) return showToast("NFC Tidak Dikenali", `Chip ${normSerial} tidak terdaftar di sistem.`, "error");
  const intentUsed = forcedIntent !== null ? Number(forcedIntent) : Number(activeGuardTapIntent || 0);
  const evalRes = evaluateGuardNfcTap(comp, guard, actualNfc, true, intentUsed);

  if (evalRes.needsConfirmation) {
    const pName = comp.posts.find(p => p.id === actualNfc.postId)?.name || "Pos";
    const zName = comp.zones.find(z => z.id === actualNfc.zoneId)?.name || "Wilayah";
    const targetLabel = Number(actualNfc.tagType) === 2 ? `Patroli (${zName})` : `Statis • ${pName} (${zName})`;
    openSmartSwitchModal({ serial: normSerial, nfc: actualNfc, evalRes, targetLabel });
    return;
  }

  if (!evalRes.allowed) {
    return showToast("🚫 Akses Tap Ditolak Smart Contract", evalRes.message, "error");
  }

  const cdMs = getCompCooldownMs(comp);
  const cdKey = `${comp.id}:${guard.username}:${normalizeNfcUid(actualNfc.hash)}${intentUsed === 3 ? ':RETURN' : ''}`;
  const nowMs = getTrueActualDate().getTime();
  const elapsed = nowMs - Number(db.nfcCooldowns[cdKey] || 0);
  if (cdMs > 0 && db.nfcCooldowns[cdKey] && elapsed >= 0 && elapsed < cdMs) {
    const rem = Math.ceil((cdMs - elapsed) / 1000);
    const h = Math.floor(rem / 3600), m = Math.floor((rem % 3600) / 60), s = rem % 60;
    const remText = h > 0 ? `${h} jam ${m} menit ${s} detik` : `${m} menit ${s} detik`;
    return showToast(`⏳ Anti-Double Tap Aktif (${formatDurationLabel(comp.nfcTapCooldownSec)})`, `Titik "${actualNfc.name}" baru saja Anda tap. Tunggu ${remText} lagi.`, "warning");
  }

  let antiCheatAlert = "";
  if (manualHash && normalizeNfcUid(manualHash) !== normalizeNfcUid(actualNfc.hash) && intentUsed === 0) {
    const manualName = comp.nfcs.find(n => n.hash === manualHash)?.name || manualHash;
    antiCheatAlert = `\n\n⚠️ [ANTI-BOHONG AKTIF]: Layar memilih "${manualName}", tetapi chip fisik adalah "${actualNfc.name}". Sistem mencatat "${actualNfc.name}"!`;
  }

  const forgotDepartChecked = intentUsed === 3 && Boolean($('chkForgotDepartOnReturn')?.checked);
  const displayPoskoNote = truncateUtf8Bytes(
    forgotDepartChecked
      ? "Pulang patroli di Posko — Lupa tap berangkat"
      : (intentUsed === 2 ? `Berangkat patroli dari ${actualNfc.name}` : (intentUsed === 3 ? `Tiba kembali di ${actualNfc.name} — patroli selesai aman` : "")),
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
  if (!poskoTag) return showToast("Posko Belum Terdaftar", "Admin belum mendaftarkan NFC Posko Utama Patroli.", "warning");
  const reason = ($('txtPoskoManualNote')?.value || "").trim();
  if (!reason) return showToast("Keterangan Wajib Diisi", "Masukkan keterangan lupa tap pulang/berangkat.", "warning");
  if (utf8ByteLength(reason) > 256) return showToast("Terlalu Panjang", "Keterangan maksimal 256 byte.", "warning");
  const evalRes = evaluateGuardNfcTap(comp, guard, poskoTag, false, 3);
  if (!evalRes.allowed) return showToast("🚫 Tidak Diizinkan", evalRes.message, "error");
  await sendGuardPatrol({ comp, guard, targetNfc: poskoTag, manualHash: poskoTag.hash, isTapped: false, note: reason, tapIntent: 3 });
}

async function executeUntappedReport() {
  if (!activeGuardSession) return;
  const comp = db.companies[activeGuardSession.compId];
  const guard = findActiveGuard(comp, activeGuardSession);
  const manualHash = $('guardManualNfcSelect').value;
  const targetNfc = comp?.nfcs.find(n => n.hash === manualHash);
  const reason = $('txtUntappedReason').value.trim();
  if (!comp || !guard || !targetNfc) return showToast("Pilih Titik NFC", "Pilih titik NFC terlebih dahulu.", "warning");
  const evalRes = evaluateGuardNfcTap(comp, guard, targetNfc, false, 0);
  if (!evalRes.allowed) {
    return showToast("🚫 Akses Lapor Ditolak", evalRes.message, "error");
  }
  if (!reason) return showToast("Alasan Wajib Diisi", "Wajib mengisi alasan kenapa NFC tidak tertap!", "warning");
  if (utf8ByteLength(reason) > 256) return showToast("Alasan Terlalu Panjang", "Alasan maksimal 256 byte.", "warning");

  $('txtUntappedReason').value = '';
  updateUntappedCharCount();
  toggleGuardAccordion('untappedReport', false);
  await sendGuardPatrol({ comp, guard, targetNfc, manualHash, isTapped: false, note: reason, tapIntent: 0 });
}

