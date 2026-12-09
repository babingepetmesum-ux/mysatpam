// =========================================================================
// MySatpam.com — IvanGuard Enterprise V6.0 · Owner Panel Module
// =========================================================================
// =========================================================================
// 11. PANEL OWNER V6.0 (PULL-PAYMENT & 2-STEP OWNERSHIP)
// =========================================================================
const previewOwnerFee = v => { $('lblSliderFeeVal').innerText = `${v}% (${Math.round(parseFloat(v) * 100)} BPS)`; };

async function saveOwnerFee() {
  const val = parseFloat($('sliderPlatformFee').value);
  if (isNaN(val) || val < 0 || val > 10) return showToast(t('owner_fee_invalid_title'), t('owner_fee_invalid_msg'), "error");
  const newBps = Math.round(val * 100);
  if (newBps === Number(db.platformFeeBps)) {
    return showToast(t('common_no_changes'), t('owner_fee_same_msg', { pct: val }), "info");
  }
  const txHash = await trySendOnChainTx("setPlatformFeeBps", [newBps], "0", t('owner_fee_tx', { pct: val, bps: newBps }));
  if (txHash) { db.platformFeeBps = newBps; saveStateToStorage(); renderOwnerPanel(); showToast(t('owner_fee_saved_title'), t('owner_fee_saved_msg', { pct: val }), "success", txHash); }
}

async function ownerWithdrawPlatformFees() {
  if (Number(db.platformFeeBalance || 0) <= 0) return showToast(t('owner_withdraw_empty_title'), t('owner_withdraw_empty_msg'), "warning");
  const balStr = Number(db.platformFeeBalance || 0).toFixed(4);
  const txHash = await trySendOnChainTx("withdrawPlatformFees", [0], "0", t('owner_withdraw_tx', { bal: balStr }));
  if (txHash) { db.platformFeeBalance = 0; saveStateToStorage(); renderOwnerPanel(); showToast(t('owner_withdraw_ok_title'), t('owner_withdraw_ok_msg', { bal: balStr }), "success", txHash); }
}

async function ownerTransferPlatformOwnership() {
  const newOwner = $('inputNewPlatformOwner').value.trim();
  if (!ethers.isAddress(newOwner)) return showToast(t('owner_addr_bad_title'), t('owner_addr_bad_msg'), "warning");
  if (db.ownerWallet && newOwner.toLowerCase() === db.ownerWallet.toLowerCase()) {
    return showToast(t('owner_already_owner_title'), t('owner_already_owner_msg'), "info");
  }
  if (db.pendingOwnerWallet && newOwner.toLowerCase() === db.pendingOwnerWallet.toLowerCase()) {
    return showToast(t('owner_already_pending_title'), t('owner_already_pending_msg'), "info");
  }
  const txHash = await trySendOnChainTx("transferPlatformOwnership", [newOwner], "0", t('owner_transfer_tx', { addr: newOwner }));
  if (txHash) { db.pendingOwnerWallet = newOwner; $('inputNewPlatformOwner').value = ''; saveStateToStorage(); renderOwnerPanel(); showToast(t('owner_transfer_ok_title'), t('owner_transfer_ok_msg', { addr: newOwner }), "success", txHash); }
}

async function ownerCancelPendingOwnership() {
  const txHash = await trySendOnChainTx("cancelPendingOwnership", [], "0", t('owner_cancel_tx'));
  if (txHash) { db.pendingOwnerWallet = ""; saveStateToStorage(); renderOwnerPanel(); showToast(t('owner_cancel_ok_title'), t('owner_cancel_ok_msg'), "info", txHash); }
}

async function acceptPlatformOwnershipTx() {
  const txHash = await trySendOnChainTx("acceptPlatformOwnership", [], "0", t('owner_accept_tx'));
  if (txHash) {
    db.ownerWallet = connectedMetaMaskAddress; db.pendingOwnerWallet = "";
    saveStateToStorage(); updatePendingOwnerBanner();
    setShortcutVisibility(true);
    switchMode('owner');
    showToast(t('owner_accept_ok_title'), t('owner_accept_ok_msg'), "success", txHash);
  }
}

