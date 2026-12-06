// =========================================================================
// MySatpam.com — IvanGuard Enterprise V5.0 · Owner Panel Module
// =========================================================================
// =========================================================================
// 11. PANEL OWNER V5.0 (PULL-PAYMENT & 2-STEP OWNERSHIP)
// =========================================================================
const previewOwnerFee = v => { $('lblSliderFeeVal').innerText = `${v}% (${Math.round(parseFloat(v) * 100)} BPS)`; };

async function saveOwnerFee() {
  const val = parseFloat($('sliderPlatformFee').value);
  if (isNaN(val) || val < 0 || val > 10) return showToast("Komisi Tidak Valid", "Komisi wajib 0% hingga 10%!", "error");
  const newBps = Math.round(val * 100);
  if (newBps === Number(db.platformFeeBps)) {
    return showToast("Tidak Ada Perubahan", `Komisi sudah aktif di ${val}% (${newBps} bps) · 0 gas.`, "info");
  }
  const txHash = await trySendOnChainTx("setPlatformFeeBps", [newBps], "0", `Set Platform Fee ${val}%`);
  if (txHash) { db.platformFeeBps = newBps; saveStateToStorage(); renderOwnerPanel(); showToast("Komisi Disimpan", `Komisi diperbarui ke ${val}% (${newBps} bps).`, "success", txHash); }
}

async function ownerWithdrawPlatformFees() {
  if (Number(db.platformFeeBalance || 0) <= 0) return showToast("Saldo Kosong", "Belum ada saldo komisi siap tarik.", "warning");
  const txHash = await trySendOnChainTx("withdrawPlatformFees", [0], "0", `Tarik Komisi Platform (${Number(db.platformFeeBalance).toFixed(4)} SHIDO)`);
  if (txHash) { db.platformFeeBalance = 0; saveStateToStorage(); renderOwnerPanel(); showToast("Komisi Ditarik", "Seluruh komisi platform berhasil dikirim ke wallet Owner.", "success", txHash); }
}

async function ownerTransferPlatformOwnership() {
  const newOwner = $('inputNewPlatformOwner').value.trim();
  if (!ethers.isAddress(newOwner)) return showToast("Alamat Tidak Valid", "Masukkan alamat EVM (0x...) yang valid.", "warning");
  if (db.ownerWallet && newOwner.toLowerCase() === db.ownerWallet.toLowerCase()) {
    return showToast("Alamat Sudah Menjadi Owner", "Alamat tersebut sudah menjadi Owner aktif saat ini (0 gas).", "info");
  }
  if (db.pendingOwnerWallet && newOwner.toLowerCase() === db.pendingOwnerWallet.toLowerCase()) {
    return showToast("Sudah Diajukan", "Alamat tersebut sudah terdaftar sebagai calon Owner menunggu konfirmasi (0 gas).", "info");
  }
  const txHash = await trySendOnChainTx("transferPlatformOwnership", [newOwner], "0", `Ajukan Transfer Ownership ke ${newOwner}`);
  if (txHash) { db.pendingOwnerWallet = newOwner; $('inputNewPlatformOwner').value = ''; saveStateToStorage(); renderOwnerPanel(); showToast("Transfer Diajukan (Tahap 1/2)", `Calon owner ${newOwner} harus klik "Terima Ownership" untuk menyelesaikan.`, "success", txHash); }
}

async function ownerCancelPendingOwnership() {
  const txHash = await trySendOnChainTx("cancelPendingOwnership", [], "0", "Batalkan Pengajuan Transfer Ownership");
  if (txHash) { db.pendingOwnerWallet = ""; saveStateToStorage(); renderOwnerPanel(); showToast("Dibatalkan", "Pengajuan transfer ownership dibatalkan.", "info", txHash); }
}

async function acceptPlatformOwnershipTx() {
  const txHash = await trySendOnChainTx("acceptPlatformOwnership", [], "0", "Terima Platform Ownership (Tahap 2/2)");
  if (txHash) {
    db.ownerWallet = connectedMetaMaskAddress; db.pendingOwnerWallet = "";
    saveStateToStorage(); updatePendingOwnerBanner();
    setShortcutVisibility(true);
    switchMode('owner');
    showToast("Ownership Diterima!", "Wallet Anda resmi menjadi Owner Platform IvanGuard V5.0.", "success", txHash);
  }
}