function renderOwnerPanel() {
  const list = Object.values(db.companies);
  $('lblOwnerCompCount').innerText = t('owner_comp_count', { count: list.length });
  $('lblOwnerActiveFee').innerText = `${(db.platformFeeBps / 100).toFixed(1)}%`;
  $('lblOwnerFeeBalance').innerText = `${Number(db.platformFeeBalance || 0).toFixed(4)} SHIDO`;
  $('lblOwnerRevenue').innerText = `${Number(db.totalPlatformRevenue || 0).toFixed(4)} SHIDO`;
  $('lblOwnerEscrowTotal').innerText = `${Number(db.totalGasTanksEscrowed || 0).toFixed(4)} SHIDO`;
  $('lblCurrentOwnerAddr').innerText = db.ownerWallet || "-";
  const hasPending = Boolean(db.pendingOwnerWallet && db.pendingOwnerWallet !== ethers.ZeroAddress);
  $('boxPendingOwnerInfo').classList.toggle('hidden', !hasPending);
  if (hasPending) $('lblPendingOwnerAddr').innerText = db.pendingOwnerWallet;
  const pct = db.platformFeeBps / 100;
  $('sliderPlatformFee').value = pct;
  previewOwnerFee(pct);
  const idxInput = $('inputOwnerIndexerUrl');
  const activeIdxUrl = typeof getEffectiveIndexerUrl === 'function' ? getEffectiveIndexerUrl(null) : (db.platformIndexerUrl || '');
  if (idxInput && document.activeElement !== idxInput) idxInput.value = activeIdxUrl;
  const idxStatus = $('lblOwnerIndexerStatus');
  if (idxStatus && !idxStatus.dataset.tested) {
    idxStatus.textContent = activeIdxUrl ? t('owner_indexer_active', { url: activeIdxUrl }) : t('owner_indexer_none');
  }
  const onTail = Number(db.onlineRefundTailGas ?? 19310);
  const btTail = Number(db.batchRefundTailGas ?? 17650);
  if ($('lblOwnerTailGasCurrent')) {
    $('lblOwnerTailGasCurrent').textContent = t('owner_tail_cur_fmt', { online: onTail, batch: btTail });
  }
  const onEl = $('inputOwnerOnlineTailGas');
  const btEl = $('inputOwnerBatchTailGas');
  if (onEl && document.activeElement !== onEl) onEl.value = onTail;
  if (btEl && document.activeElement !== btEl) btEl.value = btTail;
  $('ownerCompaniesTable').innerHTML = list.map(c =>
    `<tr class="hover:bg-slate-900/40"><td class="py-3 px-3"><span class="font-mono text-amber-400 font-bold block">${escapeHtml(c.id)}</span><span class="font-semibold text-white">${escapeHtml(c.name)}</span></td><td class="py-3 px-3 font-mono text-emerald-400">${escapeHtml(c.adminWallet)}</td><td class="py-3 px-3 text-slate-300">${escapeHtml(t('owner_shift_col', { mode: c.shiftRule?.mode || 2 }))}</td><td class="py-3 px-3 font-mono text-emerald-400">${Number(c.gasTank || 0).toFixed(4)} SHIDO</td><td class="py-3 px-3 text-right"><button onclick="openCompanyAdminPanel('${escapeAttr(c.id)}')" class="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-emerald-400 rounded-lg text-[11px] font-bold">${escapeHtml(t('owner_open_admin_btn'))}</button></td></tr>`
  ).join('');
}

function ownerSavePlatformIndexerUrl() {
  const raw = ($('inputOwnerIndexerUrl')?.value || '').trim();
  if (raw && !/^https?:\/\/.+/i.test(raw)) {
    return showToast(t('owner_idx_bad_url'), t('owner_idx_bad_url_local_msg'), "warning");
  }
  db.platformIndexerUrl = raw;
  saveStateToStorage();
  const idxStatus = $('lblOwnerIndexerStatus');
  if (idxStatus) {
    delete idxStatus.dataset.tested;
    const eff = typeof getEffectiveIndexerUrl === 'function' ? getEffectiveIndexerUrl(null) : raw;
    idxStatus.className = 'text-[11px] font-mono text-emerald-300 break-all';
    idxStatus.textContent = eff ? t('owner_idx_local_saved_status', { url: eff }) : t('owner_idx_local_reset_status');
  }
  showToast(
    t(raw ? 'owner_idx_local_saved_title' : 'owner_idx_local_reset_title'),
    t(raw ? 'owner_idx_local_saved_msg' : 'owner_idx_local_reset_msg'),
    "success"
  );
}