function renderOwnerPanel() {
  const list = Object.values(db.companies);
  $('lblOwnerCompCount').innerText = `${list.length} Perusahaan`;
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
    idxStatus.textContent = activeIdxUrl ? `Aktif: ${activeIdxUrl}` : 'Belum diatur (menggunakan fallback Explorer/RPC).';
  }
  $('ownerCompaniesTable').innerHTML = list.map(c =>
    `<tr class="hover:bg-slate-900/40"><td class="py-3 px-3"><span class="font-mono text-amber-400 font-bold block">${escapeHtml(c.id)}</span><span class="font-semibold text-white">${escapeHtml(c.name)}</span></td><td class="py-3 px-3 font-mono text-emerald-400">${escapeHtml(c.adminWallet)}</td><td class="py-3 px-3 text-slate-300">${escapeHtml(c.shiftRule?.mode || 2)} Shift</td><td class="py-3 px-3 font-mono text-emerald-400">${Number(c.gasTank || 0).toFixed(4)} SHIDO</td><td class="py-3 px-3 text-right"><button onclick="openCompanyAdminPanel('${escapeAttr(c.id)}')" class="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-emerald-400 rounded-lg text-[11px] font-bold">Buka Panel PT</button></td></tr>`
  ).join('');
}

function ownerSavePlatformIndexerUrl() {
  const raw = ($('inputOwnerIndexerUrl')?.value || '').trim();
  if (raw && !/^https?:\/\/.+/i.test(raw)) {
    return showToast("URL Tidak Valid", "Alamat Indexer harus diawali http:// atau https:// (atau kosongkan untuk default).", "warning");
  }
  db.platformIndexerUrl = raw;
  saveStateToStorage();
  const idxStatus = $('lblOwnerIndexerStatus');
  if (idxStatus) {
    delete idxStatus.dataset.tested;
    const eff = typeof getEffectiveIndexerUrl === 'function' ? getEffectiveIndexerUrl(null) : raw;
    idxStatus.className = 'text-[11px] font-mono text-emerald-300 break-all';
    idxStatus.textContent = eff ? `Tersimpan: ${eff}` : 'Direset ke jalur bawaan.';
  }
  showToast(raw ? "Indexer Platform Disimpan" : "Indexer Direset", raw ? "Seluruh perusahaan di browser ini akan membaca arsip 10 tahun dari Indexer tersebut." : "Kembali ke konfigurasi default.", "success");
}

async function ownerTestPlatformIndexer() {
  const raw = ($('inputOwnerIndexerUrl')?.value || '').trim() || (typeof getEffectiveIndexerUrl === 'function' ? getEffectiveIndexerUrl(null) : '');
  if (!raw || !/^https?:\/\/.+/i.test(raw)) {
    return showToast("URL Kosong", "Masukkan URL Cloudflare Indexer terlebih dahulu.", "warning");
  }
  const btn = $('btnOwnerTestIndexer');
  const statusEl = $('lblOwnerIndexerStatus');
  const healthUrl = raw.replace(/\/logs(\?.*)?$/i, '/health');
  if (btn) { btn.disabled = true; btn.textContent = 'Menguji...'; }
  try {
    const resp = await fetch(healthUrl, { cache: 'no-store' });
    const data = await resp.json();
    if (!resp.ok || !data?.ok) throw new Error(data?.error || `HTTP ${resp.status}`);
    if (statusEl) {
      statusEl.dataset.tested = '1';
      statusEl.className = 'text-[11px] font-mono text-emerald-400 break-all';
      statusEl.textContent = `OK · Blok #${Number(data.lastSyncedBlock || 0).toLocaleString('id-ID')} · ${Number(data.totalIndexedLogs || 0).toLocaleString('id-ID')} log tersimpan`;
    }
    showToast("Indexer Terhubung", `Aktif di blok #${Number(data.lastSyncedBlock || 0).toLocaleString('id-ID')} (${Number(data.totalIndexedLogs || 0).toLocaleString('id-ID')} log).`, "success");
  } catch (err) {
    if (statusEl) {
      statusEl.dataset.tested = '1';
      statusEl.className = 'text-[11px] font-mono text-rose-400 break-all';
      statusEl.textContent = `Gagal terhubung: ${err?.message || 'Tidak merespons'}`;
    }
    showToast("Tes Indexer Gagal", err?.message || "Periksa URL Cloudflare Worker Anda.", "error");
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'Tes Koneksi'; }
  }
}