async function ownerTestPlatformIndexer() {
  const raw = ($('inputOwnerIndexerUrl')?.value || '').trim() || (typeof getEffectiveIndexerUrl === 'function' ? getEffectiveIndexerUrl(null) : '');
  if (!raw || !/^https?:\/\/.+/i.test(raw)) {
    return showToast(t('owner_idx_empty_title'), t('owner_idx_empty_health_msg'), "warning");
  }
  const btn = $('btnOwnerTestIndexer');
  const statusEl = $('lblOwnerIndexerStatus');
  const healthUrl = raw.replace(/\/logs(\?.*)?$/i, '/health');
  if (btn) { btn.disabled = true; btn.textContent = t('owner_idx_testing'); }
  try {
    const resp = await fetch(healthUrl, { cache: 'no-store' });
    const data = await resp.json();
    if (!resp.ok || !data?.ok) throw new Error(data?.error || `HTTP ${resp.status}`);
    const loc = getAppLocale();
    const blockFmt = Number(data.lastSyncedBlock || 0).toLocaleString(loc);
    const logsFmt = Number(data.totalIndexedLogs || 0).toLocaleString(loc);
    if (statusEl) {
      statusEl.dataset.tested = '1';
      statusEl.className = 'text-[11px] font-mono text-emerald-400 break-all';
      statusEl.textContent = t('owner_idx_test_ok_status', { block: blockFmt, logs: logsFmt });
    }
    showToast(t('owner_idx_test_ok_title'), t('owner_idx_test_ok_msg', { block: blockFmt, logs: logsFmt }), "success");
  } catch (err) {
    if (statusEl) {
      statusEl.dataset.tested = '1';
      statusEl.className = 'text-[11px] font-mono text-rose-400 break-all';
      statusEl.textContent = t('owner_idx_test_fail_status', { err: err?.message || t('owner_idx_test_no_resp') });
    }
    showToast(t('owner_idx_test_fail_title'), err?.message || t('owner_idx_test_fail_hint'), "error");
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = t('owner_indexer_test'); }
  }
}

function ownerUseRecommendedTailGas() {
  if ($('inputOwnerOnlineTailGas')) $('inputOwnerOnlineTailGas').value = 19310;
  if ($('inputOwnerBatchTailGas')) $('inputOwnerBatchTailGas').value = 17650;
}

async function ownerSaveRefundTailGas() {
  const onVal = parseInt($('inputOwnerOnlineTailGas')?.value, 10);
  const btVal = parseInt($('inputOwnerBatchTailGas')?.value, 10);
  if (isNaN(onVal) || onVal < 0 || onVal > 30000 || isNaN(btVal) || btVal < 0 || btVal > 30000) {
    return showToast(t('common_invalid_value'), t('owner_tail_invalid_msg'), "warning");
  }
  if (onVal === Number(db.onlineRefundTailGas) && btVal === Number(db.batchRefundTailGas)) {
    return showToast(t('common_no_changes'), t('owner_tail_same_msg'), "info");
  }
  const btn = $('btnOwnerSaveTailGas');
  if (btn) btn.disabled = true;
  try {
    const txHash = await trySendOnChainTx(
      "setRefundTailGas",
      [onVal, btVal],
      "0",
      t('owner_tail_tx', { online: onVal, batch: btVal })
    );
    if (txHash) {
      db.onlineRefundTailGas = onVal;
      db.batchRefundTailGas = btVal;
      saveStateToStorage();
      renderOwnerPanel();
      showToast(t('owner_tail_saved_title'), t('owner_tail_saved_msg', { online: onVal, batch: btVal }), "success", txHash);
    }
  } finally {
    if (btn) btn.disabled = false;
  }
}


