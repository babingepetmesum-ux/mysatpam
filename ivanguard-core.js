// =========================================================================
// MySatpam.com — IvanGuard Enterprise V6.0 · Core Engine (V5 & V6 Compat)
// =========================================================================
// =========================================================================
// 1. KONFIGURASI UTAMA & HUMAN-READABLE ABI V6.0 (AUTO-COMPAT V5.0)
//    >> ALAMAT KONTRAK AKTIF DI SHIDO MAINNET (IvanGuardEnterpriseV6.sol Deployed) <<
// =========================================================================
const SHIDOGUARD_CONTRACT_ADDRESS = "0xf1DD87680A8bc6867949EB52201AaC8Ec653d9f5";
// Opsional: isi URL foto logo default (misal "https://domain-bujp.com/logo.png" atau "/logo.png") agar tampil otomatis di semua perangkat
const DEFAULT_BUJP_LOGO_URL = "";
// URL Cloudflare Worker Indexer Platform (berlaku otomatis untuk seluruh perusahaan — dapat diubah di Panel Owner)
const DEFAULT_CLOUDFLARE_INDEXER_URL = "https://ivanguard-indexer.babi-ngepet-mesum.workers.dev/logs";
// Project ID Reown / WalletConnect Cloud untuk scan QR wallet HP (mysatpam.com)
const DEFAULT_WALLETCONNECT_PROJECT_ID = "aceca16543647ca0710838601b7771ed";
const SHIDO_CHAIN_ID_NUM = 9008;
const SHIDO_CHAIN_ID_HEX = "0x2330";
const SHIDO_EXPLORER_URL = "https://shidoscan.com";
const SHIDO_EXPLORER_API_URLS = [
  "https://shidoscan.net/api",
  "https://shidoscan.com/api"
];
const SHIDO_RPC_URLS = [
  "https://evm.shidoscan.net",
  "https://rpc-nodes.shidoscan.com",
  "https://evm.shidoscan.com",
  "https://lb.routeme.sh/rpc/evm/9008"
];
const RPC_HEALTH_TTL_MS = 300000;        // 5 menit (hemat RPC health check)
const GAS_PRICE_CACHE_TTL_MS = 60000;    // 60 detik cache eth_gasPrice
const PLATFORM_META_CACHE_TTL_MS = 300000; // 5 menit cache platformOwner/feeBps
const CHAIN_TIME_CACHE_TTL_MS = 180000;  // 3 menit cache block timestamp (monotonic clock jalan lokal)
const GUARD_BAL_CACHE_TTL_MS = 45000;    // 45 detik cache saldo shadow wallet per satpam
const STORAGE_KEY = "IVANGUARD_V6_0_" + SHIDOGUARD_CONTRACT_ADDRESS.slice(2, 10).toUpperCase();
const GUARD_SESSION_KEY = STORAGE_KEY + "_GUARD_SESSION";
const TENANT_LOCK_KEY = STORAGE_KEY + "_TENANT_LOCK";
const LAST_VIEW_KEY = STORAGE_KEY + "_LAST_VIEW";
const WALLET_LAST_ID_KEY = STORAGE_KEY + "_LAST_WALLET_ID";

const SHIDOGUARD_ABI = [
  // Custom Errors V5.0 + V6.0 (41 Errors — Synced dengan IvanGuardEnterpriseV6)
  "error AccountRoleConflict()",
  "error AntiBackdatingDetected()",
  "error CompanyAlreadyRegistered()",
  "error CompanyNotRegistered()",
  "error CooldownActive()",
  "error DirectTransferNotAllowed()",
  "error GuardUnauthorized()",
  "error GuardWalletConflict()",
  "error GuardWalletMustBeEOA()",
  "error InsufficientBalance()",
  "error InvalidAddress()",
  "error InvalidBatchSize()",
  "error InvalidDutyType()",
  "error InvalidFeeBps()",
  "error InvalidGasConfig()",
  "error InvalidId()",
  "error InvalidSecurityConfig()",
  "error InvalidShiftRule()",
  "error InvalidTagType()",
  "error InvalidTapIntent()",
  "error InvalidTextLength()",
  "error LeaderUnauthorized()",
  "error LeaderWalletConflict()",
  "error MasterTagRequiredForCheckIn()",
  "error NfcInactive()",
  "error NoExcessFunds()",
  "error NoPendingOwnership()",
  "error NotPendingOwner()",
  "error OfflineTimestampExpired()",
  "error OnlyCompanyAdmin()",
  "error OnlyPlatformOwner()",
  "error OutOfGuardScope()",
  "error PatrolMasterTagOnly()",
  "error PatrolMasterTagRequired()",
  "error PhysicalTapForbidsReason()",
  "error PhysicalTapRequiredForRotation()",
  "error PostInactive()",
  "error ReentrantCall()",
  "error TransferFailed()",
  "error UnknownFunction()",
  "error ZoneInactive()",
  // Events V5.0 + V6.0 (27 Events — Synced dengan IvanGuardEnterpriseV6)
  "event CompanyBrandingUpdated(address indexed adminWallet, uint8 target, string name, string logoUrl)",
  "event CompanyRegistered(address indexed adminWallet, uint256 netGas, uint256 fee)",
  "event ExcessFundsRescued(address indexed to, uint256 amount)",
  "event GasConfigUpdated(address indexed adminWallet, uint256 maxGasPriceRefund, uint256 initialGuardFloat)",
  "event GasTankDeposited(address indexed adminWallet, uint256 netAdded, uint256 fee, uint256 totalBalance)",
  "event GasTankWithdrawn(address indexed adminWallet, uint256 amount)",
  "event GuardDutyRotated(address indexed adminWallet, bytes32 indexed usernameHash, uint8 oldDutyType, uint8 newDutyType, bytes32 indexed postId, bytes32 zoneId, bytes32 masterNfcHash, uint256 rotatedAt)",
  "event GuardDutyTypeUpdated(address indexed adminWallet, bytes32 indexed usernameHash, uint8 dutyType)",
  "event GuardFloatToppedUp(address indexed adminWallet, bytes32 indexed usernameHash, address indexed guardWallet, uint256 amount)",
  "event GuardSaved(address indexed adminWallet, bytes32 indexed usernameHash, address activeWallet, uint8 dutyType, bool isActive)",
  "event LeaderSaved(address indexed adminWallet, bytes32 indexed usernameHash, address activeWallet, bool isActive)",
  "event NFCPointSaved(address indexed adminWallet, bytes32 indexed postId, bytes32 indexed nfcHash, uint8 tagType, string defaultNote, bool isActive)",
  "event NFCTagTypeUpdated(address indexed adminWallet, bytes32 indexed postId, bytes32 indexed nfcHash, uint8 tagType)",
  "event PatrolGasRefunded(address indexed adminWallet, address indexed guardWallet, uint256 gasRefunded)",
  "event PatrolRecorded(address indexed adminWallet, uint256 indexed logId, uint256 indexed dayIndex, bytes32 usernameHash, bytes32 zoneId, bytes32 postId, bytes32 recordedNfcHash, bool isPhysicallyTapped, bool isOfflineSynced, uint8 shiftIndex, uint8 tapIntent, uint256 actualTapTime, string note)",
  "event PlatformFeeUpdated(uint256 oldBps, uint256 newBps)",
  "event PlatformFeeWithdrawn(address indexed owner, uint256 amount)",
  "event PlatformOwnershipCancelled(address indexed currentOwner, address indexed cancelledPendingOwner)",
  "event PlatformOwnershipProposed(address indexed currentOwner, address indexed pendingOwner)",
  "event PlatformOwnerTransferred(address indexed oldOwner, address indexed newOwner)",
  "event PostRenamed(address indexed adminWallet, bytes32 indexed zoneId, bytes32 indexed postId, string newName)",
  "event PostSaved(address indexed adminWallet, bytes32 indexed zoneId, bytes32 indexed postId, bool isActive)",
  "event RefundTailGasUpdated(uint256 onlineTailGas, uint256 batchTailGas)",
  "event SecurityConfigUpdated(address indexed adminWallet, uint32 nfcTapCooldownSec, uint32 maxOfflineAgeSec)",
  "event ShiftRuleUpdated(address indexed adminWallet, uint8 shiftMode, uint16 s1, uint16 s2, uint16 s3, int8 tz)",
  "event ZoneRenamed(address indexed adminWallet, bytes32 indexed zoneId, string newName)",
  "event ZoneSaved(address indexed adminWallet, bytes32 indexed zoneId, bool isActive)",
  // Platform Views V5.0 + V6.0
  "function CONTRACT_VERSION() view returns (uint8)",
  "function platformOwner() view returns (address)",
  "function pendingPlatformOwner() view returns (address)",
  "function platformFeeBps() view returns (uint256)",
  "function platformFeeBalance() view returns (uint256)",
  "function totalPlatformFeeEarned() view returns (uint256)",
  "function totalGasTanksEscrowed() view returns (uint256)",
  "function onlineRefundTailGas() view returns (uint256)",
  "function batchRefundTailGas() view returns (uint256)",
  "function getRegisteredCompanies() view returns (address[])",
  // Company & Ultra-Low RPC Snapshot Views V6.0
  "function companies(address) view returns (address adminWallet, uint32 nfcTapCooldownSec, uint32 maxOfflineAgeSec, bool isRegistered, uint48 totalGuards, uint48 totalLogs, uint112 maxGasPriceRefund, uint128 gasTankBalance, uint128 initialGuardFloat, tuple(uint8 shiftMode, uint16 shift1Start, uint16 shift2Start, uint16 shift3Start, int8 timezoneOffset) shiftRule, string name)",
  "function companyGuards(address, bytes32) view returns (address activeWallet, uint8 dutyType, uint40 dutyUpdatedAt, uint40 lastVerifiedTapTime, bool isActive, bytes32 currentZoneId, bytes32 currentPostId, string profile)",
  "function walletToUsernameHash(address, address) view returns (bytes32)",
  "function companyLeaders(address, bytes32) view returns (address activeWallet, uint40 createdAt, bool isActive, string profile)",
  "function leaderWalletToHash(address, address) view returns (bytes32)",
  "function getCurrentDayIndex(address _adminWallet, uint256 _timestamp) view returns (uint256)",
  "function getCompanySnapshot(address _adminWallet) view returns (tuple(tuple(address adminWallet, uint32 nfcTapCooldownSec, uint32 maxOfflineAgeSec, bool isRegistered, uint48 totalGuards, uint48 totalLogs, uint112 maxGasPriceRefund, uint128 gasTankBalance, uint128 initialGuardFloat, tuple(uint8 shiftMode, uint16 shift1Start, uint16 shift2Start, uint16 shift3Start, int8 timezoneOffset) shiftRule, string name) company, tuple(string name, string logoUrl, bool customized) headerBranding, tuple(string name, string logoUrl, bool customized) heroBranding, tuple(bytes32 zoneId, string zoneName, bool isActive)[] zones, tuple(bytes32 postId, bytes32 zoneId, string postName, bool isActive)[] posts, tuple(bytes32 nfcHash, bytes32 zoneId, bytes32 postId, uint8 tagType, bool isActive, string nfcName, string defaultTapNote)[] nfcs, bytes32[] guardHashes, tuple(address activeWallet, uint8 dutyType, uint40 dutyUpdatedAt, uint40 lastVerifiedTapTime, bool isActive, bytes32 currentZoneId, bytes32 currentPostId, string profile)[] guards, bytes32[] leaderHashes, tuple(address activeWallet, uint40 createdAt, bool isActive, string profile)[] leaders) snap)",
  "function getCompanyTodayTaps(address _adminWallet) view returns (tuple(bytes32 nfcHash, uint32 lastDayIndex, uint48 lastTapTime, uint8 shiftIndex, bool isPhysicallyTapped, bytes20 lastGuardTag)[] taps)",
  // Owner Actions V5.0 + V6.0
  "function setPlatformFeeBps(uint256 _newFeeBps)",
  "function setRefundTailGas(uint256 _onlineTail, uint256 _batchTail)",
  "function withdrawPlatformFees(uint256 _amount)",
  "function rescueExcessFunds(address _to)",
  "function transferPlatformOwnership(address _newOwner)",
  "function acceptPlatformOwnership()",
  "function cancelPendingOwnership()",
  // Company Admin Actions V5.0 + V6.0
  "function registerCompanyWithWallet(string _name, uint8 _shiftMode, uint16 _shift1Start, uint16 _shift2Start, uint16 _shift3Start, int8 _timezoneOffset) payable",
  "function depositGasTank() payable",
  "function withdrawGasTank(uint256 _amount)",
  "function updateGasConfig(uint256 _maxGasPriceRefund, uint256 _initialGuardFloat)",
  "function updateSecurityConfig(uint32 _nfcTapCooldownSec, uint32 _maxOfflineAgeSec)",
  "function updateShiftRule(uint8 _mode, uint16 _s1, uint16 _s2, uint16 _s3, int8 _tz)",
  "function updateCompanyBranding(uint8 _target, string _name, string _logoUrl)",
  "function saveZone(bytes32 _zoneId, string _name, bool _isActive)",
  "function editZoneName(bytes32 _zoneId, string _newName)",
  "function savePost(bytes32 _zoneId, bytes32 _postId, string _name, bool _isActive)",
  "function editPostName(bytes32 _postId, string _newName)",
  "function saveNFCPoint(bytes32 _zoneId, bytes32 _postId, bytes32 _nfcHash, string _nfcName, string _defaultTapNote, uint8 _tagType, bool _isActive)",
  "function setNfcTagType(bytes32 _nfcHash, uint8 _tagType)",
  "function editNfcDefaultNote(bytes32 _nfcHash, string _newDefaultTapNote)",
  "function saveGuard(bytes32 _usernameHash, address _guardWallet, string _profile, uint8 _dutyType, bool _isActive)",
  "function saveLeader(bytes32 _usernameHash, address _leaderWallet, string _profile, bool _isActive)",
  "function setGuardDutyType(bytes32 _usernameHash, uint8 _dutyType)",
  "function topUpGuardFloat(bytes32 _usernameHash)",
  // Guard Patrol & Rotation Actions V5.0 + V6.0
  "function submitPatrolOnline(address _adminWallet, bytes32 _hwNfcHash, bytes32 _manNfcHash, bool _isPhysicallyTapped, string _reason, uint8 _tapIntent)",
  "function submitOfflineBatchPatrol(address _adminWallet, tuple(bytes32 hwNfcHash, bytes32 manNfcHash, bool isPhysicallyTapped, string reason, uint256 tapTime, uint8 tapIntent)[] _items)"
];

const V5_SNAPSHOT_ABI = [
  "function getCompanySnapshot(address _adminWallet) view returns (tuple(tuple(address adminWallet, uint32 nfcTapCooldownSec, uint32 maxOfflineAgeSec, bool isRegistered, uint48 totalGuards, uint48 totalLogs, uint112 maxGasPriceRefund, uint128 gasTankBalance, uint128 initialGuardFloat, tuple(uint8 shiftMode, uint16 shift1Start, uint16 shift2Start, uint16 shift3Start, int8 timezoneOffset) shiftRule, string name) company, tuple(string name, string logoUrl, bool customized) headerBranding, tuple(string name, string logoUrl, bool customized) heroBranding, tuple(bytes32 zoneId, string zoneName, bool isActive)[] zones, tuple(bytes32 postId, bytes32 zoneId, string postName, bool isActive)[] posts, tuple(bytes32 nfcHash, bytes32 zoneId, bytes32 postId, uint8 tagType, bool isActive, string nfcName, string defaultTapNote)[] nfcs, bytes32[] guardHashes, tuple(address activeWallet, uint8 dutyType, uint40 dutyUpdatedAt, uint40 lastVerifiedTapTime, bool isActive, bytes32 currentZoneId, bytes32 currentPostId, string profile)[] guards) snap)"
];

let platformMetaCachedAt = 0;
const guardBalanceCache = new Map();
const _utf8Encoder = new TextEncoder();
const _utf8Decoder = new TextDecoder();
const _contractCache = new WeakMap();
const utf8ByteLength = str => _utf8Encoder.encode(String(str ?? "")).length;

function getContract(runner) {
  if (!runner) return null;
  let cached = _contractCache.get(runner);
  if (!cached) {
    cached = new ethers.Contract(SHIDOGUARD_CONTRACT_ADDRESS, abiInterface, runner);
    _contractCache.set(runner, cached);
  }
  return cached;
}

function truncateUtf8Bytes(str, maxBytes) {
  const s = String(str ?? "");
  if (utf8ByteLength(s) <= maxBytes) return s;
  let out = "", bytes = 0;
  for (const ch of s) {
    const chBytes = _utf8Encoder.encode(ch).length;
    if (bytes + chBytes > maxBytes) break;
    out += ch;
    bytes += chBytes;
  }
  return out;
}

let _detectedContractVer = null;
let _detectContractPromise = null;
const v5SnapshotInterface = typeof ethers !== "undefined" ? new ethers.Interface(V5_SNAPSHOT_ABI) : null;

function getDetectedContractVersionSync() {
  return _detectedContractVer || 6;
}

async function detectContractVersion(runner) {
  if (_detectedContractVer !== null) return _detectedContractVer;
  if (SHIDOGUARD_CONTRACT_ADDRESS === ethers.ZeroAddress) return 6;
  const prov = runner || browserProvider || rpcReadProvider;
  if (!prov) return 6;
  if (_detectContractPromise) return _detectContractPromise;
  _detectContractPromise = (async () => {
    try {
      const ver = await withTimeout(getContract(prov).CONTRACT_VERSION(), 5000, "Ver Timeout");
      const n = Number(ver || 0);
      if (n >= 6) {
        _detectedContractVer = n;
        return n;
      }
      _detectedContractVer = 5;
      return 5;
    } catch (err) {
      const msg = String(err?.shortMessage || err?.message || "");
      const hasRevertData = Boolean(err?.data || err?.info?.error?.data || err?.error?.data || err?.code === "CALL_EXCEPTION");
      if (hasRevertData || /UnknownFunction|missing revert data|CALL_EXCEPTION/i.test(msg)) {
        _detectedContractVer = 5;
        return 5;
      }
      return 6;
    } finally {
      _detectContractPromise = null;
    }
  })();
  return _detectContractPromise;
}

async function fetchCompanySnapshotV5(runner, adminAddr) {
  if (!runner || !adminAddr || adminAddr === ethers.ZeroAddress) return null;
  const ver = await detectContractVersion(runner);
  try {
    if (ver >= 6) {
      return await withTimeout(getContract(runner).getCompanySnapshot(adminAddr), 12000);
    }
    const cV5 = new ethers.Contract(SHIDOGUARD_CONTRACT_ADDRESS, v5SnapshotInterface, runner);
    return await withTimeout(cV5.getCompanySnapshot(adminAddr), 12000);
  } catch (_) {
    return null;
  }
}

async function fetchCompanyHeaderCompat(runner, adminAddr) {
  if (!runner || !adminAddr || adminAddr === ethers.ZeroAddress) return { cData: null, snap: null };
  const snap = await fetchCompanySnapshotV5(runner, adminAddr);
  if (snap) return { cData: snap.company, snap };
  const cData = await withTimeout(getContract(runner).companies(adminAddr), 10000).catch(() => null);
  return { cData, snap: null };
}

function normalizeOnChainGuardRecord(raw) {
  if (!raw) return null;
  const meta = parseJsonSafe(raw.profile, null);
  return {
    activeWallet: raw.activeWallet || ethers.ZeroAddress,
    profile: String(raw.profile || ""),
    name: String(meta?.name || raw.profile || "").trim(),
    username: String(meta?.username || "").trim().toLowerCase(),
    role: meta?.role === 'pimpinan' ? 'pimpinan' : 'guard',
    dutyType: Number(raw.dutyType || 0),
    currentZoneId: raw.currentZoneId || ethers.ZeroHash,
    currentPostId: raw.currentPostId || ethers.ZeroHash,
    dutyUpdatedAt: Number(raw.dutyUpdatedAt || 0),
    lastVerifiedTapTime: Number(raw.lastVerifiedTapTime || 0),
    isActive: Boolean(raw.isActive)
  };
}

function normalizeOnChainLeaderRecord(raw) {
  if (!raw) return null;
  const meta = parseJsonSafe(raw.profile, null);
  return {
    activeWallet: raw.activeWallet || ethers.ZeroAddress,
    profile: String(raw.profile || ""),
    name: String(meta?.name || raw.profile || "").trim(),
    username: String(meta?.username || "").trim().toLowerCase(),
    role: 'pimpinan',
    dutyType: 0,
    currentZoneId: ethers.ZeroHash,
    currentPostId: ethers.ZeroHash,
    dutyUpdatedAt: Number(raw.createdAt || 0),
    lastVerifiedTapTime: 0,
    isActive: Boolean(raw.isActive)
  };
}

async function fetchGuardRecordCompat(runner, adminAddr, userHash) {
  if (!runner || !adminAddr || !userHash) return null;
  try {
    const gV5 = await withTimeout(getContract(runner).companyGuards(adminAddr, userHash), 10000);
    const normG = normalizeOnChainGuardRecord(gV5);
    if (normG?.isActive) return normG;
    const ver = await detectContractVersion(runner);
    if (ver >= 6) {
      const lV6 = await withTimeout(getContract(runner).companyLeaders(adminAddr, userHash), 10000).catch(() => null);
      const normL = normalizeOnChainLeaderRecord(lV6);
      if (normL?.isActive) return normL;
    }
    return normG;
  } catch (_) {
    return null;
  }
}

const ERROR_MESSAGES_ID = {
  ReentrantCall: "Akses ganda (reentrancy) diblokir demi keamanan.",
  OnlyPlatformOwner: "Aksi ini hanya untuk Owner Platform.",
  OnlyCompanyAdmin: "Wallet Anda bukan Admin Perusahaan terdaftar.",
  CompanyNotRegistered: "Perusahaan tidak terdaftar di kontrak.",
  CompanyAlreadyRegistered: "Wallet ini sudah terikat dengan perusahaan lain.",
  GuardUnauthorized: "Akun sekuriti nonaktif atau belum terdaftar.",
  GuardWalletConflict: "Wallet sekuriti bentrok atau sudah dipakai akun lain.",
  GuardWalletMustBeEOA: "Wallet sekuriti harus berupa alamat EOA standar (bukan smart contract).",
  DirectTransferNotAllowed: "Transfer langsung ditolak. Gunakan menu Top-Up Tangki Gas.",
  UnknownFunction: "Fungsi kontrak tidak dikenali.",
  InvalidAddress: "Alamat wallet tujuan tidak valid.",
  InvalidFeeBps: "Komisi platform harus antara 0% hingga 10%.",
  InvalidShiftRule: "Pengaturan jam shift atau zona waktu tidak valid.",
  InvalidGasConfig: "Konfigurasi gas tidak valid (Float maks 5000 SHIDO).",
  InvalidSecurityConfig: "Konfigurasi keamanan tidak valid (Cooldown 0-24 jam, Offline 1-168 jam).",
  InvalidId: "ID tidak boleh kosong.",
  InvalidTextLength: "Panjang teks melebihi batas keamanan kontrak.",
  InsufficientBalance: "Saldo tidak mencukupi.",
  TransferFailed: "Transfer dana gagal, periksa alamat penerima.",
  NoPendingOwnership: "Tidak ada pengajuan transfer ownership yang tertunda.",
  NotPendingOwner: "Wallet Anda bukan calon Owner yang ditetapkan.",
  NoExcessFunds: "Tidak ada kelebihan saldo kontrak untuk ditarik.",
  ZoneInactive: "Wilayah induk tidak aktif atau sudah dihapus.",
  PostInactive: "Pos induk tidak aktif atau tidak cocok dengan wilayahnya.",
  NfcInactive: "Titik NFC tidak aktif atau sudah dihapus.",
  PhysicalTapForbidsReason: "Tap fisik NFC tidak menerima input alasan manual.",
  OfflineTimestampExpired: "Waktu tap offline melebihi batas usia maksimal perusahaan.",
  AntiBackdatingDetected: "Terdeteksi manipulasi mundur jam (Anti-Backdating).",
  CooldownActive: "Cooldown anti-double-tap on-chain masih aktif untuk titik NFC ini.",
  InvalidBatchSize: "Jumlah batch offline harus antara 1 hingga 50 item.",
  OutOfGuardScope: "Di luar Pos/Wilayah aktif Anda. Cukup tempelkan HP pada NFC Induk Pos atau NFC Posko/Patroli tujuan lalu konfirmasi perpindahan tugas.",
  InvalidDutyType: "Peran petugas tidak valid (0=Belum Mulai, 1=Statis, 2=Patroli).",
  InvalidTagType: "Jenis tag NFC tidak valid (0=Cabang, 1=Induk Pos, 2=Patroli / Posko).",
  InvalidTapIntent: "Mode tap tidak valid (0=Scan Biasa, 1=Ganti Tugas, 2=Berangkat Posko, 3=Pulang Posko).",
  PhysicalTapRequiredForRotation: "Pindah tugas wajib menggunakan tap fisik chip NFC Induk atau NFC Patroli.",
  MasterTagRequiredForCheckIn: "Wajib men-tap NFC Induk Pos atau NFC Posko/Patroli, bukan Titik Cabang.",
  PatrolMasterTagRequired: "Pencatatan Berangkat/Pulang hanya berlaku pada NFC Posko Utama Patroli.",
  PatrolMasterTagOnly: "Petugas Patroli hanya men-tap Titik Patroli Pos atau Posko Utama (bukan Titik Cabang Statis).",
  LeaderUnauthorized: "Akun Pimpinan nonaktif atau tidak diizinkan mengirim tap patroli on-chain.",
  LeaderWalletConflict: "Wallet tersebut sudah terdaftar pada akun User Pimpinan lain.",
  AccountRoleConflict: "Username sudah aktif dipakai oleh peran akun lain (Satpam vs Pimpinan)."
};

const abiInterface = new ethers.Interface(SHIDOGUARD_ABI);

function formatContractError(err) {
  const data = err?.data || err?.info?.error?.data || err?.error?.data;
  if (typeof data === 'string' && data.startsWith('0x') && data.length >= 10) {
    try {
      const parsed = abiInterface.parseError(data);
      if (parsed?.name) {
        const localized = typeof getContractErrorMessage === 'function' ? getContractErrorMessage(parsed.name) : null;
        if (localized || ERROR_MESSAGES_ID[parsed.name]) return localized || ERROR_MESSAGES_ID[parsed.name];
      }
    } catch (_) {}
  }
  if (err?.errorName) {
    const localized = typeof getContractErrorMessage === 'function' ? getContractErrorMessage(err.errorName) : null;
    if (localized || ERROR_MESSAGES_ID[err.errorName]) return localized || ERROR_MESSAGES_ID[err.errorName];
  }
  return err?.reason || err?.shortMessage || err?.message || t('common_tx_cancelled');
}

// =========================================================================
// 2. RUNTIME STATE & HELPER RINGKAS
// =========================================================================
const $ = id => document.getElementById(id);
const isViewVisible = id => Boolean($(id) && !$(id).classList.contains('hidden'));
let SHIDO_RPC_URL = SHIDO_RPC_URLS[0];
let activeRpcIndex = 0;
let lastRpcHealthyAt = 0;
let rpcReadProvider = null;
let rpcProbePromise = null;
let browserProvider = null;
let browserSigner = null;
let connectedMetaMaskAddress = null;
let activeEthereumProvider = null;
let activeWalletLabel = "Wallet";
let activeWalletType = "";
let boundProviderRef = null;
let boundAccountsHandler = null;
let boundChainHandler = null;
let boundDisconnectHandler = null;
let walletConnectProviderInstance = null;
let walletConnectModulePromise = null;
let qrCodeModulePromise = null;
let activeWalletConnectUri = "";
let walletConnectAttemptSeq = 0;
const discoveredEip6963Wallets = new Map();
let lockedTenant = null;
let editingZoneTargetId = null;
let editingPostTargetId = null;
let editingNfcTargetHash = null;
let activeGuardSession = null;
let activeGuardTapIntent = 0; // 0=NORMAL, 1=SWITCH_DUTY, 2=PATROL_DEPART, 3=PATROL_RETURN
let pendingSmartSwitch = null;
let activeNdefReader = null;
let activeNdefAbortCtrl = null;
let nfcAudioCtx = null;
let activeAdminTab = 'report';
let guardPatrolListFilter = 'UNCOVERED';
let guardSearchDebounceId = null;
let activeSyncPromise = null;
let activeSyncTargetId = null;
let cachedGasPrice = null;
let cachedGasPriceAt = 0;
let gasPricePromise = null;
let isProcessingQueue = false;
let clockTickerId = null;
let guardTxChain = Promise.resolve();
let appConfirmResolver = null;
let pendingStorageSaveTimer = null;
const MAX_TX_LOG_HISTORY = 200;
const TX_SEND_TIMEOUT_MS = 25000;
const TX_WAIT_TIMEOUT_MS = 45000;
const inFlightNfcSet = new Set();
const txLogHistory = [];
const _bytes32Cache = new Map();

function isNetworkErrorMessage(errMsg) {
  const m = String(errMsg || "").toLowerCase();
  return (
    m.includes("failed to fetch") ||
    m.includes("network") ||
    m.includes("timeout") ||
    m.includes("cors") ||
    m.includes("missing response") ||
    m.includes("econnrefused") ||
    m.includes("offline") ||
    m.includes("could not coalesce") ||
    m.includes("server error") ||
    m.includes("502") ||
    m.includes("503") ||
    m.includes("504")
  );
}

const BYTES32_HEX_RE = /^0x[0-9a-fA-F]{64}$/i;
const toBytes32 = t => {
  const s = String(t || "").trim();
  const cached = _bytes32Cache.get(s);
  if (cached !== undefined) return cached;
  const val = BYTES32_HEX_RE.test(s) ? s.toLowerCase() : ethers.id(s).toLowerCase();
  if (_bytes32Cache.size >= 4000) _bytes32Cache.clear();
  _bytes32Cache.set(s, val);
  return val;
};
const normalizeNfcUid = u => {
  const s = String(u || "").trim();
  if (BYTES32_HEX_RE.test(s)) return s.toLowerCase();
  return s.toUpperCase().replace(/:/g, "");
};
const formatNfcIdentifierLabel = hash => {
  const s = String(hash || "").trim();
  if (!s) return "Chip NFC";
  if (BYTES32_HEX_RE.test(s)) return "ID NFC Terenkripsi";
  return `UID: ${s}`;
};
const sameEntityId = (a, b) => {
  const sa = String(a ?? "").trim();
  const sb = String(b ?? "").trim();
  if (!sa || !sb) return false;
  if (sa === sb || sa.toLowerCase() === sb.toLowerCase()) return true;
  try { return toBytes32(sa) === toBytes32(sb); } catch (_) { return false; }
};
const sameNfcHash = (a, b) => {
  const na = normalizeNfcUid(a);
  const nb = normalizeNfcUid(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  try {
    const ha = toBytes32(a);
    const hb = toBytes32(b);
    if (ha === hb) return true;
    const hna = toBytes32(na);
    const hnb = toBytes32(nb);
    return hna === hb || ha === hnb || hna === hnb;
  } catch (_) { return false; }
};
const escapeHtml = s => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
const escapeAttr = s => String(s ?? "").replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/"/g, "&quot;");
const escapeCsvCell = v => {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
};
const getLocalTzOffsetInt8 = () => Math.max(-12, Math.min(14, Math.round(-(new Date().getTimezoneOffset() / 60))));
const minutesToTimeStr = m => {
  const n = Math.max(0, Math.min(1439, Number(m) || 0));
  return `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
};
const timeStrToMinutes = s => {
  const [h, m] = (s || "00:00").split(":").map(Number);
  return Math.max(0, Math.min(1439, ((h || 0) * 60) + (m || 0)));
};
const getCompCooldownMs = comp => Math.max(0, Number(comp?.nfcTapCooldownSec ?? 600)) * 1000;
const formatDurationLabel = sec => {
  const m = Math.round(sec / 60);
  if (m <= 0) return t('dur_disabled');
  return (m >= 60 && m % 60 === 0) ? t('dur_hours', { n: m / 60 }) : t('dur_minutes', { n: m });
};

function debouncedRefreshGuardView() {
  if (guardSearchDebounceId) clearTimeout(guardSearchDebounceId);
  guardSearchDebounceId = setTimeout(() => {
    guardSearchDebounceId = null;
    if (typeof refreshGuardView === 'function') refreshGuardView();
  }, 120);
}

function openAppConfirm(title, message, okLabel = "") {
  return new Promise(resolve => {
    if (appConfirmResolver) appConfirmResolver(false);
    appConfirmResolver = resolve;
    if ($('lblAppConfirmTitle')) $('lblAppConfirmTitle').innerText = title || t('confirm_default_title');
    if ($('lblAppConfirmMessage')) $('lblAppConfirmMessage').innerText = message || "";
    if ($('btnAppConfirmOk')) $('btnAppConfirmOk').innerText = okLabel || t('btn_confirm_continue');
    $('modalAppConfirm')?.classList.remove('hidden');
  });
}

function resolveAppConfirm(accepted) {
  $('modalAppConfirm')?.classList.add('hidden');
  const fn = appConfirmResolver;
  appConfirmResolver = null;
  if (typeof fn === 'function') fn(Boolean(accepted));
}

function closeImportSyncModal() {
  $('modalImportSyncCode')?.classList.add('hidden');
  if ($('inputImportSyncCode')) $('inputImportSyncCode').value = '';
}

async function pasteSyncCodeFromClipboard() {
  try {
    if (!navigator.clipboard?.readText) return showToast(t('common_info'), t('toast_paste_manual'), "info");
    const txt = await navigator.clipboard.readText();
    if (txt && $('inputImportSyncCode')) $('inputImportSyncCode').value = txt.trim();
  } catch (_) {
    showToast(t('common_info'), t('toast_clipboard_denied'), "info");
  }
}

async function runBatched(items, batchSize, fn) {
  const results = [];
  for (let i = 0; i < items.length; i += batchSize) {
    results.push(...await Promise.all(items.slice(i, i + batchSize).map(fn)));
  }
  return results;
}

function deriveStealthWallet(companyId, username, password) {
  const seed = `SHIDOGUARD_STEALTH_V1:${String(companyId).trim().toUpperCase()}:${String(username).trim().toLowerCase()}:${String(password).trim()}`;
  return new ethers.Wallet(ethers.keccak256(ethers.toUtf8Bytes(seed)));
}

function utf8ToBase64(str) {
  const bytes = _utf8Encoder.encode(str);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}
function base64ToUtf8(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return _utf8Decoder.decode(bytes);
}

function copyToClipboard(text) {
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
  else fallbackCopy(text);
}
function fallbackCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); } catch (_) {}
  document.body.removeChild(ta);
}
function copyStealthAddr(addr) {
  if (!addr || !addr.startsWith("0x")) return;
  copyToClipboard(addr);
  showToast(t('toast_wallet_copied'), addr, "success");
}

function showToast(title, message, type = "success", txHash = null) {
  const box = $('toastBoxContainer');
  if (!box) return;
  while (box.children.length >= 4) box.firstElementChild?.remove();
  const styles = {
    success: "border-emerald-500 bg-slate-900/95 text-emerald-300",
    warning: "border-amber-500 bg-slate-900/95 text-amber-300",
    error: "border-rose-500 bg-slate-900/95 text-rose-300",
    info: "border-sky-500 bg-slate-900/95 text-sky-300"
  };
  const el = document.createElement('div');
  el.className = `pointer-events-auto border-l-4 ${styles[type] || styles.info} p-3.5 rounded-2xl shadow-2xl border border-slate-800 text-xs space-y-1 transition-all`;
  const safeTx = txHash && /^0x[0-9a-fA-F]{64}$/.test(txHash) ? txHash : null;
  const txLink = safeTx
    ? `<div class="pt-1 mt-1 border-t border-slate-800 flex justify-between items-center text-[10px] font-mono"><span class="text-slate-400">ShidoScan:</span><a href="${SHIDO_EXPLORER_URL}/tx/${safeTx}" target="_blank" rel="noopener noreferrer" class="text-emerald-400 underline font-bold">${safeTx.slice(0, 12)}... ↗</a></div>`
    : '';
  el.innerHTML = `<div class="flex justify-between items-start gap-2"><strong class="text-white font-bold">${escapeHtml(title)}</strong><button type="button" onclick="this.parentElement.parentElement.remove()" aria-label="${escapeAttr(t('close_notif_aria'))}" class="text-slate-400 hover:text-white"><i class="fa-solid fa-xmark"></i></button></div><p class="text-slate-300 leading-relaxed whitespace-pre-line">${escapeHtml(message)}</p>${txLink}`;
  box.appendChild(el);
  setTimeout(() => el?.remove(), 6500);
}

function recordTxHistory(method, detail, txHash, modeLabel) {
  txLogHistory.unshift({
    time: getTrueActualDate().toLocaleTimeString(typeof getAppLocale === 'function' ? getAppLocale() : 'id-ID'),
    method, detail,
    txHash: txHash || `0xlocal_${Date.now().toString(16)}`,
    mode: modeLabel
  });
  if (txLogHistory.length > MAX_TX_LOG_HISTORY) txLogHistory.length = MAX_TX_LOG_HISTORY;
  if ($('lblTxCount')) $('lblTxCount').innerText = txLogHistory.length;
}

// =========================================================================
// 3. MULTI-RPC PROVIDER & PARALLEL FAILOVER
// =========================================================================
const SHIDO_NETWORK = new ethers.Network("shido", 9008);
function createStaticRpcProvider(url) {
  return new ethers.JsonRpcProvider(url, SHIDO_NETWORK, { staticNetwork: SHIDO_NETWORK, batchMaxCount: 1 });
}
function withTimeout(promise, timeoutMs, label = "RPC Timeout") {
  let timerId = null;
  return Promise.race([
    promise,
    new Promise((_, rej) => { timerId = setTimeout(() => rej(new Error(label)), timeoutMs); })
  ]).finally(() => { if (timerId) clearTimeout(timerId); });
}
async function probeRpcUrl(url, timeoutMs = 4000) {
  const prov = createStaticRpcProvider(url);
  const blockNumber = await withTimeout(prov.getBlockNumber(), timeoutMs);
  return { prov, blockNumber };
}
async function ensureWorkingRpcProvider(forceNext = false) {
  if (!forceNext && rpcReadProvider && (Date.now() - lastRpcHealthyAt) < RPC_HEALTH_TTL_MS) return rpcReadProvider;
  if (rpcProbePromise && !forceNext) return rpcProbePromise;
  const job = (async () => {
    if (!forceNext && rpcReadProvider) {
      try {
        await withTimeout(rpcReadProvider.getBlockNumber(), 3000);
        lastRpcHealthyAt = Date.now();
        return rpcReadProvider;
      } catch (_) {}
    }
    const total = SHIDO_RPC_URLS.length;
    const startIdx = forceNext ? (activeRpcIndex + 1) % total : activeRpcIndex;
    const candidates = [];
    for (let i = 0; i < total; i++) {
      const idx = (startIdx + i) % total;
      candidates.push({ idx, url: SHIDO_RPC_URLS[idx] });
    }
    // Fast-path: coba node utama dulu (2.5s), jika lambat/gagal langsung race semua node sisa secara paralel
    const primary = candidates[0];
    try {
      const { prov } = await probeRpcUrl(primary.url, 2500);
      activeRpcIndex = primary.idx; SHIDO_RPC_URL = primary.url; rpcReadProvider = prov; lastRpcHealthyAt = Date.now();
      if (connectedMetaMaskAddress) refreshConnectedWalletNetworkStatus();
      return prov;
    } catch (_) {}
    const rest = candidates.slice(1);
    if (rest.length > 0) {
      try {
        const winner = await Promise.any(rest.map(async c => {
          const { prov } = await probeRpcUrl(c.url, 4000);
          return { ...c, prov };
        }));
        activeRpcIndex = winner.idx; SHIDO_RPC_URL = winner.url; rpcReadProvider = winner.prov; lastRpcHealthyAt = Date.now();
        if (connectedMetaMaskAddress) refreshConnectedWalletNetworkStatus();
        return winner.prov;
      } catch (_) {}
    }
    return rpcReadProvider || (rpcReadProvider = createStaticRpcProvider(SHIDO_RPC_URL));
  })();
  if (!forceNext) rpcProbePromise = job;
  try { return await job; } finally { if (rpcProbePromise === job) rpcProbePromise = null; }
}

function initContractBannerUI() {
  if ($('lblModalContractAddr')) $('lblModalContractAddr').innerText = SHIDOGUARD_CONTRACT_ADDRESS;
}

// =========================================================================
// 4. JAM MONOTONIC & DETEKSI SHIFT
// =========================================================================
const timeEngine = { serverAnchorMs: Date.now(), perfAnchorMs: performance.now(), isChainAnchored: false, lastBlockNumber: null, anchoredAt: 0 };

async function syncChainTimeAnchor(prov, force = false) {
  if (!force && timeEngine.isChainAnchored && (Date.now() - timeEngine.anchoredAt) < CHAIN_TIME_CACHE_TTL_MS) return;
  try {
    const block = await prov?.getBlock('latest');
    if (block?.timestamp) {
      timeEngine.serverAnchorMs = Number(block.timestamp) * 1000;
      timeEngine.perfAnchorMs = performance.now();
      timeEngine.isChainAnchored = true;
      timeEngine.anchoredAt = Date.now();
      if (typeof block.number === 'number') timeEngine.lastBlockNumber = block.number;
    }
  } catch (_) {}
}

const getTrueActualDate = () => new Date(timeEngine.serverAnchorMs + (performance.now() - timeEngine.perfAnchorMs));

function getCompanyLocalParts(comp, dateObj = getTrueActualDate()) {
  const tz = Number.isFinite(Number(comp?.shiftRule?.timezoneOffset)) ? Number(comp.shiftRule.timezoneOffset) : getLocalTzOffsetInt8();
  const shifted = new Date(dateObj.getTime() + tz * 3600000);
  return {
    dateKey: `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, '0')}-${String(shifted.getUTCDate()).padStart(2, '0')}`,
    timeStr: `${String(shifted.getUTCHours()).padStart(2, '0')}.${String(shifted.getUTCMinutes()).padStart(2, '0')}.${String(shifted.getUTCSeconds()).padStart(2, '0')}`,
    minOfDay: shifted.getUTCHours() * 60 + shifted.getUTCMinutes()
  };
}

const SHORT_MONTHS_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
let guardClockDetailManualOpen = false;

function formatCompactDateTimeFromParts(parts) {
  const months = typeof getShortMonths === 'function' ? getShortMonths() : SHORT_MONTHS_ID;
  const m = String(parts?.dateKey || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const dayLabel = m ? `${m[3]} ${months[Math.max(0, Math.min(11, Number(m[2]) - 1))]}` : (parts?.dateKey || '-- ---');
  return `${dayLabel} · ${parts?.timeStr || '--.--.--'}`;
}

function formatDeviceCompactDateTime(dateObj) {
  const months = typeof getShortMonths === 'function' ? getShortMonths() : SHORT_MONTHS_ID;
  const d = String(dateObj.getDate()).padStart(2, '0');
  const mon = months[dateObj.getMonth()] || '';
  const hh = String(dateObj.getHours()).padStart(2, '0');
  const mm = String(dateObj.getMinutes()).padStart(2, '0');
  const ss = String(dateObj.getSeconds()).padStart(2, '0');
  return `${d} ${mon} · ${hh}.${mm}.${ss}`;
}

function formatClockDriftDuration(diffSec) {
  const s = Math.max(0, Math.round(Number(diffSec) || 0));
  if (s < 60) return t('unit_sec', { n: s });
  const totalMin = Math.floor(s / 60);
  if (totalMin < 60) return t('unit_min', { n: totalMin });
  const totalHr = Math.floor(totalMin / 60);
  const remMin = totalMin % 60;
  if (totalHr < 24) return remMin ? t('unit_hr_min', { h: totalHr, m: remMin }) : t('unit_hr_exact', { h: totalHr });
  const days = Math.floor(totalHr / 24);
  const remHr = totalHr % 24;
  return remHr ? t('unit_day_hr', { d: days, h: remHr }) : t('unit_day_exact', { d: days });
}

function formatTimezoneShortLabel(offsetHours) {
  const tz = Math.round(Number(offsetHours) || 0);
  if (tz === 7) return 'WIB';
  if (tz === 8) return 'WITA';
  if (tz === 9) return 'WIT';
  return tz === 0 ? 'UTC' : `UTC${tz > 0 ? '+' : ''}${tz}`;
}

function toggleGuardClockDetail() {
  guardClockDetailManualOpen = !guardClockDetailManualOpen;
  updateClockUI();
}

function updateClockUI() {
  const trueDate = getTrueActualDate();
  const phoneDate = new Date();
  const comp = activeGuardSession ? db.companies[activeGuardSession.compId] : null;
  const compTz = Number.isFinite(Number(comp?.shiftRule?.timezoneOffset)) ? Number(comp.shiftRule.timezoneOffset) : getLocalTzOffsetInt8();
  const deviceTz = Math.round(-phoneDate.getTimezoneOffset() / 60);
  const tzDiffers = deviceTz !== compTz;

  const parts = getCompanyLocalParts(comp, trueDate);
  const officialCompact = formatCompactDateTimeFromParts(parts);
  const deviceCompact = formatDeviceCompactDateTime(phoneDate);
  const officialDetail = tzDiffers ? `${officialCompact} ${formatTimezoneShortLabel(compTz)}` : officialCompact;
  const deviceDetail = tzDiffers ? `${deviceCompact} ${formatTimezoneShortLabel(deviceTz)}` : deviceCompact;

  const diffSec = Math.abs(Math.round((phoneDate - trueDate) / 1000));
  const hasDrift = diffSec > 90;
  const showDetail = hasDrift || guardClockDetailManualOpen;

  if ($('lblTrueActualClock')) {
    $('lblTrueActualClock').innerText = officialCompact;
    $('lblTrueActualClock').title = t('clock_server_label', { date: parts.dateKey, time: parts.timeStr, tz: formatTimezoneShortLabel(compTz) });
  }
  if ($('lblOfficialClockDetail')) $('lblOfficialClockDetail').innerText = officialDetail;
  if ($('lblPhoneSystemClock')) {
    $('lblPhoneSystemClock').innerText = deviceDetail;
    $('lblPhoneSystemClock').className = hasDrift
      ? "font-mono text-amber-300/90 line-through tabular-nums tracking-tight whitespace-nowrap"
      : "font-mono text-slate-300 tabular-nums tracking-tight whitespace-nowrap";
  }
  if ($('lblPhoneClockLabel')) {
    $('lblPhoneClockLabel').innerText = hasDrift
      ? t('clock_phone_drift', { dur: formatClockDriftDuration(diffSec) })
      : (tzDiffers ? t('clock_phone_tz_diff') : t('clock_phone_match'));
    $('lblPhoneClockLabel').className = hasDrift ? "text-amber-300 font-semibold" : "text-slate-400";
  }
  if ($('boxGuardTimeStatus')) {
    $('boxGuardTimeStatus').className = hasDrift
      ? "bg-amber-500/10 px-4 py-3 rounded-2xl border border-amber-500/40 space-y-2.5 text-xs transition-colors"
      : "bg-slate-950/90 px-4 py-3 rounded-2xl border border-slate-800 space-y-2.5 text-xs transition-colors";
  }
  if ($('rowPhoneClockDrift')) $('rowPhoneClockDrift').classList.toggle('hidden', !showDetail);
  if ($('btnToggleClockDetail')) {
    $('btnToggleClockDetail').setAttribute('aria-expanded', showDetail ? 'true' : 'false');
    $('btnToggleClockDetail').disabled = hasDrift;
    $('btnToggleClockDetail').classList.toggle('cursor-default', hasDrift);
  }
  if ($('iconClockDetail')) {
    $('iconClockDetail').classList.toggle('hidden', hasDrift);
    $('iconClockDetail').style.transform = showDetail ? 'rotate(180deg)' : 'rotate(0deg)';
  }
  const elTamper = $('lblClockTamperStatus');
  if (elTamper) {
    elTamper.className = hasDrift ? "text-[11px] text-amber-300 font-semibold mt-0.5 whitespace-nowrap" : "text-[11px] text-slate-400 mt-0.5 whitespace-nowrap";
    elTamper.innerText = hasDrift
      ? t('clock_mismatch')
      : (timeEngine.isChainAnchored ? t('clock_verified') : t('clock_syncing'));
  }
}

function startClockTicker() { updateClockUI(); if (!clockTickerId) clockTickerId = setInterval(updateClockUI, 1000); }
function stopClockTicker() { if (clockTickerId) { clearInterval(clockTickerId); clockTickerId = null; } }

const DEFAULT_SHIFT_RULE = { mode: 3, shift1Start: "07:00", shift2Start: "15:00", shift3Start: "23:00" };
function normalizeShiftRule(raw) {
  const r = (raw && typeof raw === 'object') ? raw : {};
  const tzNum = Number(r.timezoneOffset);
  return {
    mode: Number(r.mode) === 2 ? 2 : 3,
    shift1Start: typeof r.shift1Start === 'string' && r.shift1Start.includes(':') ? r.shift1Start : DEFAULT_SHIFT_RULE.shift1Start,
    shift2Start: typeof r.shift2Start === 'string' && r.shift2Start.includes(':') ? r.shift2Start : DEFAULT_SHIFT_RULE.shift2Start,
    shift3Start: typeof r.shift3Start === 'string' && r.shift3Start.includes(':') ? r.shift3Start : DEFAULT_SHIFT_RULE.shift3Start,
    timezoneOffset: Number.isFinite(tzNum) ? Math.max(-12, Math.min(14, Math.round(tzNum))) : getLocalTzOffsetInt8()
  };
}
const isInMinuteRange = (m, s, e) => (s < e) ? (m >= s && m < e) : (m >= s || m < e);
function formatShiftLabel(comp, shiftIndex) {
  const sr = normalizeShiftRule(comp?.shiftRule);
  const idx = Number(shiftIndex);
  if (Number(sr.mode) === 2) {
    return idx === 1
      ? t('shift_label_2_day', { s1: sr.shift1Start, s2: sr.shift2Start })
      : t('shift_label_2_night', { s1: sr.shift1Start, s2: sr.shift2Start });
  }
  if (idx === 1) return t('shift_label_3_1', { s1: sr.shift1Start, s2: sr.shift2Start });
  if (idx === 2) return t('shift_label_3_2', { s2: sr.shift2Start, s3: sr.shift3Start });
  return t('shift_label_3_3', { s3: sr.shift3Start, s1: sr.shift1Start });
}
function detectCompanyShiftIndex(comp, dateObj = getTrueActualDate()) {
  const sr = normalizeShiftRule(comp?.shiftRule);
  const { minOfDay } = getCompanyLocalParts(comp, dateObj);
  const [s1, s2, s3] = [sr.shift1Start, sr.shift2Start, sr.shift3Start].map(timeStrToMinutes);
  if (Number(sr.mode) === 2) return isInMinuteRange(minOfDay, s1, s2) ? 1 : 2;
  if (isInMinuteRange(minOfDay, s1, s2)) return 1;
  if (isInMinuteRange(minOfDay, s2, s3)) return 2;
  return 3;
}
function detectCompanyShift(comp, dateObj = getTrueActualDate()) {
  return formatShiftLabel(comp, detectCompanyShiftIndex(comp, dateObj));
}
const DEFAULT_TAP_TARGETS = { patrolDailyTarget: 50 };
function normalizeTapTargets(raw) {
  const n = Math.round(Number(raw?.patrolDailyTarget));
  return {
    patrolDailyTarget: Number.isFinite(n) && n >= 1 && n <= 5000 ? n : DEFAULT_TAP_TARGETS.patrolDailyTarget
  };
}
function formatShortTime(timeStr) {
  const raw = String(timeStr || "").trim().replace(/\./g, ":");
  const m = raw.match(/(\d{1,2}):(\d{2})/);
  return m ? `${m[1].padStart(2, '0')}:${m[2]}` : (raw || "-");
}
function normalizeLogoUrl(url) {
  if (typeof url !== 'string') return "";
  let trimmed = url.trim();
  if (!trimmed || trimmed.length > 2048 || /\s/.test(trimmed)) return "";
  const gdriveFile = trimmed.match(/^https?:\/\/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
  if (gdriveFile) trimmed = `https://lh3.googleusercontent.com/d/${gdriveFile[1]}`;
  const gdriveOpen = trimmed.match(/^https?:\/\/drive\.google\.com\/(?:open|uc)\?[^#]*[?&]?id=([a-zA-Z0-9_-]+)/i);
  if (gdriveOpen) trimmed = `https://lh3.googleusercontent.com/d/${gdriveOpen[1]}`;
  return isSafeLogoUrl(trimmed) ? trimmed : "";
}
function isSafeLogoUrl(url) {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 2048 || /\s/.test(trimmed)) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch (_) {
    return false;
  }
}
function setLogoImgWithFallback(imgEl, fallbackEl, rawUrl, statusEl = null) {
  if (!imgEl) return;
  const safe = normalizeLogoUrl(rawUrl);
  if (!safe) {
    imgEl.onload = null;
    imgEl.onerror = null;
    imgEl.removeAttribute('src');
    imgEl.classList.add('hidden');
    if (fallbackEl) fallbackEl.classList.remove('hidden');
    if (statusEl) {
      statusEl.className = 'text-[10px] text-slate-400';
      statusEl.innerText = t('logo_url_hint_default');
    }
    return;
  }
  imgEl.onload = () => {
    imgEl.classList.remove('hidden');
    if (fallbackEl) fallbackEl.classList.add('hidden');
    if (statusEl) {
      statusEl.className = 'text-[10px] text-emerald-400';
      statusEl.innerText = t('logo_url_loaded');
    }
  };
  imgEl.onerror = () => {
    imgEl.classList.add('hidden');
    if (fallbackEl) fallbackEl.classList.remove('hidden');
    if (statusEl) {
      statusEl.className = 'text-[10px] text-amber-400';
      statusEl.innerText = t('logo_url_error');
    }
  };
  imgEl.src = safe;
  if (imgEl.complete && imgEl.naturalWidth > 0) {
    imgEl.classList.remove('hidden');
    if (fallbackEl) fallbackEl.classList.add('hidden');
    if (statusEl) {
      statusEl.className = 'text-[10px] text-emerald-400';
      statusEl.innerText = t('logo_url_loaded');
    }
  }
}
const EVM_ADDR_RE = /^0x[0-9a-fA-F]{40}$/;
function normalizeEvmAddress(addr) {
  const s = String(addr || '').trim();
  if (!EVM_ADDR_RE.test(s)) return '';
  try {
    return typeof ethers !== 'undefined' && ethers.getAddress ? ethers.getAddress(s.toLowerCase()) : s.toLowerCase();
  } catch (_) {
    return s.toLowerCase();
  }
}
function encodeUtf8Base64Url(str) {
  return utf8ToBase64(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}
function decodeUtf8Base64Url(b64u) {
  const padded = String(b64u || '').replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (String(b64u || '').length % 4)) % 4);
  return base64ToUtf8(padded);
}
function buildPrivatePortalUrl(baseUrl, comp) {
  const id = String(comp?.id || '').trim().toUpperCase();
  const w = normalizeEvmAddress(comp?.adminWallet);
  if (!id || !w) return '';
  try {
    const url = new URL(baseUrl);
    url.search = '';
    url.hash = '';
    url.searchParams.set('pt', id);
    url.searchParams.set('w', w);
    const branding = {};
    if (String(comp.name || '').trim()) branding.n = String(comp.name).trim().slice(0, 100);
    if (String(comp.headerBujpName || comp.bujpName || '').trim()) branding.hn = String(comp.headerBujpName || comp.bujpName).trim().slice(0, 100);
    const hl = normalizeLogoUrl(comp.headerBujpLogoUrl || comp.bujpLogoUrl);
    if (hl) branding.hl = hl;
    if (String(comp.heroCompanyName || '').trim()) branding.rn = String(comp.heroCompanyName).trim().slice(0, 100);
    const rl = normalizeLogoUrl(comp.heroCompanyLogoUrl);
    if (rl) branding.rl = rl;
    if (Object.keys(branding).length > 0) {
      url.searchParams.set('b', encodeUtf8Base64Url(JSON.stringify(branding)));
    }
    return url.toString();
  } catch (_) {
    return '';
  }
}
function parsePrivatePortalParams(searchStr) {
  try {
    const params = new URLSearchParams(searchStr || '');
    const id = String(params.get('pt') || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    const w = normalizeEvmAddress(params.get('w'));
    if (!id || !w) return null;
    const out = { id, adminWallet: w };
    const bRaw = params.get('b');
    if (bRaw) {
      try {
        const parsed = JSON.parse(decodeUtf8Base64Url(bRaw));
        if (parsed && typeof parsed === 'object') {
          if (typeof parsed.n === 'string' && parsed.n.trim()) out.name = parsed.n.trim().slice(0, 100);
          if (typeof parsed.hn === 'string' && parsed.hn.trim()) out.headerBujpName = parsed.hn.trim().slice(0, 100);
          const hl = normalizeLogoUrl(parsed.hl);
          if (hl) out.headerBujpLogoUrl = hl;
          if (typeof parsed.rn === 'string' && parsed.rn.trim()) out.heroCompanyName = parsed.rn.trim().slice(0, 100);
          const rl = normalizeLogoUrl(parsed.rl);
          if (rl) out.heroCompanyLogoUrl = rl;
        }
      } catch (_) {}
    }
    return out;
  } catch (_) {
    return null;
  }
}
function isConnectedPlatformOwner() {
  return Boolean(
    connectedMetaMaskAddress &&
    db?.ownerWallet &&
    EVM_ADDR_RE.test(db.ownerWallet) &&
    connectedMetaMaskAddress.toLowerCase() === db.ownerWallet.toLowerCase()
  );
}
function canAccessCompanyPanel(targetAdminWallet, connectedWallet = connectedMetaMaskAddress, platformOwnerWallet = db?.ownerWallet) {
  const conn = String(connectedWallet || '').trim().toLowerCase();
  const target = String(targetAdminWallet || '').trim().toLowerCase();
  const owner = String(platformOwnerWallet || '').trim().toLowerCase();
  if (!conn || !EVM_ADDR_RE.test(conn)) return false;
  if (owner && EVM_ADDR_RE.test(owner) && conn === owner) return true;
  return Boolean(target && EVM_ADDR_RE.test(target) && conn === target);
}
function pruneForeignCompanies(companies, allowedIds) {
  const allow = new Set((allowedIds || []).map(x => String(x || '').trim()).filter(Boolean));
  const next = {};
  for (const [k, v] of Object.entries(companies || {})) {
    if (allow.has(k) || (v?.id && allow.has(v.id))) next[k] = v;
  }
  return next;
}
function saveLockedTenant(tenant) {
  const normW = normalizeEvmAddress(tenant?.adminWallet);
  lockedTenant = tenant && tenant.id && normW ? {
    id: String(tenant.id).trim().toUpperCase(),
    adminWallet: normW,
    name: String(tenant.name || '').trim(),
    headerBujpName: String(tenant.headerBujpName || '').trim(),
    headerBujpLogoUrl: normalizeLogoUrl(tenant.headerBujpLogoUrl),
    heroCompanyName: String(tenant.heroCompanyName || '').trim(),
    heroCompanyLogoUrl: normalizeLogoUrl(tenant.heroCompanyLogoUrl)
  } : null;
  try {
    lockedTenant ? localStorage.setItem(TENANT_LOCK_KEY, JSON.stringify(lockedTenant)) : localStorage.removeItem(TENANT_LOCK_KEY);
  } catch (_) {}
}
function loadLockedTenant() {
  try {
    const raw = JSON.parse(localStorage.getItem(TENANT_LOCK_KEY) || "null");
    const normW = normalizeEvmAddress(raw?.adminWallet);
    if (raw?.id && normW) return { ...raw, adminWallet: normW };
  } catch (_) {}
  return null;
}
function ensureLockedTenantCompanyInDb(tenant) {
  const normW = normalizeEvmAddress(tenant?.adminWallet);
  if (!tenant?.id || !normW) return null;
  let comp = db.companies[tenant.id] || Object.values(db.companies).find(c => c.adminWallet?.toLowerCase() === normW.toLowerCase());
  if (!comp) {
    comp = createEmptyCompany(tenant.id, tenant.name || tenant.id, normW);
    db.companies[tenant.id] = comp;
  } else if (comp.id !== tenant.id) {
    const oldId = comp.id;
    delete db.companies[oldId];
    comp.id = tenant.id;
    db.companies[tenant.id] = comp;
    if (db.activeAdminCompanyId === oldId) db.activeAdminCompanyId = tenant.id;
    if (activeGuardSession?.compId === oldId) saveGuardSession({ ...activeGuardSession, compId: tenant.id });
    if (Array.isArray(db.offlineQueue)) {
      for (const q of db.offlineQueue) {
        if (q.compId === oldId) q.compId = tenant.id;
      }
    }
  }
  comp.adminWallet = normW;
  if (tenant.name && (!comp.name || comp.name === comp.id || comp.name.startsWith('Perusahaan '))) comp.name = tenant.name;
  if (tenant.headerBujpName && !comp.headerBujpName) { comp.headerBujpName = tenant.headerBujpName; comp.bujpName = tenant.headerBujpName; }
  if (tenant.headerBujpLogoUrl && !comp.headerBujpLogoUrl) { comp.headerBujpLogoUrl = tenant.headerBujpLogoUrl; comp.bujpLogoUrl = tenant.headerBujpLogoUrl; }
  if (tenant.heroCompanyName && !comp.heroCompanyName) comp.heroCompanyName = tenant.heroCompanyName;
  if (tenant.heroCompanyLogoUrl && !comp.heroCompanyLogoUrl) comp.heroCompanyLogoUrl = tenant.heroCompanyLogoUrl;
  return comp;
}
function enforcePrivateDeviceIsolation() {
  if (isConnectedPlatformOwner()) return;
  const keepIds = [];
  if (activeGuardSession?.compId) keepIds.push(activeGuardSession.compId);
  if (lockedTenant?.id) keepIds.push(lockedTenant.id);
  if (connectedMetaMaskAddress && db.activeAdminCompanyId && db.companies[db.activeAdminCompanyId]) {
    const admComp = db.companies[db.activeAdminCompanyId];
    if (canAccessCompanyPanel(admComp.adminWallet, connectedMetaMaskAddress, db.ownerWallet)) {
      keepIds.push(admComp.id);
    }
  }
  db.companies = pruneForeignCompanies(db.companies, keepIds);
  if (db.activeAdminCompanyId && !db.companies[db.activeAdminCompanyId]) db.activeAdminCompanyId = null;
}
async function resetPrivatePortalLock() {
  const ok = await openAppConfirm(
    t('reset_lock_title'),
    t('reset_lock_msg'),
    t('reset_lock_ok')
  );
  if (!ok) return;
  saveLockedTenant(null);
  saveGuardSession(null);
  if (!isConnectedPlatformOwner()) {
    db.companies = {};
    db.activeAdminCompanyId = null;
  }
  saveStateToStorage();
  try {
    const cleanUrl = `${window.location.origin}${window.location.pathname}`;
    window.history.replaceState({}, document.title, cleanUrl);
  } catch (_) {}
  if ($('guardLoginCompInput')) $('guardLoginCompInput').value = '';
  headerBrandingUnlocked = false;
  syncHeaderBrandingLockUI();
  if (typeof renderGuardLoginTenantUI === 'function') renderGuardLoginTenantUI();
  applyBujpBrandingUI(null);
  showToast(t('toast_portal_reset'), t('toast_portal_reset_msg'), "info");
}
function getGuardPortalBaseUrl() {
  const dirPath = window.location.pathname.replace(/[^/]*$/, '');
  return `${window.location.origin}${dirPath}login.html`;
}
function copyCompanyPrivatePortalLink() {
  const comp = db.companies[db.activeAdminCompanyId];
  if (!comp?.adminWallet) return showToast(t('common_failed'), t('toast_no_admin_wallet'), "error");
  const baseUrl = getGuardPortalBaseUrl();
  const link = buildPrivatePortalUrl(baseUrl, comp);
  if (!link) return showToast(t('common_failed'), t('toast_bad_admin_wallet'), "error");
  copyToClipboard(link);
  showToast(t('toast_portal_link_copied'), t('toast_portal_link_copied_msg', { name: getCompanyDisplayName(comp) }), "success");
}
function getHeaderDisplayName(comp) {
  if (!comp) return "IvanGuard Enterprise";
  if (comp.headerCustomized) return String(comp.headerBujpName || "").trim() || "IvanGuard Enterprise";
  return String(comp.headerBujpName || comp.bujpName || comp.name || comp.id || "IvanGuard Enterprise").trim();
}
function getHeaderLogoUrl(comp) {
  if (!comp) return "";
  return normalizeLogoUrl(comp?.headerBujpLogoUrl) || normalizeLogoUrl(comp?.bujpLogoUrl) || normalizeLogoUrl(DEFAULT_BUJP_LOGO_URL);
}
function getHeroDisplayName(comp) {
  if (!comp) return t('common_company');
  if (comp.heroCustomized) return String(comp.heroCompanyName || "").trim() || comp.id || t('common_company');
  return String(comp.heroCompanyName || comp.name || comp.id || t('common_company')).trim();
}
function getHeroLogoUrl(comp) {
  if (!comp) return "";
  return normalizeLogoUrl(comp?.heroCompanyLogoUrl);
}
function applyCompanyBrandingFromChain(comp, bData) {
  if (!comp || !bData) return;
  if (bData.headerCustomized) {
    comp.headerCustomized = true;
    comp.headerBujpName = String(bData.headerName || "").trim();
    comp.headerBujpLogoUrl = normalizeLogoUrl(bData.headerLogoUrl || "");
    comp.bujpName = comp.headerBujpName;
    comp.bujpLogoUrl = comp.headerBujpLogoUrl;
  }
  if (bData.heroCustomized) {
    comp.heroCustomized = true;
    comp.heroCompanyName = String(bData.heroName || "").trim();
    comp.heroCompanyLogoUrl = normalizeLogoUrl(bData.heroLogoUrl || "");
    comp.name = comp.heroCompanyName;
  }
}
function validateOnChainBrandingPayload(rawName, rawLogoUrl) {
  const name = String(rawName || "").trim();
  const rawUrl = String(rawLogoUrl || "").trim();
  if (utf8ByteLength(name) > 128) return { ok: false, error: t('branding_err_name_len') };
  const logoUrl = rawUrl ? normalizeLogoUrl(rawUrl) : "";
  if (rawUrl && !logoUrl) return { ok: false, error: t('branding_err_url_bad') };
  if (utf8ByteLength(logoUrl) > 512) return { ok: false, error: t('branding_err_url_len') };
  return { ok: true, name, logoUrl };
}
async function persistBrandingOnChain(comp, target, name, logoUrl, actionSummary) {
  const targetCode = target === 'header' ? 1 : 2;
  const txHash = await trySendOnChainTx("updateCompanyBranding", [targetCode, name, logoUrl], "0", actionSummary);
  if (!txHash) return { mode: 'cancelled', txHash: null };
  return { mode: 'onchain', txHash };
}
async function commitBrandingChange(comp, target, name, logoUrl, actionSummary, { toastTitle, onChainMsg } = {}) {
  const isHeader = target === 'header';
  const curName = isHeader ? String(comp.headerBujpName || "").trim() : String(comp.heroCompanyName || "").trim();
  const curLogo = isHeader ? String(comp.headerBujpLogoUrl || "").trim() : String(comp.heroCompanyLogoUrl || "").trim();
  const alreadyCustom = isHeader ? Boolean(comp.headerCustomized) : Boolean(comp.heroCustomized);
  if (alreadyCustom && curName === name && curLogo === logoUrl) {
    showToast(t('common_no_changes'), t('toast_no_changes_branding'), "info");
    return false;
  }
  const res = await persistBrandingOnChain(comp, target, name, logoUrl, actionSummary);
  if (res.mode === 'cancelled') return false;
  if (isHeader) {
    comp.headerCustomized = true;
    comp.headerBujpName = name;
    comp.headerBujpLogoUrl = logoUrl;
    comp.bujpName = name;
    comp.bujpLogoUrl = logoUrl;
    delete comp.bujpLogoDataUrl;
    if ($('admHeaderLogoUrl')) $('admHeaderLogoUrl').value = logoUrl;
    if ($('admHeaderName')) $('admHeaderName').value = name;
    if (typeof updateAdminHeaderLogoPreview === 'function') updateAdminHeaderLogoPreview(logoUrl);
  } else {
    comp.heroCustomized = true;
    comp.heroCompanyName = name;
    comp.heroCompanyLogoUrl = logoUrl;
    comp.name = name;
    if ($('admHeroLogoUrl')) $('admHeroLogoUrl').value = logoUrl;
    if ($('admHeroName')) $('admHeroName').value = name;
    if (typeof updateAdminHeroLogoPreview === 'function') updateAdminHeroLogoPreview(logoUrl);
  }
  saveStateToStorage();
  applyBujpBrandingUI(comp);
  if (isViewVisible('viewAdmin') && typeof updateAdminBrandingSummary === 'function') {
    updateAdminBrandingSummary(comp);
  }
  showToast(toastTitle || t('toast_saved_onchain'), onChainMsg || t('toast_saved_onchain_msg'), "success", res.txHash);
  return true;
}
function getCompanyDisplayName(comp) {
  return getHeroDisplayName(comp);
}
function resolveBrandingCompany() {
  if (isViewVisible('viewAdmin') && db.activeAdminCompanyId && db.companies[db.activeAdminCompanyId]) {
    return db.companies[db.activeAdminCompanyId];
  }
  if (activeGuardSession && db.companies[activeGuardSession.compId]) {
    return db.companies[activeGuardSession.compId];
  }
  if (lockedTenant?.id && db.companies[lockedTenant.id]) {
    return db.companies[lockedTenant.id];
  }
  if (connectedMetaMaskAddress && db.activeAdminCompanyId && db.companies[db.activeAdminCompanyId]) {
    const c = db.companies[db.activeAdminCompanyId];
    if (canAccessCompanyPanel(c.adminWallet, connectedMetaMaskAddress, db.ownerWallet)) return c;
  }
  return null;
}
function applyBujpBrandingUI(explicitComp = null) {
  const comp = explicitComp !== null ? explicitComp : resolveBrandingCompany();
  // 1. HEADER WEBSITE / TOP NAVIGATION BAR (NAVBAR) — URL & Nama Independen (Tersolasi Per PT)
  const headerName = getHeaderDisplayName(comp);
  const headerLogo = getHeaderLogoUrl(comp);

  if ($('headerBujpName')) $('headerBujpName').innerText = headerName;
  setLogoImgWithFallback($('headerBujpLogoImg'), $('headerBujpLogoFallback'), headerLogo);

  // 2. HERO SECTION / COMPANY SUMMARY CARD (KARTU RINGKASAN UTAMA) — URL & Nama Independen
  const admComp = (db.activeAdminCompanyId && db.companies[db.activeAdminCompanyId]) || comp;
  if ($('adminBannerName') && admComp) {
    $('adminBannerName').innerText = getHeroDisplayName(admComp);
  }
  if ($('adminBannerLogoImg')) {
    setLogoImgWithFallback($('adminBannerLogoImg'), null, getHeroLogoUrl(admComp));
  }

  // 3. PORTAL HP SEKURITI — Prioritaskan Logo Hero/Site, fallback ke Logo Header Navbar
  if ($('guardPhoneLogoImg')) {
    const guardComp = activeGuardSession ? db.companies[activeGuardSession.compId] : (lockedTenant?.id ? db.companies[lockedTenant.id] : comp);
    const gLogo = getHeroLogoUrl(guardComp) || getHeaderLogoUrl(guardComp);
    setLogoImgWithFallback($('guardPhoneLogoImg'), null, gLogo);
  }
}
let headerBrandingUnlocked = false;
function syncHeaderBrandingLockUI() {
  const unlocked = Boolean(headerBrandingUnlocked);
  if ($('headerBrandingLockedBox')) $('headerBrandingLockedBox').classList.toggle('hidden', unlocked);
  if ($('headerBrandingFieldsBox')) $('headerBrandingFieldsBox').classList.toggle('hidden', !unlocked);
  if ($('btnLockHeaderBranding')) $('btnLockHeaderBranding').classList.toggle('hidden', !unlocked);
  if ($('badgeHeaderLockState')) {
    $('badgeHeaderLockState').className = unlocked
      ? 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/35'
      : 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/35';
    $('badgeHeaderLockState').innerHTML = unlocked
      ? `<i class="fa-solid fa-lock-open mr-1"></i>${escapeHtml(t('header_badge_unlocked'))}`
      : `<i class="fa-solid fa-lock mr-1"></i>${escapeHtml(t('header_badge_locked'))}`;
  }
  if ($('admHeaderLockErr')) { $('admHeaderLockErr').classList.add('hidden'); $('admHeaderLockErr').innerText = ''; }
}
function unlockHeaderBranding() {
  const comp = db.companies[db.activeAdminCompanyId];
  if (!comp || (connectedMetaMaskAddress && !canAccessCompanyPanel(comp.adminWallet, connectedMetaMaskAddress, db.ownerWallet))) {
    showToast(t('toast_access_denied'), t('toast_header_admin_only'), "error");
    return;
  }
  headerBrandingUnlocked = true;
  syncHeaderBrandingLockUI();
  showToast(t('toast_header_edit_on'), t('toast_header_edit_on_msg'), "success");
  setTimeout(() => $('admHeaderLogoUrl')?.focus(), 50);
}
function lockHeaderBranding() {
  headerBrandingUnlocked = false;
  syncHeaderBrandingLockUI();
  showToast(t('toast_header_locked'), t('toast_header_locked_msg'), "info");
}
function getTapTargetsSummaryText(comp) {
  const targets = normalizeTapTargets(comp?.tapTargets);
  return t('tap_target_summary_fmt', { target: targets.patrolDailyTarget });
}
function getShiftSummaryText(comp) {
  const sr = normalizeShiftRule(comp?.shiftRule);
  const tz = Number.isFinite(Number(sr.timezoneOffset)) ? Number(sr.timezoneOffset) : getLocalTzOffsetInt8();
  const tzTag = formatTimezoneShortLabel(tz);
  return Number(sr.mode) === 2
    ? t('shift_summary_2', { s1: sr.shift1Start, s2: sr.shift2Start, tz: tzTag })
    : t('shift_summary_3', { s1: sr.shift1Start, s2: sr.shift2Start, s3: sr.shift3Start, tz: tzTag });
}
function setGuardPatrolFilter(mode) {
  guardPatrolListFilter = ['UNCOVERED', 'MINE', 'ALL'].includes(mode) ? mode : 'UNCOVERED';
  if (typeof refreshGuardView === 'function') refreshGuardView();
}

// =========================================================================
// 5. STATE TUNGGAL & STORAGE
// =========================================================================
function createEmptyCompany(id, name, adminWallet) {
  return {
    id, name, adminWallet,
    headerBujpName: "", headerBujpLogoUrl: "",
    heroCompanyName: "", heroCompanyLogoUrl: "",
    bujpName: "", bujpLogoUrl: "",
    gasTank: 0, maxGasPriceGwei: 500000, initialGuardFloat: 150,
    nfcTapCooldownSec: 600, maxOfflineAgeSec: 172800,
    shiftRule: { mode: 2, shift1Start: "06:00", shift2Start: "17:00", shift3Start: "22:00", timezoneOffset: getLocalTzOffsetInt8() },
    tapTargets: normalizeTapTargets(null),
    zones: [], posts: [], nfcs: [], guards: [], leaders: [], allHistoryLogs: [], guardDailyRecords: {}
  };
}

function pruneStaleDailyRecords(comp, todayKey) {
  for (const nfc of comp.nfcs) {
    if (!nfc.dailyRecords || typeof nfc.dailyRecords !== 'object') { nfc.dailyRecords = {}; continue; }
    for (const k of Object.keys(nfc.dailyRecords)) { if (k !== todayKey) delete nfc.dailyRecords[k]; }
  }
  if (!comp.guardDailyRecords || typeof comp.guardDailyRecords !== 'object') {
    comp.guardDailyRecords = {};
  } else {
    const suffix = `:${todayKey}`;
    for (const k of Object.keys(comp.guardDailyRecords)) {
      if (!k.endsWith(suffix)) delete comp.guardDailyRecords[k];
    }
  }
}

function loadStateFromStorage() {
  const fallback = {
    ownerWallet: "", pendingOwnerWallet: "", platformFeeBps: 200,
    platformFeeBalance: 0, totalPlatformRevenue: 0, totalGasTanksEscrowed: 0,
    isOnline: navigator.onLine, offlineQueue: [], nfcCooldowns: {},
    defaultHeaderBujpName: "", defaultHeaderBujpLogoUrl: "",
    defaultBujpName: "", defaultBujpLogoUrl: "",
    activeAdminCompanyId: null, activeAdminSelectedZoneId: null, activeAdminSelectedPostId: null,
    companies: {}
  };
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (!parsed || typeof parsed.companies !== 'object') return fallback;
    parsed.defaultBujpName = typeof parsed.defaultBujpName === 'string' ? parsed.defaultBujpName.trim() : "";
    parsed.defaultBujpLogoUrl = normalizeLogoUrl(parsed.defaultBujpLogoUrl);
    parsed.defaultHeaderBujpName = typeof parsed.defaultHeaderBujpName === 'string' ? parsed.defaultHeaderBujpName.trim() : parsed.defaultBujpName;
    parsed.defaultHeaderBujpLogoUrl = normalizeLogoUrl(parsed.defaultHeaderBujpLogoUrl) || parsed.defaultBujpLogoUrl;
    for (const [k, v] of Object.entries(parsed.companies)) {
      v.id = String(v.id || k).trim();
      v.bujpName = typeof v.bujpName === 'string' ? v.bujpName.trim() : "";
      v.bujpLogoUrl = normalizeLogoUrl(v.bujpLogoUrl);
      v.headerBujpName = typeof v.headerBujpName === 'string' && v.headerBujpName.trim() ? v.headerBujpName.trim() : v.bujpName;
      v.headerBujpLogoUrl = normalizeLogoUrl(v.headerBujpLogoUrl) || v.bujpLogoUrl;
      v.heroCompanyName = typeof v.heroCompanyName === 'string' ? v.heroCompanyName.trim() : "";
      v.heroCompanyLogoUrl = normalizeLogoUrl(v.heroCompanyLogoUrl);
      delete v.bujpLogoDataUrl;
      v.zones = v.zones || [];
      v.posts = v.posts || [];
      v.nfcs = (v.nfcs || []).map(n => {
        const tt = Number.isFinite(Number(n.tagType)) ? Number(n.tagType) : (n.isMasterTag ? 1 : 0);
        return {
          ...n,
          tagType: tt,
          isPosko: tt === 2 ? n.isPosko !== false : false
        };
      });
      v.guards = (v.guards || []).map(({ username, name, dutyType, currentZoneId, currentPostId, dutyUpdatedAt, stealthAddress }) => ({
        username: String(username || "").trim().toLowerCase(),
        name: String(name || "").trim(),
        dutyType: Number(dutyType || 0),
        currentZoneId: currentZoneId || "",
        currentPostId: currentPostId || "",
        dutyUpdatedAt: Number(dutyUpdatedAt || 0),
        stealthAddress: stealthAddress || ""
      }));
      v.leaders = (v.leaders || []).map(({ username, name, dutyUpdatedAt, stealthAddress }) => ({
        username: String(username || "").trim().toLowerCase(),
        name: String(name || "").trim(),
        role: "pimpinan",
        dutyUpdatedAt: Number(dutyUpdatedAt || 0),
        stealthAddress: stealthAddress || ""
      }));
      v.allHistoryLogs = v.allHistoryLogs || [];
      v.guardDailyRecords = (v.guardDailyRecords && typeof v.guardDailyRecords === 'object') ? v.guardDailyRecords : {};
      v.maxGasPriceGwei = Number(v.maxGasPriceGwei) || 500000;
      v.initialGuardFloat = Number(v.initialGuardFloat ?? 150);
      v.nfcTapCooldownSec = Number(v.nfcTapCooldownSec ?? 600);
      v.maxOfflineAgeSec = Number(v.maxOfflineAgeSec ?? 172800);
      if (!v.shiftRule) v.shiftRule = { mode: 2, shift1Start: "06:00", shift2Start: "17:00", shift3Start: "22:00", timezoneOffset: getLocalTzOffsetInt8() };
      if (!Number.isFinite(Number(v.shiftRule.timezoneOffset))) v.shiftRule.timezoneOffset = getLocalTzOffsetInt8();
      v.tapTargets = normalizeTapTargets(v.tapTargets);
      pruneStaleDailyRecords(v, getCompanyLocalParts(v).dateKey);
    }
    return {
      ...fallback, ...parsed,
      isOnline: navigator.onLine,
      offlineQueue: Array.isArray(parsed.offlineQueue) ? parsed.offlineQueue : [],
      nfcCooldowns: (parsed.nfcCooldowns && typeof parsed.nfcCooldowns === 'object') ? parsed.nfcCooldowns : {},
      activeAdminCompanyId: parsed.activeAdminCompanyId && parsed.companies[parsed.activeAdminCompanyId] ? parsed.activeAdminCompanyId : null
    };
  } catch (_) { return fallback; }
}

const MAX_CACHED_HISTORY_LOGS = 250;
const db = loadStateFromStorage();
function buildStorageSnapshot(maxLogsPerCompany) {
  const companies = {};
  for (const [k, c] of Object.entries(db.companies || {})) {
    const logs = Array.isArray(c.allHistoryLogs) ? c.allHistoryLogs : [];
    companies[k] = maxLogsPerCompany > 0
      ? { ...c, allHistoryLogs: logs.slice(0, maxLogsPerCompany) }
      : { ...c, allHistoryLogs: [] };
  }
  return { ...db, companies };
}
const writeStateToStorage = () => {
  if (pendingStorageSaveTimer) {
    clearTimeout(pendingStorageSaveTimer);
    pendingStorageSaveTimer = null;
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(buildStorageSnapshot(MAX_CACHED_HISTORY_LOGS)));
  } catch (_) {
    // Jika kuota localStorage penuh, kosongkan cache riwayat lama agar data PT, NFC, Satpam & antrean offline tetap tersimpan!
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(buildStorageSnapshot(0)));
    } catch (__) {}
  }
};
const flushPendingStateSave = () => {
  if (!pendingStorageSaveTimer) return;
  writeStateToStorage();
};
const saveStateToStorage = () => writeStateToStorage();

// =========================================================================
// 4B. ARSIP LOKAL 10 TAHUN (INDEXEDDB) + BACKUP/RESTORE PORTABEL (0 GAS FEE)
// =========================================================================
const IVG_ARCHIVE_DB_NAME = "IvanGuardArchiveV6";
const IVG_ARCHIVE_STORE = "companyArchives";
let ivgArchiveDbPromise = null;

function getCompanyArchiveKey(comp) {
  const wallet = normalizeEvmAddress(comp?.adminWallet);
  if (wallet) return wallet.toLowerCase();
  return String(comp?.id || "default").trim().toLowerCase();
}

function makeHistoryLogDedupKey(e) {
  return `${e?.dateKey || ""}|${e?.time || ""}|${normalizeNfcUid(e?.nfcHash || e?.location || "")}|${e?.guard || ""}|${Number(e?.tapIntent || 0)}`;
}

function dedupAndSortHistoryLogs(existingLogs, incomingLogs) {
  const merged = new Map();
  for (const item of (existingLogs || [])) {
    if (!item || !item.dateKey) continue;
    merged.set(makeHistoryLogDedupKey(item), item);
  }
  for (const item of (incomingLogs || [])) {
    if (!item || !item.dateKey) continue;
    merged.set(makeHistoryLogDedupKey(item), item);
  }
  return Array.from(merged.values()).sort((a, b) =>
    `${b.dateKey} ${b.time}`.localeCompare(`${a.dateKey} ${a.time}`)
  );
}

function getEffectiveIndexerUrl(comp) {
  const ownerUrl = typeof db !== "undefined" ? String(db?.platformIndexerUrl || "").trim() : "";
  if (ownerUrl) return ownerUrl;
  const localUrl = String(comp?.customIndexerUrl || "").trim();
  if (localUrl) return localUrl;
  return String(DEFAULT_CLOUDFLARE_INDEXER_URL || "").trim();
}

function getCompanyArchiveStats(comp) {
  const logs = Array.isArray(comp?.allHistoryLogs) ? comp.allHistoryLogs : [];
  let minDate = "";
  let maxDate = "";
  for (const l of logs) {
    const dk = String(l?.dateKey || "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dk)) continue;
    if (!minDate || dk < minDate) minDate = dk;
    if (!maxDate || dk > maxDate) maxDate = dk;
  }
  return {
    count: logs.length,
    minDate,
    maxDate,
    minYear: minDate ? minDate.slice(0, 4) : "",
    maxYear: maxDate ? maxDate.slice(0, 4) : "",
    lastBlock: Number(comp?.archiveLastBlock || 0),
    customIndexerUrl: getEffectiveIndexerUrl(comp)
  };
}

function openArchiveDB() {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  if (ivgArchiveDbPromise) return ivgArchiveDbPromise;
  ivgArchiveDbPromise = new Promise(resolve => {
    try {
      const req = indexedDB.open(IVG_ARCHIVE_DB_NAME, 1);
      req.onupgradeneeded = () => {
        const dbInst = req.result;
        if (!dbInst.objectStoreNames.contains(IVG_ARCHIVE_STORE)) {
          dbInst.createObjectStore(IVG_ARCHIVE_STORE, { keyPath: "companyKey" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch (_) {
      resolve(null);
    }
  });
  return ivgArchiveDbPromise;
}

async function loadCompanyArchiveFromIDB(comp) {
  if (!comp) return { count: 0, lastBlock: 0 };
  const idb = await openArchiveDB();
  if (!idb) {
    comp._archiveHydrated = true;
    return { count: (comp.allHistoryLogs || []).length, lastBlock: Number(comp.archiveLastBlock || 0) };
  }
  const key = getCompanyArchiveKey(comp);
  return new Promise(resolve => {
    try {
      const tx = idb.transaction(IVG_ARCHIVE_STORE, "readonly");
      const req = tx.objectStore(IVG_ARCHIVE_STORE).get(key);
      req.onsuccess = () => {
        const rec = req.result;
        if (rec) {
          if (Array.isArray(rec.logs) && rec.logs.length > 0) {
            comp.allHistoryLogs = dedupAndSortHistoryLogs(rec.logs, comp.allHistoryLogs || []);
          }
          if (Number(rec.lastSyncedBlock || 0) > Number(comp.archiveLastBlock || 0)) {
            comp.archiveLastBlock = Number(rec.lastSyncedBlock || 0);
          }
          if (typeof rec.customIndexerUrl === "string" && rec.customIndexerUrl.trim() && !comp.customIndexerUrl) {
            comp.customIndexerUrl = rec.customIndexerUrl.trim();
          }
        }
        comp._archiveHydrated = true;
        resolve({ count: (comp.allHistoryLogs || []).length, lastBlock: Number(comp.archiveLastBlock || 0) });
      };
      req.onerror = () => {
        comp._archiveHydrated = true;
        resolve({ count: (comp.allHistoryLogs || []).length, lastBlock: Number(comp.archiveLastBlock || 0) });
      };
    } catch (_) {
      comp._archiveHydrated = true;
      resolve({ count: (comp.allHistoryLogs || []).length, lastBlock: Number(comp.archiveLastBlock || 0) });
    }
  });
}

async function saveCompanyArchiveToIDB(comp) {
  if (!comp) return false;
  const idb = await openArchiveDB();
  if (!idb) return false;
  const key = getCompanyArchiveKey(comp);
  const record = {
    companyKey: key,
    companyId: comp.id,
    adminWallet: comp.adminWallet || "",
    lastSyncedBlock: Number(comp.archiveLastBlock || 0),
    customIndexerUrl: String(comp.customIndexerUrl || "").trim(),
    updatedAt: Date.now(),
    logs: Array.isArray(comp.allHistoryLogs) ? comp.allHistoryLogs : []
  };
  return new Promise(resolve => {
    try {
      const tx = idb.transaction(IVG_ARCHIVE_STORE, "readwrite");
      tx.objectStore(IVG_ARCHIVE_STORE).put(record);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch (_) {
      resolve(false);
    }
  });
}

const scheduleSaveState = () => {
  if (pendingStorageSaveTimer) return;
  pendingStorageSaveTimer = setTimeout(() => {
    pendingStorageSaveTimer = null;
    writeStateToStorage();
  }, 120);
};
const saveGuardSession = s => {
  const role = s?.role === "pimpinan" ? "pimpinan" : "guard";
  const normalized = s ? {
    compId: String(s.compId || "").trim(),
    authCompId: String(s.authCompId || s.compId || "").trim(),
    adminWallet: normalizeEvmAddress(s.adminWallet) || "",
    username: String(s.username || "").trim().toLowerCase(),
    guardName: String(s.guardName || s.username || "").trim(),
    role,
    stealthAddress: normalizeEvmAddress(s.stealthAddress) || "",
    stealthKey: role === "pimpinan" ? "" : (typeof s.stealthKey === "string" && /^0x[0-9a-fA-F]{64}$/.test(s.stealthKey) ? s.stealthKey : ""),
    ...(role !== "pimpinan" && s.pass && !s.stealthKey ? { pass: String(s.pass) } : {})
  } : null;
  activeGuardSession = normalized;
  const serialized = normalized ? JSON.stringify(normalized) : null;
  try { serialized ? localStorage.setItem(GUARD_SESSION_KEY, serialized) : localStorage.removeItem(GUARD_SESSION_KEY); } catch (_) {}
  try { serialized ? sessionStorage.setItem(GUARD_SESSION_KEY, serialized) : sessionStorage.removeItem(GUARD_SESSION_KEY); } catch (_) {}
};
const loadGuardSession = () => {
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(GUARD_SESSION_KEY) || "null"); } catch (_) {}
  if (!raw) {
    try { raw = JSON.parse(sessionStorage.getItem(GUARD_SESSION_KEY) || "null"); } catch (_) {}
  }
  if (!raw || !raw.compId || !raw.username) return null;
  const role = raw.role === "pimpinan" ? "pimpinan" : "guard";
  // Migrasi otomatis sesi lama yang masih menyimpan `pass` menjadi `stealthKey` tanpa menyimpan password mentah
  if (raw.pass && !raw.stealthKey && role !== "pimpinan" && typeof ethers !== "undefined") {
    try {
      const w = deriveStealthWallet(raw.authCompId || raw.compId, raw.username, raw.pass);
      raw = {
        compId: String(raw.compId).trim(),
        authCompId: String(raw.authCompId || raw.compId).trim(),
        adminWallet: normalizeEvmAddress(raw.adminWallet) || "",
        username: String(raw.username).trim().toLowerCase(),
        guardName: String(raw.guardName || raw.username).trim(),
        role,
        stealthAddress: normalizeEvmAddress(raw.stealthAddress) || w.address,
        stealthKey: w.privateKey
      };
      const migrated = JSON.stringify(raw);
      try { localStorage.setItem(GUARD_SESSION_KEY, migrated); } catch (_) {}
      try { sessionStorage.setItem(GUARD_SESSION_KEY, migrated); } catch (_) {}
    } catch (_) {}
  }
  return {
    ...raw,
    compId: String(raw.compId || "").trim(),
    authCompId: String(raw.authCompId || raw.compId || "").trim(),
    adminWallet: normalizeEvmAddress(raw.adminWallet) || "",
    username: String(raw.username || "").trim().toLowerCase(),
    guardName: String(raw.guardName || raw.username || "").trim(),
    role,
    stealthAddress: normalizeEvmAddress(raw.stealthAddress) || "",
    stealthKey: role === "pimpinan" ? "" : (raw.stealthKey || "")
  };
};
function getGuardSignerFromSession(session = activeGuardSession) {
  if (!session || session.role === "pimpinan") return null;
  if (session.stealthKey && /^0x[0-9a-fA-F]{64}$/.test(session.stealthKey)) {
    return new ethers.Wallet(session.stealthKey);
  }
  const seedCompId = session.authCompId || session.compId;
  if (seedCompId && session.username && session.pass) {
    return deriveStealthWallet(seedCompId, session.username, session.pass);
  }
  return null;
}
function findActiveGuard(comp, session = activeGuardSession) {
  if (!comp || !session || session.role === "pimpinan") return null;
  const targetAddr = String(session.stealthAddress || "").trim().toLowerCase();
  const targetUser = String(session.username || "").trim().toLowerCase();
  return (comp.guards || []).find(g =>
    (targetAddr && String(g.stealthAddress || "").trim().toLowerCase() === targetAddr) ||
    (targetUser && String(g.username || "").trim().toLowerCase() === targetUser)
  ) || null;
}
function findActiveAccount(comp, session = activeGuardSession) {
  if (!comp || !session) return null;
  const targetAddr = String(session.stealthAddress || "").trim().toLowerCase();
  const targetUser = String(session.username || "").trim().toLowerCase();
  const list = session.role === "pimpinan" ? (comp.leaders || []) : [...(comp.guards || []), ...(comp.leaders || [])];
  return list.find(g =>
    (targetAddr && String(g.stealthAddress || "").trim().toLowerCase() === targetAddr) ||
    (targetUser && String(g.username || "").trim().toLowerCase() === targetUser)
  ) || null;
}
function parseJsonSafe(raw, fallback) {
  const s = String(raw || "").trim();
  if (s.startsWith("{")) { try { return JSON.parse(s); } catch (_) {} }
  return fallback;
}

// =========================================================================
// 6. ENGINE TRANSAKSI ON-CHAIN & SYNC PARALEL
// =========================================================================
async function getCachedGasPrice(prov) {
  if (cachedGasPrice && cachedGasPrice > 0n && (Date.now() - cachedGasPriceAt) < GAS_PRICE_CACHE_TTL_MS) return cachedGasPrice;
  if (gasPricePromise) return gasPricePromise;
  gasPricePromise = (async () => {
    try {
      const hexGp = await withTimeout(prov.send("eth_gasPrice", []), 5000, "GasPrice Timeout");
      if (hexGp) {
        const parsed = BigInt(hexGp);
        if (parsed > 0n) {
          cachedGasPrice = parsed;
          cachedGasPriceAt = Date.now();
          return cachedGasPrice;
        }
      }
    } catch (_) {}
    return cachedGasPrice || ethers.parseUnits("25", "gwei");
  })();
  try { return await gasPricePromise; } finally { gasPricePromise = null; }
}

async function sendOnChainTxDetailed(methodName, args = [], valueInShido = "0", summary = "", stealthSigner = null) {
  if (SHIDOGUARD_CONTRACT_ADDRESS === ethers.ZeroAddress) {
    showToast(t('tx_contract_missing_title'), t('tx_contract_missing_msg'), "warning");
    return { txHash: null, isNetworkError: false };
  }
  try {
    if (stealthSigner) {
      let activeProv = await ensureWorkingRpcProvider(false);
      for (let attempt = 0; attempt < SHIDO_RPC_URLS.length; attempt++) {
        try {
          const signer = stealthSigner.connect(activeProv);
          const [bal, gasPrice] = await Promise.all([
            withTimeout(activeProv.getBalance(signer.address), 6000, "Balance Timeout"),
            getCachedGasPrice(activeProv)
          ]);
          if (bal === 0n) {
            showToast(t('tx_stealth_empty_title'), t('tx_stealth_empty_msg'), "warning");
            recordTxHistory(methodName, `${summary} (0 SHIDO)`, null, t('tx_waiting_gas_label'));
            return { txHash: null, isNetworkError: true };
          }
          const contract = new ethers.Contract(SHIDOGUARD_CONTRACT_ADDRESS, abiInterface, signer);
          const tx = await withTimeout(contract[methodName](...args, { type: 0, gasPrice }), TX_SEND_TIMEOUT_MS, "Send Timeout");
          showToast(t('tx_stealth_sending', { method: methodName }), `${summary}\n${t('tx_waiting_block')}`, "info", tx.hash);
          const rec = await withTimeout(tx.wait(1), TX_WAIT_TIMEOUT_MS, "Confirmation Timeout");
          if (!rec || rec.status === 0) throw new Error(t('tx_reverted_err'));
          recordTxHistory(methodName, summary, rec.hash, t('tx_mode_stealth'));
          return { txHash: rec.hash, isNetworkError: false };
        } catch (e) {
          const rawMsg = String(e?.shortMessage || e?.message || "");
          const hasRevertData = Boolean(e?.data || e?.info?.error?.data || e?.error?.data || e?.errorName || e?.code === 'CALL_EXCEPTION');
          const isNet = !hasRevertData && isNetworkErrorMessage(rawMsg);
          if (isNet) cachedGasPrice = null;
          if (isNet && attempt + 1 < SHIDO_RPC_URLS.length) {
            activeProv = await ensureWorkingRpcProvider(true);
            continue;
          }
          throw e;
        }
      }
      return { txHash: null, isNetworkError: true };
    }

    const activeProv = getActiveEthereumProvider();
    if (!browserSigner && activeProv) await connectWithProvider(activeProv, { silent: true });
    if (!browserSigner || !connectedMetaMaskAddress) {
      showToast(t('tx_wallet_required_title'), t('tx_wallet_required_msg'), "warning");
      return { txHash: null, isNetworkError: false };
    }
    if (activeProv?.request) {
      const cid = await activeProv.request({ method: 'eth_chainId' }).catch(() => "");
      if (cid && String(cid).toLowerCase() !== SHIDO_CHAIN_ID_HEX.toLowerCase()) {
        updateWalletNetworkDot('red', t('wallet_net_wrong'));
        showToast(t('tx_wrong_net_title'), t('tx_wrong_net_msg'), "error");
        return { txHash: null, isNetworkError: false };
      }
    }
    const contract = getContract(browserSigner);
    const numVal = parseFloat(valueInShido) || 0;
    const tx = numVal > 0
      ? await contract[methodName](...args, { value: ethers.parseEther(String(numVal)) })
      : await contract[methodName](...args);
    showToast(t('tx_sent_title'), `${summary}\n${t('tx_waiting_block')}`, "info", tx.hash);
    const rec = await withTimeout(tx.wait(1), TX_WAIT_TIMEOUT_MS, "Confirmation Timeout");
    if (!rec || rec.status === 0) throw new Error(t('tx_reverted_err'));
    recordTxHistory(methodName, summary, rec.hash, t('tx_mode_wallet', { wallet: activeWalletLabel || "Wallet" }));
    return { txHash: rec.hash, isNetworkError: false };
  } catch (err) {
    const hasRevertData = Boolean(err?.data || err?.info?.error?.data || err?.error?.data || err?.errorName || err?.code === 'CALL_EXCEPTION');
    const rawMsg = String(err?.shortMessage || err?.message || "");
    const isNet = !hasRevertData && isNetworkErrorMessage(rawMsg);
    const msg = formatContractError(err);
    recordTxHistory(methodName, t('tx_fail_prefix', { msg: msg.slice(0, 140) }), null, isNet ? t('tx_fail_net', { url: SHIDO_RPC_URL }) : t('tx_fail_contract'));
    showToast(t('tx_failed_title', { method: methodName }), msg, "error");
    return { txHash: null, isNetworkError: isNet };
  }
}

async function trySendOnChainTx(methodName, args = [], valueInShido = "0", summary = "", stealthSigner = null) {
  const res = await sendOnChainTxDetailed(methodName, args, valueInShido, summary, stealthSigner);
  return res.txHash;
}

const _adminVaultKeyCache = new Map();
function getAdminVaultStorageKey(adminWallet) {
  const w = normalizeEvmAddress(adminWallet);
  return w ? `${STORAGE_KEY}_ADMIN_VAULT_${w.toLowerCase()}` : null;
}
function loadAdminVaultMap(adminWallet) {
  const key = getAdminVaultStorageKey(adminWallet);
  if (!key) return {};
  try {
    const raw = JSON.parse(localStorage.getItem(key) || "{}");
    return raw && typeof raw === "object" ? raw : {};
  } catch (_) { return {}; }
}
function hasSavedAdminVaultEntry(adminWallet, username) {
  const map = loadAdminVaultMap(adminWallet);
  return Boolean(map[String(username || "").trim().toLowerCase()]);
}
async function getOrCreateAdminVaultAesKey(adminWallet) {
  const norm = normalizeEvmAddress(adminWallet);
  if (!norm || !browserSigner || !window.crypto?.subtle) return null;
  const cached = _adminVaultKeyCache.get(norm.toLowerCase());
  if (cached) return cached;
  const msg = `IvanGuard V6 Admin Withdraw Key Vault (${SHIDOGUARD_CONTRACT_ADDRESS}): ${norm.toLowerCase()}`;
  const sig = await browserSigner.signMessage(msg);
  const hashBuf = await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(sig));
  const aesKey = await window.crypto.subtle.importKey("raw", hashBuf, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
  _adminVaultKeyCache.set(norm.toLowerCase(), aesKey);
  return aesKey;
}
async function saveGuardKeyToAdminVault(adminWallet, username, privateKeyHex) {
  const storageKey = getAdminVaultStorageKey(adminWallet);
  if (!storageKey || !privateKeyHex) return false;
  const aesKey = await getOrCreateAdminVaultAesKey(adminWallet);
  if (!aesKey) return false;
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const encBuf = await window.crypto.subtle.encrypt({ name: "AES-GCM", iv }, aesKey, new TextEncoder().encode(privateKeyHex));
  const toB64 = u8 => btoa(String.fromCharCode(...u8));
  const map = loadAdminVaultMap(adminWallet);
  map[String(username || "").trim().toLowerCase()] = {
    iv: toB64(iv),
    ct: toB64(new Uint8Array(encBuf))
  };
  localStorage.setItem(storageKey, JSON.stringify(map));
  return true;
}
async function unlockGuardKeyFromAdminVault(adminWallet, username, expectedAddr = "") {
  const map = loadAdminVaultMap(adminWallet);
  const entry = map[String(username || "").trim().toLowerCase()];
  if (!entry?.iv || !entry?.ct) return null;
  const aesKey = await getOrCreateAdminVaultAesKey(adminWallet);
  if (!aesKey) return null;
  const fromB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const decBuf = await window.crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64(entry.iv) }, aesKey, fromB64(entry.ct));
  const pk = new TextDecoder().decode(decBuf);
  const wallet = new ethers.Wallet(pk);
  if (expectedAddr && wallet.address.toLowerCase() !== String(expectedAddr).trim().toLowerCase()) return null;
  return wallet;
}
function deriveStealthWalletForAccount(comp, username, password, expectedAddress = "") {
  const user = String(username || "").trim().toLowerCase();
  const pass = String(password || "").trim();
  if (!user || !pass) return null;
  const exp = String(expectedAddress || "").trim().toLowerCase();
  const candidates = [];
  if (comp?.id) candidates.push(comp.id);
  if (comp?.authCompId && !candidates.includes(comp.authCompId)) candidates.push(comp.authCompId);
  if (comp?.adminWallet && EVM_ADDR_RE.test(comp.adminWallet)) {
    const fb = `PT_${comp.adminWallet.slice(2, 8).toUpperCase()}`;
    if (!candidates.includes(fb)) candidates.push(fb);
  }
  for (const cid of candidates) {
    try {
      const w = deriveStealthWallet(cid, user, pass);
      if (!exp || w.address.toLowerCase() === exp) return w;
    } catch (_) {}
  }
  return null;
}
async function sendStealthNativeWithdrawal({ stealthWallet, toAddress, amountWei = null, sweepMax = false, summary = "" }) {
  if (!stealthWallet) throw new Error("Missing stealth wallet");
  if (!ethers.isAddress(toAddress)) throw new Error("Invalid destination address");
  let activeProv = await ensureWorkingRpcProvider(false);
  for (let attempt = 0; attempt < SHIDO_RPC_URLS.length; attempt++) {
    try {
      const signer = stealthWallet.connect(activeProv);
      const [balWei, rawGasPrice] = await Promise.all([
        withTimeout(activeProv.getBalance(signer.address), 6000, "Balance Timeout"),
        getCachedGasPrice(activeProv)
      ]);
      const gasPrice = rawGasPrice > 0n ? rawGasPrice : ethers.parseUnits("25", "gwei");
      const gasLimit = 21000n;
      const feeWei = gasLimit * gasPrice;
      const maxWei = balWei > feeWei ? (balWei - feeWei) : 0n;
      if (maxWei <= 0n) {
        return { txHash: null, errorCode: "LOW_BALANCE", balWei, maxWei: 0n };
      }
      const sendWei = sweepMax ? maxWei : BigInt(amountWei || 0n);
      if (sendWei <= 0n || sendWei > maxWei) {
        return { txHash: null, errorCode: "INVALID_AMOUNT", balWei, maxWei };
      }
      const tx = await withTimeout(
        signer.sendTransaction({ to: toAddress, value: sendWei, gasLimit, type: 0, gasPrice }),
        TX_SEND_TIMEOUT_MS,
        "Send Timeout"
      );
      const rec = await withTimeout(tx.wait(1), TX_WAIT_TIMEOUT_MS, "Confirmation Timeout");
      if (!rec || rec.status === 0) throw new Error(t('tx_reverted_err'));
      recordTxHistory("withdrawGuardBalance", summary || `${signer.address} -> ${toAddress}`, rec.hash, t('wd_tx_mode'));
      return { txHash: rec.hash, sentWei: sendWei, errorCode: null };
    } catch (e) {
      const rawMsg = String(e?.shortMessage || e?.message || "");
      const hasRevertData = Boolean(e?.data || e?.info?.error?.data || e?.error?.data || e?.errorName || e?.code === 'CALL_EXCEPTION');
      const isNet = !hasRevertData && isNetworkErrorMessage(rawMsg);
      if (isNet) cachedGasPrice = null;
      if (isNet && attempt + 1 < SHIDO_RPC_URLS.length) {
        activeProv = await ensureWorkingRpcProvider(true);
        continue;
      }
      throw e;
    }
  }
  return { txHash: null, errorCode: "NETWORK_ERROR" };
}

function applyCompanyHeaderFromChain(comp, cData) {
  if (cData.name) comp.name = cData.name;
  comp.gasTank = Number(ethers.formatEther(cData.gasTankBalance));
  comp.maxGasPriceGwei = Number(ethers.formatUnits(cData.maxGasPriceRefund, "gwei"));
  comp.initialGuardFloat = Number(ethers.formatEther(cData.initialGuardFloat));
  comp.nfcTapCooldownSec = Number(cData.nfcTapCooldownSec ?? 600);
  comp.maxOfflineAgeSec = Number(cData.maxOfflineAgeSec ?? 172800);
  if (Number(cData.shiftRule?.shiftMode) >= 2) {
    comp.shiftRule = {
      mode: Number(cData.shiftRule.shiftMode),
      shift1Start: minutesToTimeStr(cData.shiftRule.shift1Start),
      shift2Start: minutesToTimeStr(cData.shiftRule.shift2Start),
      shift3Start: minutesToTimeStr(cData.shiftRule.shift3Start),
      timezoneOffset: Number(cData.shiftRule.timezoneOffset)
    };
  }
}

function applyCompanySnapshotV5(comp, snap) {
  if (!comp || !snap?.company?.isRegistered) return false;
  applyCompanyHeaderFromChain(comp, snap.company);
  applyCompanyBrandingFromChain(comp, {
    headerName: String(snap.headerBranding?.name || ""),
    headerLogoUrl: String(snap.headerBranding?.logoUrl || ""),
    headerCustomized: Boolean(snap.headerBranding?.customized),
    heroName: String(snap.heroBranding?.name || ""),
    heroLogoUrl: String(snap.heroBranding?.logoUrl || ""),
    heroCustomized: Boolean(snap.heroBranding?.customized)
  });

  const oldZoneMap = new Map((comp.zones || []).map(z => [toBytes32(z.id), z]));
  const nextZones = [];
  const zoneByHash = new Map();
  for (const z of (snap.zones || [])) {
    if (!z?.isActive) continue;
    const key = String(z.zoneId).toLowerCase();
    const ex = oldZoneMap.get(key);
    const item = ex ? { ...ex, name: z.zoneName || ex.name } : { id: z.zoneId, name: z.zoneName || "Wilayah" };
    zoneByHash.set(key, item);
    nextZones.push(item);
  }
  comp.zones = nextZones;

  const oldPostMap = new Map((comp.posts || []).map(p => [toBytes32(p.id), p]));
  const nextPosts = [];
  const postByHash = new Map();
  for (const p of (snap.posts || [])) {
    if (!p?.isActive) continue;
    const key = String(p.postId).toLowerCase();
    const z = zoneByHash.get(String(p.zoneId).toLowerCase());
    if (!z) continue;
    const ex = oldPostMap.get(key);
    const item = ex ? { ...ex, zoneId: z.id, name: p.postName || ex.name } : { id: p.postId, zoneId: z.id, name: p.postName || "Pos" };
    postByHash.set(key, item);
    nextPosts.push(item);
  }
  comp.posts = nextPosts;

  const oldNfcMap = new Map((comp.nfcs || []).map(n => [toBytes32(n.hash), n]));
  const nextNfcs = [];
  for (const n of (snap.nfcs || [])) {
    if (!n?.isActive) continue;
    const key = String(n.nfcHash).toLowerCase();
    const z = zoneByHash.get(String(n.zoneId).toLowerCase());
    const p = postByHash.get(String(n.postId).toLowerCase());
    if (!z || !p) continue;
    const meta = parseJsonSafe(n.nfcName, null);
    const uid = normalizeNfcUid(meta?.uid || n.nfcHash);
    const name = String(meta?.name || n.nfcName || `NFC ${key.slice(0, 6)}`).trim();
    const tagType = Number(n.tagType ?? 1);
    const isPosko = tagType === 2 ? meta?.isPosko !== false : false;
    const ex = oldNfcMap.get(key);
    const healedExHash = ex ? normalizeNfcUid(ex.hash) : uid;
    nextNfcs.push(ex
      ? { ...ex, hash: healedExHash, zoneId: z.id, postId: p.id, name, tagType, isPosko, defaultTapNote: n.defaultTapNote || ex.defaultTapNote }
      : { hash: uid, zoneId: z.id, postId: p.id, name, defaultTapNote: n.defaultTapNote || `${name} Aman Baik`, tagType, isPosko, dailyRecords: {} }
    );
  }
  comp.nfcs = nextNfcs;

  const nextGuards = [];
  const nextLeaders = [];
  const gHashes = snap.guardHashes || [];
  const gList = snap.guards || [];
  for (let i = 0; i < gList.length; i++) {
    const g = gList[i];
    if (!g?.isActive) continue;
    const key = String(gHashes[i] || "").toLowerCase();
    const meta = parseJsonSafe(g.profile, null);
    const username = String(meta?.username || `u_${key.slice(2, 8)}`).trim().toLowerCase();
    const name = String(meta?.name || g.profile || "Sekuriti").trim();
    const role = meta?.role === "pimpinan" ? "pimpinan" : "guard";
    const normalizedMetaCompId = meta?.compId ? String(meta.compId).trim().toUpperCase() : "";
    if (normalizedMetaCompId && String(comp.id).startsWith("PT_") && normalizedMetaCompId !== comp.id && !db.companies[normalizedMetaCompId]) {
      const oldId = comp.id;
      comp.id = normalizedMetaCompId;
      db.companies[comp.id] = comp;
      delete db.companies[oldId];
      if (db.activeAdminCompanyId === oldId) db.activeAdminCompanyId = comp.id;
      if (activeGuardSession?.compId === oldId) saveGuardSession({ ...activeGuardSession, compId: comp.id });
      if (lockedTenant?.id === oldId) saveLockedTenant({ ...lockedTenant, id: comp.id });
      if (Array.isArray(db.offlineQueue)) {
        for (const q of db.offlineQueue) {
          if (q.compId === oldId) q.compId = comp.id;
        }
      }
    }
    if (role === "pimpinan") {
      nextLeaders.push({
        username,
        name,
        role: "pimpinan",
        dutyUpdatedAt: Number(g.dutyUpdatedAt || 0),
        stealthAddress: g.activeWallet
      });
    } else {
      nextGuards.push({
        username,
        name,
        role: "guard",
        dutyType: Number(g.dutyType || 0),
        currentZoneId: zoneByHash.get(String(g.currentZoneId).toLowerCase())?.id || "",
        currentPostId: postByHash.get(String(g.currentPostId).toLowerCase())?.id || "",
        dutyUpdatedAt: Number(g.dutyUpdatedAt || 0),
        stealthAddress: g.activeWallet
      });
    }
  }
  const seenLeaderUsers = new Set(nextLeaders.map(l => l.username));
  const lHashes = snap.leaderHashes || [];
  const lList = snap.leaders || [];
  for (let i = 0; i < lList.length; i++) {
    const l = lList[i];
    if (!l?.isActive) continue;
    const key = String(lHashes[i] || "").toLowerCase();
    const meta = parseJsonSafe(l.profile, null);
    const username = String(meta?.username || `p_${key.slice(2, 8)}`).trim().toLowerCase();
    const name = String(meta?.name || l.profile || "Pimpinan").trim();
    if (seenLeaderUsers.has(username)) continue;
    seenLeaderUsers.add(username);
    nextLeaders.push({
      username,
      name,
      role: "pimpinan",
      dutyUpdatedAt: Number(l.createdAt || 0),
      stealthAddress: l.activeWallet
    });
  }
  comp.guards = nextGuards;
  comp.leaders = nextLeaders;
  if (activeGuardSession && (activeGuardSession.compId === comp.id || (comp.adminWallet && activeGuardSession.adminWallet?.toLowerCase() === comp.adminWallet.toLowerCase()))) {
    const matched = findActiveAccount(comp, activeGuardSession);
    if (matched) {
      const matchedRole = matched.role === "pimpinan" ? "pimpinan" : "guard";
      const needsUpdate =
        activeGuardSession.compId !== comp.id ||
        activeGuardSession.username !== matched.username ||
        activeGuardSession.guardName !== matched.name ||
        activeGuardSession.role !== matchedRole ||
        !activeGuardSession.adminWallet;
      if (needsUpdate) {
        saveGuardSession({
          ...activeGuardSession,
          compId: comp.id,
          adminWallet: comp.adminWallet || activeGuardSession.adminWallet,
          username: matched.username,
          guardName: matched.name || activeGuardSession.guardName,
          role: matchedRole,
          stealthAddress: matched.stealthAddress || activeGuardSession.stealthAddress
        });
      }
    } else if (gList.length > 0 || lList.length > 0 || Number(snap.company.totalGuards || 0) === 0) {
      // Akun benar-benar dinonaktifkan oleh Admin di Blockchain
      if (typeof guardLogout === 'function') guardLogout();
      else logoutPimpinanAccount();
      showToast(t('guard_deactivated_title'), t('guard_deactivated_msg'), "warning");
    }
  }
  return true;
}

function applyTodayTapsV5(comp, taps, todayKey) {
  if (!comp || !Array.isArray(taps)) return 0;
  if (!comp.guardDailyRecords) comp.guardDailyRecords = {};
  const nfcByHash = new Map((comp.nfcs || []).map(n => [toBytes32(n.hash), n]));
  const guardByTag20 = new Map((comp.guards || []).map(g => [toBytes32(g.username).slice(0, 42).toLowerCase(), g]));
  const exactNoteMap = new Map();
  const latestNoteMap = new Map();
  for (const h of (comp.allHistoryLogs || [])) {
    if (h?.dateKey !== todayKey || !h?.nfcHash || !h?.note) continue;
    const hBytes = toBytes32(h.nfcHash);
    const stKey = `${hBytes}|${h.status || ""}`;
    const exKey = `${stKey}|${h.time || ""}`;
    if (!exactNoteMap.has(exKey)) exactNoteMap.set(exKey, h.note);
    if (!latestNoteMap.has(stKey)) latestNoteMap.set(stKey, h.note);
  }
  const tappedTodaySet = new Set();
  let count = 0;
  for (const st of taps) {
    const nH = String(st.nfcHash || "").toLowerCase();
    const nfc = nfcByHash.get(nH);
    if (!nfc || !Number(st.lastTapTime)) continue;
    tappedTodaySet.add(nH);
    const tapParts = getCompanyLocalParts(comp, new Date(Number(st.lastTapTime) * 1000));
    const mg = guardByTag20.get(String(st.lastGuardTag || "").toLowerCase());
    const status = st.isPhysicallyTapped ? "TAPPED" : "UNTAPPED";
    const stKey = `${nH}|${status}`;
    const logNote = exactNoteMap.get(`${stKey}|${tapParts.timeStr}`) || latestNoteMap.get(stKey) || "";
    const resolvedNote = logNote || (st.isPhysicallyTapped ? (nfc.defaultTapNote || "-") : t('untapped_onchain_note'));
    const rec = {
      status,
      guardName: mg ? `${mg.name} (${mg.username})` : t('verified_onchain_label'),
      time: tapParts.timeStr,
      dateKey: todayKey,
      shift: formatShiftLabel(comp, st.shiftIndex),
      note: resolvedNote
    };
    nfc.dailyRecords[todayKey] = rec;
    if (mg) comp.guardDailyRecords[guardDailyKey(mg.username, nfc.hash, todayKey)] = rec;
    count++;
  }
  for (const nfc of (comp.nfcs || [])) {
    if (!tappedTodaySet.has(toBytes32(nfc.hash))) delete nfc.dailyRecords[todayKey];
  }
  return count;
}

async function recoverCompanyHierarchyFromChain(comp, readContract, silent = false) {
  const adminAddr = comp?.adminWallet;
  if (!adminAddr || adminAddr === ethers.ZeroAddress) return;
  const runner = readContract?.runner || browserProvider || await ensureWorkingRpcProvider(false);
  if (!silent) showToast(t('rec_loading_title'), t('rec_loading_msg'), "info");

  const snapV5 = await fetchCompanySnapshotV5(runner, adminAddr);
  if (snapV5?.company?.isRegistered) {
    applyCompanySnapshotV5(comp, snapV5);
    if (!silent) {
      saveStateToStorage();
      if (isViewVisible('viewAdmin') && typeof initAdminPanel === 'function') initAdminPanel();
      showToast(t('rec_ok_title'), t('rec_ok_msg', { zones: comp.zones.length, posts: comp.posts.length, nfcs: comp.nfcs.length, guards: comp.guards.length }), "success");
    }
    return;
  }
  if (!silent) showToast(t('rec_fail_title'), t('rec_fail_msg'), "error");
}

async function fetchExplorerContractLogs(readContract, topic0, topic1, options = {}) {
  if (!topic0) return null;
  const addr = SHIDOGUARD_CONTRACT_ADDRESS;
  const startFromBlock = Math.max(0, Number(options?.fromBlock || 0));
  const maxWindows = Math.max(1, Number(options?.maxWindows || 1));
  const customIndexer = String(options?.customIndexerUrl || "").trim();

  // Jalur Prioritas 0 (Indexer Platform: Cloudflare Worker + D1 untuk seluruh perusahaan)
  const effectiveIndexer = customIndexer || getEffectiveIndexerUrl(null);
  if (effectiveIndexer && /^https?:\/\//i.test(effectiveIndexer)) {
    try {
      const parsedIdx = [];
      const IDX_LIMIT = 2000;
      const IDX_MAX_PAGES = 250; // Kapasitas hingga 500.000 baris log (10+ tahun) via keyset cursor
      let cursor = "";
      let pageOk = false;

      const parseNumField = (v) => {
        if (typeof v === "number") return Number.isFinite(v) ? v : 0;
        const s = String(v || "").trim();
        if (!s) return 0;
        return /^0x/i.test(s) ? parseInt(s, 16) : Number(s);
      };

      for (let pg = 0; pg < IDX_MAX_PAGES; pg++) {
        const idxParams = new URLSearchParams({
          address: addr,
          fromBlock: String(startFromBlock),
          toBlock: "latest",
          topic0: String(topic0),
          limit: String(IDX_LIMIT)
        });
        if (topic1) idxParams.set("topic1", String(topic1));
        if (cursor) idxParams.set("cursor", cursor);

        const sep = effectiveIndexer.includes("?") ? "&" : "?";
        const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
        const timer = ctrl ? setTimeout(() => ctrl.abort(), 12000) : null;
        let resp;
        try {
          resp = await fetch(`${effectiveIndexer}${sep}${idxParams.toString()}`, ctrl ? { signal: ctrl.signal } : undefined);
        } finally {
          if (timer) clearTimeout(timer);
        }
        if (!resp.ok) {
          pageOk = false;
          break;
        }
        const json = await resp.json();
        const rows = Array.isArray(json?.result) ? json.result : (Array.isArray(json?.logs) ? json.logs : null);
        if (!Array.isArray(rows)) {
          pageOk = false;
          break;
        }
        pageOk = true;
        for (const raw of rows) {
          try {
            const cleanTopics = (raw.topics || []).filter(Boolean);
            const parsed = readContract.interface.parseLog({ topics: cleanTopics, data: raw.data || "0x" });
            if (!parsed) continue;
            parsedIdx.push({
              args: parsed.args,
              blockNumber: parseNumField(raw.blockNumber),
              transactionHash: raw.transactionHash || "",
              logIndex: parseNumField(raw.logIndex)
            });
          } catch (_) {}
        }
        if (json?.hasMore && typeof json?.nextCursor === "string" && json.nextCursor && json.nextCursor !== cursor) {
          cursor = json.nextCursor;
        } else {
          break;
        }
      }
      if (pageOk) return parsedIdx;
    } catch (_) {}
  }

  for (const baseUrl of SHIDO_EXPLORER_API_URLS) {
    try {
      const allParsed = [];
      const PAGE_SIZE = 1000;
      const MAX_PAGES = 10;
      let windowFromBlock = startFromBlock;

      for (let win = 0; win < maxWindows; win++) {
        let winRowsTotal = 0;
        let maxBlockInWindow = windowFromBlock;
        let hitLastPageShort = false;

        for (let page = 1; page <= MAX_PAGES; page++) {
          const params = new URLSearchParams({
            module: "logs",
            action: "getLogs",
            address: addr,
            fromBlock: String(windowFromBlock),
            toBlock: "latest",
            topic0: String(topic0),
            page: String(page),
            offset: String(PAGE_SIZE)
          });
          if (topic1) {
            params.set("topic0_1_opr", "and");
            params.set("topic1", String(topic1));
          }
          const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
          const timer = ctrl ? setTimeout(() => ctrl.abort(), 7000) : null;
          let resp;
          try {
            resp = await fetch(`${baseUrl}?${params.toString()}`, ctrl ? { signal: ctrl.signal } : undefined);
          } finally {
            if (timer) clearTimeout(timer);
          }
          if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
          const json = await resp.json();
          if (!Array.isArray(json?.result)) {
            const apiMsg = String(json?.message || json?.result || "Invalid Explorer response");
            if (json?.status === "0" && /no records found|no logs found/i.test(apiMsg)) {
              hitLastPageShort = true;
              break;
            }
            throw new Error(apiMsg);
          }
          const rows = json.result;
          if (rows.length === 0) {
            hitLastPageShort = true;
            break;
          }
          winRowsTotal += rows.length;
          for (const raw of rows) {
            try {
              const blk = typeof raw.blockNumber === "string" ? parseInt(raw.blockNumber, 16) : Number(raw.blockNumber || 0);
              if (blk > maxBlockInWindow) maxBlockInWindow = blk;
              const cleanTopics = (raw.topics || []).filter(Boolean);
              const parsed = readContract.interface.parseLog({ topics: cleanTopics, data: raw.data || "0x" });
              if (!parsed) continue;
              allParsed.push({
                args: parsed.args,
                blockNumber: blk,
                transactionHash: raw.transactionHash || "",
                logIndex: typeof raw.logIndex === "string" ? parseInt(raw.logIndex, 16) : Number(raw.logIndex || 0)
              });
            } catch (_) {}
          }
          if (rows.length < PAGE_SIZE) {
            hitLastPageShort = true;
            break;
          }
        }
        // Jika jendela tidak penuh atau tidak ada kemajuan blok, selesai!
        if (hitLastPageShort || winRowsTotal < PAGE_SIZE * MAX_PAGES || maxBlockInWindow <= windowFromBlock) {
          break;
        }
        windowFromBlock = maxBlockInWindow + 1;
      }
      return allParsed;
    } catch (_) {}
  }
  return null;
}

function mergeChainEventLists(explorerEvents, rpcEvents) {
  const merged = new Map();
  const keyOf = e => {
    const tx = String(e?.transactionHash || "").toLowerCase();
    const idx = Number(e?.logIndex ?? e?.index ?? 0);
    if (tx) return `${tx}:${idx}`;
    const logId = e?.args?.logId;
    if (logId !== undefined && logId !== null) return `id:${String(logId)}`;
    return `blk:${Number(e?.blockNumber || 0)}:${idx}`;
  };
  for (const e of (explorerEvents || [])) merged.set(keyOf(e), e);
  for (const e of (rpcEvents || [])) merged.set(keyOf(e), e);
  return Array.from(merged.values()).sort(
    (a, b) => (Number(a.blockNumber || 0) - Number(b.blockNumber || 0)) || (Number(a.logIndex ?? a.index ?? 0) - Number(b.logIndex ?? b.index ?? 0))
  );
}

async function queryPatrolEventsSafe(readContract, filter, curBlock, options = {}) {
  // Shido EVM RPC membatasi eth_getLogs maks 2.000 blok per permintaan.
  // Optimasi Hemat RPC:
  // 1) Jika arsip lokal punya kursor `fromBlock` dan selisih <= 1.900 blok, cukup 1 panggilan RPC delta!
  // 2) Jika selisih lebih besar atau tarik arsip 10 tahun, pakai Indexer/Explorer mulai dari `fromBlock` (bukan 0!) + delta RPC terbaru.
  const fromBlockCursor = Math.max(0, Number(options?.fromBlock || 0));
  const fullBackfill = Boolean(options?.fullBackfill);
  const customIndexerUrl = String(options?.customIndexerUrl || "").trim();

  if (!fullBackfill && fromBlockCursor > 0 && typeof curBlock === "number") {
    if (curBlock < fromBlockCursor) return [];
    if ((curBlock - fromBlockCursor) <= 1900) {
      try {
        return await readContract.queryFilter(filter, fromBlockCursor, "latest");
      } catch (_) {}
    }
  }

  let topic0 = "", topic1 = "";
  try {
    const tf = typeof filter?.getTopicFilter === "function" ? await filter.getTopicFilter() : [];
    topic0 = Array.isArray(tf[0]) ? (tf[0][0] || "") : (tf[0] || "");
    topic1 = Array.isArray(tf[1]) ? (tf[1][0] || "") : (tf[1] || "");
  } catch (_) {}

  const rpcRecentPromise = (async () => {
    const windows = typeof curBlock === "number" ? [1950, 500] : [0];
    for (const span of windows) {
      try {
        const fromBlock = span > 0 ? Math.max(fromBlockCursor, curBlock - span) : fromBlockCursor;
        return await readContract.queryFilter(filter, fromBlock, "latest");
      } catch (_) {}
    }
    return [];
  })();

  const [explorerEvents, rpcRecentEvents] = await Promise.all([
    fetchExplorerContractLogs(readContract, topic0, topic1, {
      fromBlock: fullBackfill ? 0 : fromBlockCursor,
      maxWindows: fullBackfill ? 50 : 5,
      customIndexerUrl
    }).catch(() => null),
    rpcRecentPromise
  ]);

  if (Array.isArray(explorerEvents)) {
    return mergeChainEventLists(explorerEvents, rpcRecentEvents);
  }

  // Fallback jika Explorer API tidak terjangkau: paginasi mundur dalam potongan aman 1.950 blok
  if (typeof curBlock === "number" && curBlock > 1950) {
    const CHUNK = 1950;
    const EXTRA_CHUNKS = fullBackfill ? 40 : 12;
    const minStopBlock = fullBackfill ? 0 : fromBlockCursor;
    const ranges = [];
    for (let i = 1; i <= EXTRA_CHUNKS; i++) {
      const toB = Math.max(0, curBlock - i * CHUNK - 1);
      if (toB < minStopBlock || toB <= 0) break;
      const fromB = Math.max(minStopBlock, toB - CHUNK + 1);
      ranges.push([fromB, toB]);
      if (fromB <= minStopBlock) break;
    }
    if (ranges.length > 0) {
      const olderBatches = await runBatched(ranges, 4, ([fromB, toB]) =>
        readContract.queryFilter(filter, fromB, toB).catch(() => [])
      );
      return mergeChainEventLists(olderBatches.flat(), rpcRecentEvents);
    }
  }
  return rpcRecentEvents;
}

async function syncSingleCompanyDeep(comp, readContract, nowUnix, curBlock, headerAlreadyFresh = false, preloadedSnap = null, syncOptions = {}) {
  const adminAddr = comp.adminWallet;
  if (!adminAddr || adminAddr === ethers.ZeroAddress) return;
  const runner = readContract.runner || browserProvider || await ensureWorkingRpcProvider(false);

  if (!comp._archiveHydrated) {
    await loadCompanyArchiveFromIDB(comp);
  }

  // Jalur Ultra-Low RPC V6.0: Cukup 2 panggilan RPC (Snapshot + TodayTaps)
  const snapV5 = preloadedSnap || await fetchCompanySnapshotV5(runner, adminAddr);
  if (!snapV5?.company?.isRegistered) return;

  applyCompanySnapshotV5(comp, snapV5);
  const todayKey = getCompanyLocalParts(comp).dateKey;
  pruneStaleDailyRecords(comp, todayKey);
  if (!comp.guardDailyRecords) comp.guardDailyRecords = {};

  const fullBackfill = Boolean(syncOptions?.fullBackfill);
  const prevCursor = Number(comp.archiveLastBlock || 0);
  const startFromBlock = fullBackfill ? 0 : (prevCursor > 0 ? Math.max(0, prevCursor - 5) : 0);
  const evtOpts = {
    fromBlock: startFromBlock,
    fullBackfill,
    customIndexerUrl: getEffectiveIndexerUrl(comp)
  };

  const filter = readContract.filters.PatrolRecorded(adminAddr);
  const rotFilter = readContract.filters.GuardDutyRotated(adminAddr);
  const [todayTaps, events, rotEvents] = await Promise.all([
    readContract.getCompanyTodayTaps(adminAddr).catch(() => null),
    queryPatrolEventsSafe(readContract, filter, curBlock, evtOpts),
    queryPatrolEventsSafe(readContract, rotFilter, curBlock, evtOpts).catch(() => [])
  ]);

  const zoneByHash = new Map(comp.zones.map(z => [toBytes32(z.id), z]));
  const postByHash = new Map(comp.posts.map(p => [toBytes32(p.id), p]));
  const nfcByHash = new Map(comp.nfcs.map(n => [toBytes32(n.hash), n]));
  const guardByHash = new Map(comp.guards.map(g => [toBytes32(g.username), g]));

  const rotByGuard = new Map();
  (rotEvents || []).forEach(re => {
    const uH = String(re.args.usernameHash).toLowerCase();
    const arr = rotByGuard.get(uH) || [];
    arr.push({
      ts: Number(re.args.rotatedAt || 0),
      block: Number(re.blockNumber || 0),
      newDutyType: Number(re.args.newDutyType || 0)
    });
    rotByGuard.set(uH, arr);
  });
  rotByGuard.forEach(arr => arr.sort((a, b) => (a.block - b.block) || (a.ts - b.ts)));

  if (events.length > 0) {
    const merged = new Map();
    const makeDedup = e => `${e.dateKey}|${e.time}|${normalizeNfcUid(e.nfcHash || e.location)}|${e.guard}|${Number(e.tapIntent || 0)}`;
    for (const existing of (comp.allHistoryLogs || [])) {
      merged.set(makeDedup(existing), existing);
    }
    for (const evt of events) {
      const a = evt.args;
      const tapUnix = Number(a.actualTapTime);
      const eParts = getCompanyLocalParts(comp, new Date(tapUnix * 1000));
      const zH = String(a.zoneId).toLowerCase(), pH = String(a.postId).toLowerCase(), nH = String(a.recordedNfcHash).toLowerCase(), uH = String(a.usernameHash).toLowerCase();
      const isTap = Boolean(a.isPhysicallyTapped);
      const mZ = zoneByHash.get(zH), mP = postByHash.get(pH), mN = nfcByHash.get(nH), mG = guardByHash.get(uH);
      const tapIntent = Number(a.tapIntent || 0);
      const tagType = Number(mN?.tagType ?? 1);
      const isPosko = tagType === 2 ? (mN?.isPosko !== false) : false;

      let resolvedDuty = Number(mG?.dutyType || 1);
      const rots = rotByGuard.get(uH);
      if (rots?.length) {
        const evtBlk = Number(evt.blockNumber || 0);
        for (const r of rots) {
          if (r.block <= evtBlk || r.ts <= tapUnix) resolvedDuty = r.newDutyType;
        }
      }
      if (tapIntent === 2 || tapIntent === 3 || tagType === 2) resolvedDuty = 2;
      else if (tagType === 0) resolvedDuty = 1;
      else if (tapIntent === 1) resolvedDuty = tagType === 2 ? 2 : 1;

      const entry = {
        dateKey: eParts.dateKey, time: eParts.timeStr,
        shift: formatShiftLabel(comp, a.shiftIndex),
        guard: mG ? `${mG.name} (${mG.username})` : `Sekuriti (${uH.slice(0, 8)})`,
        dutyType: resolvedDuty,
        zoneId: mZ ? mZ.id : zH,
        postId: mP ? mP.id : pH,
        nfcHash: mN ? mN.hash : nH,
        tagType, isPosko,
        tapIntent,
        isRotation: tapIntent === 1,
        location: `${mZ ? mZ.name : 'Wilayah'} • ${mP ? mP.name : 'Pos'} • ${mN ? mN.name : 'Titik NFC Arsip'}`,
        status: isTap ? "TAPPED" : "UNTAPPED",
        syncInfo: Boolean(a.isOfflineSynced) ? "Antrean Offline (Batch)" : "Online Real-Time",
        note: resolvePatrolLogNote(a.note, isTap, tapIntent, mN)
      };
      merged.set(makeDedup(entry), entry);

      if (eParts.dateKey === todayKey && mG && mN) {
        comp.guardDailyRecords[guardDailyKey(mG.username, mN.hash, todayKey)] = {
          status: entry.status,
          guardName: entry.guard,
          time: entry.time,
          dateKey: todayKey,
          shift: entry.shift,
          note: entry.note
        };
      }
    }
    comp.allHistoryLogs = Array.from(merged.values()).sort((a, b) =>
      `${b.dateKey} ${b.time}`.localeCompare(`${a.dateKey} ${a.time}`)
    );
  }

  let maxSeenBlock = Number(comp.archiveLastBlock || 0);
  if (typeof curBlock === "number" && curBlock > maxSeenBlock) maxSeenBlock = curBlock;
  for (const evt of (events || [])) {
    const blk = Number(evt?.blockNumber || 0);
    if (blk > maxSeenBlock) maxSeenBlock = blk;
  }
  if (maxSeenBlock > 0) comp.archiveLastBlock = maxSeenBlock;

  // Terapkan TodayTaps SETELAH event log digabung agar catatan UNTAPPED/Posko langsung cocok dengan log on-chain
  if (Array.isArray(todayTaps)) {
    applyTodayTapsV5(comp, todayTaps, todayKey);
  }

  // Simpan seluruh riwayat (hingga 10 tahun+) ke IndexedDB lokal (0 gas fee, tidak membebani localStorage)
  await saveCompanyArchiveToIDB(comp);
  if (typeof updateAdminArchiveStatusUI === 'function') updateAdminArchiveStatusUI(comp);
}

async function initShidoRpcReader() {
  if (SHIDOGUARD_CONTRACT_ADDRESS === ethers.ZeroAddress) {
    if (connectedMetaMaskAddress) updateWalletNetworkDot('yellow', 'Kontrak belum diatur');
    return;
  }
  try {
    await ensureWorkingRpcProvider(false);
    await syncFromSmartContract(false);
    if (connectedMetaMaskAddress) refreshConnectedWalletNetworkStatus();
  } catch (_) {
    if (connectedMetaMaskAddress) updateWalletNetworkDot('red', 'RPC Shido Chain gagal terhubung');
  }
}

function updatePendingOwnerBanner() {
  const banner = $('pendingOwnerBanner');
  if (!banner) return;
  const isPending = Boolean(
    connectedMetaMaskAddress &&
    db.pendingOwnerWallet &&
    db.pendingOwnerWallet !== ethers.ZeroAddress &&
    connectedMetaMaskAddress.toLowerCase() === db.pendingOwnerWallet.toLowerCase()
  );
  banner.classList.toggle('hidden', !isPending);
}

async function syncFromSmartContract(notify = false, syncAll = false) {
  if (SHIDOGUARD_CONTRACT_ADDRESS === ethers.ZeroAddress) return;
  const adminVisible = isViewVisible('viewAdmin');
  const desiredTargetId =
    activeGuardSession?.compId ||
    (adminVisible ? db.activeAdminCompanyId : null) ||
    lockedTenant?.id ||
    null;
  const desiredDeep = Boolean(
    (activeGuardSession && activeGuardSession.compId === desiredTargetId) ||
    (adminVisible && db.activeAdminCompanyId === desiredTargetId)
  );
  const desiredSyncKey = desiredTargetId ? `${desiredTargetId}:${desiredDeep ? 'deep' : 'header'}` : null;
  if (activeSyncPromise) {
    if (!desiredSyncKey || activeSyncTargetId === desiredSyncKey) return activeSyncPromise;
    try { await activeSyncPromise; } catch (_) {}
  }

  activeSyncTargetId = desiredSyncKey;
  activeSyncPromise = (async () => {
    const prov = browserProvider || await ensureWorkingRpcProvider(false);
    await syncChainTimeAnchor(prov);
    const readContract = getContract(prov);

    try {
      const isOwnerView = isViewVisible('viewOwner');
      const isOwnerConnected = isConnectedPlatformOwner();
      const allowGlobalDirectory = Boolean(isOwnerConnected && (syncAll || isOwnerView));

      // Cache metadata platform 5 menit agar tidak membuang 3 RPC setiap kali sync
      try {
        const metaFresh = !notify && !allowGlobalDirectory && (Date.now() - platformMetaCachedAt) < PLATFORM_META_CACHE_TTL_MS && Boolean(db.ownerWallet);
        if (!metaFresh) {
          const [ownerAddr, pendingAddr, feeBps] = await Promise.all([
            readContract.platformOwner(),
            readContract.pendingPlatformOwner().catch(() => ethers.ZeroAddress),
            readContract.platformFeeBps()
          ]);
          if (ownerAddr && ownerAddr !== ethers.ZeroAddress) db.ownerWallet = ownerAddr;
          db.pendingOwnerWallet = pendingAddr && pendingAddr !== ethers.ZeroAddress ? pendingAddr : "";
          db.platformFeeBps = Number(feeBps);
          platformMetaCachedAt = Date.now();
        }

        if (isConnectedPlatformOwner() && (syncAll || isOwnerView)) {
          const [feeBal, totalFee, totalEscrow, regList] = await Promise.all([
            readContract.platformFeeBalance().catch(() => 0n),
            readContract.totalPlatformFeeEarned().catch(() => 0n),
            readContract.totalGasTanksEscrowed().catch(() => 0n),
            readContract.getRegisteredCompanies().catch(() => [])
          ]);
          db.platformFeeBalance = Number(ethers.formatEther(feeBal));
          db.totalPlatformRevenue = Number(ethers.formatEther(totalFee));
          db.totalGasTanksEscrowed = Number(ethers.formatEther(totalEscrow));

          const existingByWallet = new Set(Object.values(db.companies).map(c => c.adminWallet?.toLowerCase()));
          for (const addr of regList) {
            if (!existingByWallet.has(addr.toLowerCase())) {
              const key = `PT_${addr.slice(2, 8).toUpperCase()}`;
              db.companies[key] = createEmptyCompany(key, `Perusahaan ${addr.slice(0, 6)}`, addr);
              existingByWallet.add(addr.toLowerCase());
            }
          }
        }
      } catch (_) {}

      const nowUnix = Math.floor(getTrueActualDate().getTime() / 1000);
      const curBlock = timeEngine.lastBlockNumber ?? await prov.getBlockNumber().catch(() => null);
      const isAdminView = isViewVisible('viewAdmin');
      const targetId =
        activeGuardSession?.compId ||
        (isAdminView ? db.activeAdminCompanyId : null) ||
        lockedTenant?.id ||
        null;
      const isAuthedDeepTarget = Boolean(
        targetId && (
          (activeGuardSession && activeGuardSession.compId === targetId) ||
          (isAdminView && db.activeAdminCompanyId === targetId)
        )
      );
      activeSyncTargetId = targetId ? `${targetId}:${isAuthedDeepTarget ? 'deep' : 'header'}` : null;

      if (allowGlobalDirectory && isConnectedPlatformOwner()) {
        const allComps = Object.values(db.companies).filter(c => c.adminWallet && c.adminWallet !== ethers.ZeroAddress);
        const loadedSnaps = new Map();
        await runBatched(allComps, 5, async comp => {
          const { cData, snap } = await fetchCompanyHeaderCompat(prov, comp.adminWallet);
          if (snap?.company?.isRegistered) {
            applyCompanySnapshotV5(comp, snap);
            loadedSnaps.set(comp.id, snap);
          } else if (cData?.isRegistered) {
            applyCompanyHeaderFromChain(comp, cData);
          }
        });
        if (targetId && db.companies[targetId]) {
          await syncSingleCompanyDeep(db.companies[targetId], readContract, nowUnix, curBlock, true, loadedSnaps.get(targetId) || null);
        }
      } else if (targetId && db.companies[targetId]) {
        const targetComp = db.companies[targetId];
        if (isAuthedDeepTarget) {
          await syncSingleCompanyDeep(targetComp, readContract, nowUnix, curBlock, false);
        } else if (targetComp.adminWallet && targetComp.adminWallet !== ethers.ZeroAddress) {
          const { cData, snap } = await fetchCompanyHeaderCompat(prov, targetComp.adminWallet);
          if (snap?.company?.isRegistered) applyCompanySnapshotV5(targetComp, snap);
          else if (cData?.isRegistered) applyCompanyHeaderFromChain(targetComp, cData);
        }
        if (lockedTenant && (lockedTenant.id === targetId || lockedTenant.id === targetComp.id)) {
          const syncedComp = db.companies[lockedTenant.id] || targetComp;
          if (syncedComp) {
            saveLockedTenant({
              ...lockedTenant,
              id: syncedComp.id || lockedTenant.id,
              name: syncedComp.name || lockedTenant.name,
              headerBujpName: syncedComp.headerBujpName || lockedTenant.headerBujpName,
              headerBujpLogoUrl: syncedComp.headerBujpLogoUrl || lockedTenant.headerBujpLogoUrl,
              heroCompanyName: syncedComp.heroCompanyName || lockedTenant.heroCompanyName,
              heroCompanyLogoUrl: syncedComp.heroCompanyLogoUrl || lockedTenant.heroCompanyLogoUrl
            });
          }
        }
      }

      enforcePrivateDeviceIsolation();
      scheduleSaveState();
      if (typeof populateGuardCompanySelect === 'function') populateGuardCompanySelect();
      updatePendingOwnerBanner();
      applyBujpBrandingUI();
      if (notify) showToast(t('sync_done_title'), targetId ? t('sync_done_company') : t('sync_done_chain'), "info");
      if (isViewVisible('viewAdmin') && typeof initAdminPanel === 'function') initAdminPanel();
      if (IVG_PAGE === 'pimpinan' && typeof initPimpinanPanel === 'function') initPimpinanPanel();
      if (isViewVisible('viewOwner') && typeof renderOwnerPanel === 'function') renderOwnerPanel();
      if (activeGuardSession && activeGuardSession.role !== 'pimpinan' && typeof refreshGuardView === 'function') {
        if (typeof initGuardSelectors === 'function') initGuardSelectors();
        refreshGuardView();
      }
    } catch (err) {
      if (notify) showToast(t('sync_delayed_title'), t('sync_delayed_msg', { err: formatContractError(err).slice(0, 80) }), "warning");
    }
  })();

  try { return await activeSyncPromise; } finally { activeSyncPromise = null; activeSyncTargetId = null; }
}

// =========================================================================
// 7. ANTREAN OFFLINE & DIAGNOSTIK HP
// =========================================================================
window.addEventListener('online', () => {
  db.isOnline = true;
  processOfflineQueue();
  if (connectedMetaMaskAddress) refreshConnectedWalletNetworkStatus();
});
window.addEventListener('offline', () => {
  db.isOnline = false;
  updateNetworkUI();
  if (connectedMetaMaskAddress) updateWalletNetworkDot('red', t('wallet_net_offline'));
});
window.addEventListener('pagehide', flushPendingStateSave);
window.addEventListener('beforeunload', flushPendingStateSave);
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if ($('modalAppConfirm') && !$('modalAppConfirm').classList.contains('hidden')) return resolveAppConfirm(false);
  if ($('modalImportSyncCode') && !$('modalImportSyncCode').classList.contains('hidden')) return closeImportSyncModal();
  if ($('modalSmartSwitchDuty') && !$('modalSmartSwitchDuty').classList.contains('hidden') && typeof cancelSmartSwitchDuty === 'function') return cancelSmartSwitchDuty();
  if ($('modalEditZone') && !$('modalEditZone').classList.contains('hidden') && typeof closeEditZoneModal === 'function') return closeEditZoneModal();
  if ($('modalEditPost') && !$('modalEditPost').classList.contains('hidden') && typeof closeEditPostModal === 'function') return closeEditPostModal();
  if ($('modalEditNfcNote') && !$('modalEditNfcNote').classList.contains('hidden') && typeof closeEditNfcModal === 'function') return closeEditNfcModal();
  if ($('modalConnectWallet') && !$('modalConnectWallet').classList.contains('hidden')) return closeConnectWalletModal();
  if ($('modalTxHistory') && !$('modalTxHistory').classList.contains('hidden')) return closeTxHistoryModal();
});

function updateNetworkUI() {
  const badge = $('badgeNetStatus'), banner = $('offlineQueueBanner');
  if (!badge || !banner) return;
  badge.className = db.isOnline
    ? "inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 whitespace-nowrap"
    : "inline-flex items-center gap-1.5 text-xs font-semibold text-amber-400 whitespace-nowrap";
  badge.innerHTML = db.isOnline
    ? `<i class="fa-solid fa-signal"></i>${escapeHtml(t('net_online'))}`
    : `<i class="fa-solid fa-plane-slash"></i>${escapeHtml(t('net_offline'))}`;
  banner.classList.toggle('hidden', db.isOnline && db.offlineQueue.length === 0);
  if ($('lblOfflineCount')) $('lblOfflineCount').innerText = db.offlineQueue.length;
}

async function clearOfflineQueue() {
  if (!db.offlineQueue.length) return;
  const ok = await openAppConfirm(
    t('queue_clear_title'),
    t('queue_clear_msg', { count: db.offlineQueue.length }),
    t('queue_clear_ok')
  );
  if (!ok) return;
  db.offlineQueue = []; saveStateToStorage(); updateNetworkUI();
  showToast(t('queue_cleared_title'), t('queue_cleared_msg'), "info");
}

function buildSafeOfflineTapTimes(batch, minAllowedUnix = 0, nowUnix = 0, maxAgeSec = 172800) {
  let forcedNow = false;
  let prevTime = Math.max(0, Number(minAllowedUnix) || 0);
  const safeNow = Math.max(0, Number(nowUnix) || 0);
  const safeMaxAge = Math.max(0, Number(maxAgeSec) || 0);
  const effectiveMaxAge = safeMaxAge > 120 ? safeMaxAge - 60 : safeMaxAge;
  return (batch || []).map(item => {
    if (forcedNow) return 0;
    const t = Number(item?.unixTime) || 0;
    const expired = t > 0 && safeNow > t && (safeNow - t) > effectiveMaxAge;
    const future = t > 0 && safeNow > 0 && t > safeNow;
    if (t <= 0 || t < prevTime || expired || future) {
      forcedNow = true;
      return 0;
    }
    prevTime = t;
    return t;
  });
}

async function processOfflineQueue() {
  updateNetworkUI();
  if (isProcessingQueue || !db.isOnline || !db.offlineQueue.length || !activeGuardSession) return;
  isProcessingQueue = true;
  try {
    const comp = db.companies[activeGuardSession.compId];
    if (!comp?.adminWallet) return;
    const stealth = getGuardSignerFromSession(activeGuardSession);
    if (!stealth) return;

    let minAllowedUnix = 0;
    const nowUnix = Math.floor(getTrueActualDate().getTime() / 1000);
    const maxAgeSec = Number(comp.maxOfflineAgeSec || 172800);
    try {
      const prov = await ensureWorkingRpcProvider(false);
      const gOnChain = await fetchGuardRecordCompat(prov, comp.adminWallet, toBytes32(activeGuardSession.username));
      if (gOnChain?.lastVerifiedTapTime) minAllowedUnix = Number(gOnChain.lastVerifiedTapTime);
    } catch (_) {}

    const items = db.offlineQueue
      .filter(i => i.compId === activeGuardSession.compId && String(i.guardUser || "").toLowerCase() === activeGuardSession.username)
      .sort((a, b) => (a.unixTime || 0) - (b.unixTime || 0));

    const buildPayloadItem = (i, tapTime) => ({
      hwNfcHash: i.isTapped ? toBytes32(i.nfcHash) : ethers.ZeroHash,
      manNfcHash: toBytes32(i.manualHash || i.nfcHash),
      isPhysicallyTapped: Boolean(i.isTapped),
      reason: i.onChainReason !== undefined ? i.onChainReason : (i.isTapped ? "" : (i.record?.note || "")),
      tapTime,
      tapIntent: Number(i.tapIntent || 0)
    });

    let totalSynced = 0;
    let totalSkipped = 0;
    const syncTimeStr = getCompanyLocalParts(comp).timeStr;
    const markSynced = syncedList => {
      const doneIds = new Set(syncedList.map(b => b.queueId));
      syncedList.forEach(item => {
        const nfc = comp.nfcs.find(n => n.hash === item.nfcHash);
        if (nfc) nfc.dailyRecords[item.record.dateKey] = item.record;
        item.historyEntry.syncInfo = `Auto-Synced (Batch -> Online ${syncTimeStr})`;
        comp.allHistoryLogs.unshift(item.historyEntry);
      });
      db.offlineQueue = db.offlineQueue.filter(q => !doneIds.has(q.queueId));
      totalSynced += syncedList.length;
      saveStateToStorage(); updateNetworkUI();
      if (typeof refreshGuardView === 'function') refreshGuardView();
    };

    for (let s = 0; s < items.length; s += 50) {
      const batch = items.slice(s, s + 50);
      const safeTapTimes = buildSafeOfflineTapTimes(batch, minAllowedUnix, nowUnix, maxAgeSec);
      const batchItems = batch.map((i, idx) => buildPayloadItem(i, safeTapTimes[idx]));
      const batchRes = await sendOnChainTxDetailed(
        "submitOfflineBatchPatrol",
        [comp.adminWallet, batchItems],
        "0", `Batch Sync ${batch.length} laporan patroli offline`, stealth
      );
      if (batchRes.txHash) {
        const lastUsed = safeTapTimes[safeTapTimes.length - 1];
        minAllowedUnix = lastUsed === 0 ? Math.floor(getTrueActualDate().getTime() / 1000) : Math.max(minAllowedUnix, lastUsed);
        markSynced(batch);
        continue;
      }
      if (batchRes.isNetworkError) {
        showToast(t('queue_delayed_title'), t('queue_delayed_msg', { count: db.offlineQueue.length }), "warning");
        break;
      }
      if (batch.length === 1) {
        db.offlineQueue = db.offlineQueue.filter(q => q.queueId !== batch[0].queueId);
        totalSkipped++;
        saveStateToStorage(); updateNetworkUI();
        continue;
      }
      // Jika batch ditolak oleh aturan Smart Contract, kirim satu per satu secara berurutan agar perubahan status (mis. check-in -> sub-tag) tetap terjaga aman
      let stoppedByNet = false;
      for (const singleItem of batch) {
        const curNow = Math.floor(getTrueActualDate().getTime() / 1000);
        const [singleTapTime] = buildSafeOfflineTapTimes([singleItem], minAllowedUnix, curNow, maxAgeSec);
        const singleRes = await sendOnChainTxDetailed(
          "submitOfflineBatchPatrol",
          [comp.adminWallet, [buildPayloadItem(singleItem, singleTapTime)]],
          "0", `Sync offline: ${singleItem.historyEntry?.location || formatNfcIdentifierLabel(singleItem.nfcHash)}`, stealth
        );
        if (singleRes.txHash) {
          minAllowedUnix = singleTapTime === 0 ? Math.floor(getTrueActualDate().getTime() / 1000) : Math.max(minAllowedUnix, singleTapTime);
          markSynced([singleItem]);
        } else if (singleRes.isNetworkError) {
          stoppedByNet = true;
          showToast(t('queue_delayed_title'), t('queue_delayed_msg', { count: db.offlineQueue.length }), "warning");
          break;
        } else {
          db.offlineQueue = db.offlineQueue.filter(q => q.queueId !== singleItem.queueId);
          totalSkipped++;
          saveStateToStorage(); updateNetworkUI();
        }
      }
      if (stoppedByNet) break;
    }
    if (totalSynced > 0) showToast(t('queue_ok_title'), t('queue_ok_msg', { count: totalSynced }), "success");
    if (totalSkipped > 0) showToast(t('queue_skipped_title'), t('queue_skipped_msg', { count: totalSkipped }), "warning");
  } finally { isProcessingQueue = false; updateNetworkUI(); }
}

async function runGuardDiagnostics() {
  if (!activeGuardSession) return;
  const comp = db.companies[activeGuardSession.compId];
  const guard = findActiveGuard(comp, activeGuardSession);
  if (!comp || !guard) return;
  showToast(t('diag_testing_title'), t('diag_testing_msg', { count: SHIDO_RPC_URLS.length }), "info");

  const results = await Promise.all(SHIDO_RPC_URLS.map(async (u, idx) => {
    const host = new URL(u).hostname;
    try {
      const { prov, blockNumber } = await probeRpcUrl(u, 4000);
      return { ok: true, idx, u, prov, line: `✅ ${host} (#${blockNumber})` };
    } catch (e) {
      return { ok: false, idx, u, prov: null, line: `❌ ${host}: ${(e.message || "Error").slice(0, 35)}` };
    }
  }));

  const report = results.map(r => r.line);
  const firstOk = results.find(r => r.ok);
  if (!firstOk) return showToast(t('diag_rpc_all_fail'), report.join("\n"), "error");

  activeRpcIndex = firstOk.idx; SHIDO_RPC_URL = firstOk.u; rpcReadProvider = firstOk.prov; lastRpcHealthyAt = Date.now();
  try {
    const stealth = getGuardSignerFromSession(activeGuardSession);
    if (!stealth) throw new Error(t('diag_bad_session'));
    const c = getContract(firstOk.prov);
    const [bal, uHash] = await Promise.all([firstOk.prov.getBalance(stealth.address), c.walletToUsernameHash(comp.adminWallet, stealth.address)]);
    report.push(t('diag_stealth_bal', { bal: Number(ethers.formatEther(bal)).toFixed(4) }));
    const linked = Boolean(uHash && uHash !== ethers.ZeroHash);
    report.push(linked ? t('diag_wallet_linked') : t('diag_wallet_unlinked'));
    if (linked) {
      const gData = await fetchGuardRecordCompat(firstOk.prov, comp.adminWallet, uHash);
      report.push(gData?.isActive ? t('diag_guard_active') : t('diag_guard_inactive'));
    }
  } catch (e) { report.push(t('diag_contract_err', { err: formatContractError(e).slice(0, 70) })); }
  showToast(t('diag_result_title'), report.join("\n"), "info");
}

// =========================================================================
// 8. NAVIGASI & METAMASK
// =========================================================================
const IVG_PAGE = (typeof document !== 'undefined' && document.documentElement?.dataset?.ivgPage) || 'spa';
const IVG_PAGE_ROUTES = {
  login: 'login.html',
  satpam: 'satpam.html',
  pimpinan: 'pimpinan.html',
  guard: 'login.html',
  register: 'register.html',
  admin: 'admin.html',
  owner: 'owner.html'
};

function logoutPimpinanAccount() {
  saveGuardSession(null);
  if (typeof stopClockTicker === 'function') stopClockTicker();
  if (!connectedMetaMaskAddress) db.activeAdminCompanyId = null;
  saveStateToStorage();
  navigateIvgPage('login');
}

function navigateIvgPage(pageKey, searchStr = '') {
  const target = IVG_PAGE_ROUTES[pageKey] || 'login.html';
  const curFile = (window.location.pathname.split('/').pop() || '').toLowerCase();
  if (curFile === target.toLowerCase() && (!searchStr || window.location.search === searchStr)) return false;
  flushPendingStateSave();
  window.location.replace(target + (searchStr || ''));
  return true;
}

function playViewEnterAnimation(el) {
  if (!el) return;
  el.classList.remove('ivg-view-enter');
  void el.offsetWidth;
  el.classList.add('ivg-view-enter');
}

function resolvePatrolLogNote(rawNote, isTap, tapIntent, nfc) {
  const clean = String(rawNote || "").trim();
  if (clean) return clean;
  if (!isTap) return "-";
  const intent = Number(tapIntent || 0);
  if (intent === 2) return t('guard_patrol_depart_note', { name: nfc?.name || "Posko" });
  if (intent === 3) return t('guard_patrol_return_note', { name: nfc?.name || "Posko" });
  return nfc?.defaultTapNote || "-";
}

function switchMode(mode) {
  try {
    if ((mode === 'admin' || mode === 'owner') && connectedMetaMaskAddress) {
      localStorage.setItem(LAST_VIEW_KEY, mode);
    } else if (mode === 'guard' || mode === 'register') {
      localStorage.removeItem(LAST_VIEW_KEY);
    }
  } catch (_) {}

  const dest = mode === 'guard'
    ? (activeGuardSession ? (activeGuardSession.role === 'pimpinan' ? 'pimpinan' : 'satpam') : 'login')
    : mode;
  if (dest !== IVG_PAGE) {
    navigateIvgPage(dest);
    return;
  }

  if (mode === 'guard') {
    if (typeof populateGuardCompanySelect === 'function') populateGuardCompanySelect();
    if (activeGuardSession) startClockTicker();
  } else {
    stopClockTicker();
  }
  if (mode === 'admin' && typeof initAdminPanel === 'function') initAdminPanel();
  if (mode === 'owner' && typeof renderOwnerPanel === 'function') renderOwnerPanel();
  applyBujpBrandingUI();
}

function setShortcutVisibility(isOwner) {
  const panel = $('navShortcutPanel');
  if (!panel) return;
  const show = Boolean(isOwner);
  panel.classList.toggle('hidden', !show);
  panel.classList.toggle('flex', show);
  if ($('btnShortcutOwner')) $('btnShortcutOwner').classList.toggle('hidden', !show);
}

function updateWalletNetworkDot(state = 'green', tooltip = '') {
  const wrap = $('walletNetworkIndicator');
  const dot = $('walletNetworkDot');
  const ping = $('walletNetworkPing');
  if (!wrap || !dot || !ping) return;
  if (!connectedMetaMaskAddress) {
    wrap.classList.add('hidden');
    wrap.classList.remove('inline-flex');
    return;
  }
  wrap.classList.remove('hidden');
  wrap.classList.add('inline-flex');
  if (state === 'red') {
    dot.className = 'relative inline-flex rounded-full h-3 w-3 bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.9)]';
    ping.className = 'animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75';
    wrap.title = tooltip || t('wallet_net_wrong');
  } else if (state === 'yellow') {
    dot.className = 'relative inline-flex rounded-full h-3 w-3 bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.9)]';
    ping.className = 'animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75';
    wrap.title = tooltip || t('wallet_net_checking');
  } else {
    dot.className = 'relative inline-flex rounded-full h-3 w-3 bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]';
    ping.className = 'animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75';
    wrap.title = tooltip || t('wallet_net_connected', { wallet: activeWalletLabel || 'Wallet' });
  }
  wrap.setAttribute('aria-label', wrap.title);
}

function isValidWalletConnectProjectId(pid) {
  return /^[a-f0-9]{32}$/i.test(String(pid || "").trim());
}

function getEffectiveWalletConnectProjectId() {
  const fromDefault = String(DEFAULT_WALLETCONNECT_PROJECT_ID || "").trim();
  return isValidWalletConnectProjectId(fromDefault) ? fromDefault : "";
}

function isMobileWalletDevice(ua) {
  const str = typeof ua === "string" ? ua : (typeof navigator !== "undefined" ? navigator.userAgent || "" : "");
  return /Android|iPhone|iPad|iPod|Mobile/i.test(str);
}

function detectInjectedWalletName(prov) {
  if (!prov || typeof prov !== "object") return "Browser Wallet";
  if (prov.isRabby) return "Rabby Wallet";
  if (prov.isOKExWallet || prov.isOkxWallet) return "OKX Wallet";
  if (prov.isBitKeep || prov.isBitget || prov.isBitgetWallet) return "Bitget Wallet";
  if (prov.isTrust || prov.isTrustWallet) return "Trust Wallet";
  if (prov.isCoinbaseWallet || prov.isWalletLink) return "Coinbase Wallet";
  if (prov.isSafePal) return "SafePal Wallet";
  if (prov.isTokenPocket) return "TokenPocket";
  if (prov.isBraveWallet) return "Brave Wallet";
  if (prov.isPhantom) return "Phantom";
  if (prov.isMetaMask) return "MetaMask";
  return "Browser Wallet";
}

function getAvailableInjectedWallets() {
  const list = [];
  const seenProviders = new Set();
  for (const item of discoveredEip6963Wallets.values()) {
    if (!item?.provider || seenProviders.has(item.provider)) continue;
    seenProviders.add(item.provider);
    list.push({
      id: item.id,
      name: item.name,
      rdns: item.rdns || "",
      icon: item.icon || "",
      provider: item.provider
    });
  }
  const winEth = typeof window !== "undefined" ? window.ethereum : null;
  if (winEth) {
    const candidates = Array.isArray(winEth.providers) && winEth.providers.length > 0 ? winEth.providers : [winEth];
    candidates.forEach((p, idx) => {
      if (!p || typeof p.request !== "function" || seenProviders.has(p)) return;
      seenProviders.add(p);
      const name = detectInjectedWalletName(p);
      list.push({
        id: `injected_${idx}_${name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
        name,
        rdns: "",
        icon: "",
        provider: p
      });
    });
  }
  return list;
}

function getActiveEthereumProvider() {
  if (activeEthereumProvider && typeof activeEthereumProvider.request === "function") return activeEthereumProvider;
  if (typeof window !== "undefined" && window.ethereum && typeof window.ethereum.request === "function") return window.ethereum;
  const first = getAvailableInjectedWallets()[0];
  return first ? first.provider : null;
}

function buildMobileWalletDeepLinks(rawUrl) {
  const fallbackUrl = typeof window !== "undefined" && window.location?.href ? window.location.href : "https://mysatpam.com";
  const fullUrl = String(rawUrl || fallbackUrl).trim();
  const stripped = fullUrl.replace(/^https?:\/\//i, "");
  const encodedFull = encodeURIComponent(fullUrl);
  const okxDeep = encodeURIComponent(`okx://wallet/dapp/url?dappUrl=${encodedFull}`);
  return [
    { id: "metamask_mobile", name: "MetaMask HP", badge: "MM", href: `https://metamask.app.link/dapp/${stripped}` },
    { id: "trust_wallet", name: "Trust Wallet", badge: "TW", href: `https://link.trustwallet.com/open_url?coin_id=60&url=${encodedFull}` },
    { id: "okx_wallet", name: "OKX Wallet", badge: "OKX", href: `https://www.okx.com/download?deeplink=${okxDeep}` },
    { id: "bitget_wallet", name: "Bitget Wallet", badge: "BG", href: `https://bkcode.vip?action=dapp&url=${encodedFull}` },
    { id: "coinbase_wallet", name: "Coinbase Wallet", badge: "CB", href: `https://go.cb-w.com/dapp?cb_url=${encodedFull}` }
  ];
}

function initEip6963Discovery() {
  if (typeof window === "undefined" || typeof window.addEventListener !== "function") return;
  window.addEventListener("eip6963:announceProvider", event => {
    const detail = event?.detail;
    if (!detail?.provider || typeof detail.provider.request !== "function") return;
    const info = detail.info || {};
    const key = String(info.rdns || info.uuid || info.name || `eip6963_${discoveredEip6963Wallets.size}`).trim();
    discoveredEip6963Wallets.set(key, {
      id: key,
      name: String(info.name || detectInjectedWalletName(detail.provider)).trim(),
      rdns: String(info.rdns || "").trim(),
      icon: typeof info.icon === "string" && /^data:image\/(png|svg\+xml|webp|jpeg);base64,/i.test(info.icon) ? info.icon : "",
      provider: detail.provider
    });
    if ($('modalConnectWallet') && !$('modalConnectWallet').classList.contains('hidden')) {
      renderWalletModalContent();
    }
  });
  try {
    window.dispatchEvent(new Event("eip6963:requestProvider"));
  } catch (_) {}
}
initEip6963Discovery();

function bindActiveProviderEvents(prov) {
  if (boundProviderRef && boundProviderRef !== prov && typeof boundProviderRef.removeListener === "function") {
    try {
      if (boundAccountsHandler) boundProviderRef.removeListener('accountsChanged', boundAccountsHandler);
      if (boundChainHandler) boundProviderRef.removeListener('chainChanged', boundChainHandler);
      if (boundDisconnectHandler) boundProviderRef.removeListener('disconnect', boundDisconnectHandler);
    } catch (_) {}
  }
  boundProviderRef = prov || null;
  if (!prov || typeof prov.on !== "function") return;

  boundAccountsHandler = accs => {
    if (!Array.isArray(accs) || !accs.length) {
      if (connectedMetaMaskAddress) disconnectMetaMask();
    } else if (
      localStorage.getItem(STORAGE_KEY + "_MM_DISCONNECTED") !== "1" &&
      String(accs[0]).toLowerCase() !== connectedMetaMaskAddress?.toLowerCase()
    ) {
      connectWithProvider(prov, { silent: false, isAutoRestore: true, label: activeWalletLabel, type: activeWalletType });
    }
  };
  boundChainHandler = cid => {
    if (!connectedMetaMaskAddress) return;
    const normCid = typeof cid === "number" ? `0x${cid.toString(16)}` : String(cid || "");
    const ok = normCid.toLowerCase() === SHIDO_CHAIN_ID_HEX.toLowerCase();
    updateWalletNetworkDot(ok ? 'green' : 'red', ok ? t('wallet_net_connected', { wallet: activeWalletLabel }) : t('wallet_net_wrong'));
  };
  boundDisconnectHandler = () => {
    if (connectedMetaMaskAddress && activeWalletType === "walletconnect") {
      disconnectMetaMask();
    }
  };
  try {
    prov.on('accountsChanged', boundAccountsHandler);
    prov.on('chainChanged', boundChainHandler);
    prov.on('disconnect', boundDisconnectHandler);
  } catch (_) {}
}

async function refreshConnectedWalletNetworkStatus() {
  if (!connectedMetaMaskAddress) {
    updateWalletNetworkDot('green');
    return;
  }
  if (!navigator.onLine) {
    updateWalletNetworkDot('red', t('wallet_net_offline'));
    return;
  }
  try {
    const activeProv = getActiveEthereumProvider();
    if (activeProv?.request) {
      const cid = await activeProv.request({ method: 'eth_chainId' });
      if (String(cid || '').toLowerCase() !== SHIDO_CHAIN_ID_HEX.toLowerCase()) {
        updateWalletNetworkDot('red', t('wallet_net_wrong'));
        return;
      }
    }
    if (lastRpcHealthyAt > 0 && (Date.now() - lastRpcHealthyAt) < RPC_HEALTH_TTL_MS * 3) {
      updateWalletNetworkDot('green', t('wallet_net_connected', { wallet: activeWalletLabel }));
    } else {
      updateWalletNetworkDot('yellow', t('wallet_net_syncing', { wallet: activeWalletLabel }));
    }
  } catch (_) {
    updateWalletNetworkDot('yellow', t('wallet_net_unknown'));
  }
}

function setMetaMaskHeaderUI(addr) {
  const btn = $('btnRealMetaMask');
  const icon = $('iconMetaMask');
  const lbl = $('lblMetaMaskShort');
  if (!btn) return;
  if (addr) {
    btn.className = 'px-2.5 py-1.5 bg-rose-500/20 hover:bg-rose-500/30 text-rose-400 border border-rose-500/30 rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer';
    btn.title = t('disconnect_wallet_title', { wallet: activeWalletLabel, addr });
    btn.setAttribute('aria-label', t('wallet_disconnect_aria'));
    if (icon) icon.className = 'fa-solid fa-power-off';
    if (lbl) {
      lbl.className = 'hidden sm:inline';
      lbl.innerText = `${t('disconnect_short')} (${addr.slice(0, 6)}...${addr.slice(-4)})`;
    }
    updateWalletNetworkDot('yellow', t('wallet_net_checking'));
  } else {
    btn.className = 'px-2.5 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-400 border border-amber-500/30 rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer';
    btn.title = t('connect_wallet_title');
    btn.setAttribute('aria-label', t('connect_wallet'));
    if (icon) icon.className = 'fa-solid fa-wallet';
    if (lbl) {
      lbl.className = 'hidden sm:inline';
      lbl.innerText = t('connect_wallet');
    }
    updateWalletNetworkDot('green');
  }
}

function ensureWalletModalDOM() {
  let modal = $('modalConnectWallet');
  if (modal) return modal;
  modal = document.createElement('div');
  modal.id = 'modalConnectWallet';
  modal.className = 'fixed inset-0 bg-slate-950/85 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 hidden';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-labelledby', 'lblConnectWalletTitle');
  modal.addEventListener('click', e => {
    if (e.target === modal) closeConnectWalletModal();
  });
  modal.innerHTML = `
    <div class="bg-shido-card border-t sm:border border-slate-700 rounded-t-3xl sm:rounded-2xl max-w-md w-full p-5 sm:p-6 space-y-5 shadow-2xl max-h-[88vh] overflow-y-auto">
      <div class="w-10 h-1 bg-slate-700 rounded-full mx-auto sm:hidden" aria-hidden="true"></div>
      <div class="flex items-start justify-between gap-3 border-b border-slate-800 pb-3.5">
        <div class="min-w-0">
          <h3 id="lblConnectWalletTitle" class="text-base font-bold text-white leading-tight" data-i18n="wc_modal_title">${escapeHtml(t('wc_modal_title'))}</h3>
          <p class="text-xs text-slate-400 mt-1" data-i18n="wc_modal_sub">${escapeHtml(t('wc_modal_sub'))}</p>
        </div>
        <button type="button" onclick="closeConnectWalletModal()" data-i18n-aria="wc_modal_close_aria" aria-label="${escapeAttr(t('wc_modal_close_aria'))}" class="min-w-[44px] min-h-[44px] -mr-2 -mt-1 rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800/80 transition cursor-pointer">
          <i class="fa-solid fa-xmark text-base"></i>
        </button>
      </div>
      <div id="walletModalBody" class="space-y-5"></div>
      <p class="text-[11px] text-slate-500 pt-2 border-t border-slate-800/80" data-i18n="wc_modal_footer">${escapeHtml(t('wc_modal_footer'))}</p>
    </div>
  `;
  document.body.appendChild(modal);
  return modal;
}

function buildWalletConnectQrLinks(wcUri) {
  const uri = String(wcUri || "").trim();
  if (!uri) return [];
  const encoded = encodeURIComponent(uri);
  return [
    { id: "wc_metamask", name: "MetaMask HP", badge: "MM", href: `https://metamask.app.link/wc?uri=${encoded}` },
    { id: "wc_trust", name: "Trust Wallet", badge: "TW", href: `https://link.trustwallet.com/wc?uri=${encoded}` }
  ];
}

function renderWalletModalContent() {
  const body = $('walletModalBody');
  if (!body) return;
  const injected = getAvailableInjectedWallets();
  const isMobile = isMobileWalletDevice();
  const wcPid = getEffectiveWalletConnectProjectId();
  const deepLinks = buildMobileWalletDeepLinks(typeof window !== "undefined" ? window.location.href : "");

  const detectedSection = injected.length > 0
    ? `<div class="space-y-2">
        <p class="text-xs font-semibold text-slate-300">${escapeHtml(t('wc_detected_title', { count: injected.length }))}</p>
        <div class="space-y-2">
          ${injected.map(w => {
            const avatar = w.icon
              ? `<img src="${escapeAttr(w.icon)}" alt="" class="w-8 h-8 rounded-lg object-contain bg-slate-900 p-1 shrink-0" referrerpolicy="no-referrer">`
              : `<span class="w-8 h-8 rounded-lg bg-slate-800 text-amber-300 font-bold text-xs flex items-center justify-center shrink-0">${escapeHtml(w.name.slice(0, 2).toUpperCase())}</span>`;
            return `<button type="button" data-wallet-id="${escapeAttr(w.id)}" onclick="connectDiscoveredWallet('${escapeAttr(w.id)}')" class="w-full min-h-[52px] px-3.5 py-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-700/80 hover:border-amber-400/50 rounded-xl flex items-center justify-between gap-3 text-left transition cursor-pointer">
              <div class="flex items-center gap-3 min-w-0">
                ${avatar}
                <div class="min-w-0">
                  <span class="block text-sm font-semibold text-white truncate">${escapeHtml(w.name)}</span>
                  <span class="block text-[11px] text-emerald-400 truncate">${escapeHtml(t(isMobile ? 'wc_ready_mobile' : 'wc_ready_desktop'))}</span>
                </div>
              </div>
              <i class="fa-solid fa-chevron-right text-xs text-slate-500 shrink-0"></i>
            </button>`;
          }).join('')}
        </div>
      </div>`
    : `<div class="p-3.5 rounded-xl bg-slate-900/70 border border-slate-800 text-xs text-slate-300 leading-relaxed">
        ${escapeHtml(t(isMobile ? 'wc_none_mobile' : 'wc_none_desktop'))}
      </div>`;

  const wcSection = wcPid
    ? `<div class="space-y-2">
        <p class="text-xs font-semibold text-slate-300">${escapeHtml(t('wc_scan_qr_heading'))}</p>
        <button type="button" id="btnWalletConnectTrigger" onclick="connectWithWalletConnect()" class="w-full min-h-[56px] px-3.5 py-3 bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 rounded-xl flex items-center justify-between gap-3 text-left transition cursor-pointer">
          <div class="flex items-center gap-3 min-w-0">
            <span class="w-9 h-9 rounded-lg bg-sky-500/20 text-sky-300 flex items-center justify-center shrink-0"><i class="fa-solid fa-qrcode text-base"></i></span>
            <div class="min-w-0">
              <span class="block text-sm font-bold text-white truncate">${escapeHtml(t('wc_scan_qr_btn'))}</span>
              <span class="block text-[11px] text-sky-300 truncate">${escapeHtml(t('wc_scan_qr_sub'))}</span>
            </div>
          </div>
          <i class="fa-solid fa-chevron-right text-xs text-sky-300 shrink-0"></i>
        </button>
      </div>`
    : "";

  const mobileLinksSection = `
    <div class="space-y-2.5">
      <div class="flex items-baseline justify-between gap-2">
        <p class="text-xs font-semibold text-slate-300">${escapeHtml(t('wc_open_app_heading'))}</p>
        <span class="text-[11px] text-slate-500">${escapeHtml(t('wc_no_qr_badge'))}</span>
      </div>
      <div class="grid grid-cols-2 gap-2">
        ${deepLinks.map(item => `
          <a href="${escapeAttr(item.href)}" target="_top" rel="noopener noreferrer" data-mobile-wallet="${escapeAttr(item.id)}" class="min-h-[44px] px-3 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-600 rounded-xl flex items-center gap-2.5 text-xs font-semibold text-slate-100 transition">
            <span class="w-7 h-7 rounded-lg bg-slate-800 text-amber-300 font-mono text-[10px] font-bold flex items-center justify-center shrink-0">${escapeHtml(item.badge)}</span>
            <span class="truncate">${escapeHtml(item.name)}</span>
          </a>
        `).join('')}
      </div>
      <button type="button" id="btnCopyMobileWalletUrl" onclick="copyCurrentPageUrlForMobileWallet()" class="w-full min-h-[44px] px-3.5 py-2 bg-slate-900/70 hover:bg-slate-800 border border-slate-800 rounded-xl text-xs font-semibold text-slate-300 hover:text-white flex items-center justify-center gap-2 transition cursor-pointer">
        <i class="fa-regular fa-copy"></i>
        <span>${escapeHtml(t('wc_copy_link_other'))}</span>
      </button>
    </div>`;

  body.innerHTML = isMobile
    ? `${detectedSection}${mobileLinksSection}${wcSection}`
    : `${wcSection}${detectedSection}${mobileLinksSection}`;
}

function renderWalletQrView(state, opts = {}) {
  const body = $('walletModalBody');
  if (!body) return;
  if (state === 'loading') {
    body.innerHTML = `
      <div class="space-y-4">
        <div class="flex flex-col items-center justify-center py-8 px-4 rounded-2xl bg-slate-900/80 border border-slate-800 text-center space-y-3">
          <div class="w-12 h-12 rounded-2xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-300">
            <i class="fa-solid fa-circle-notch fa-spin text-xl"></i>
          </div>
          <div>
            <p class="text-sm font-bold text-white">${escapeHtml(t('wc_qr_loading_title'))}</p>
            <p class="text-xs text-slate-400 mt-1">${escapeHtml(t('wc_qr_loading_sub'))}</p>
          </div>
        </div>
        <button type="button" onclick="cancelWalletConnectFlow()" class="w-full min-h-[44px] px-4 py-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-xl text-xs font-semibold text-slate-300 hover:text-white transition cursor-pointer">
          <i class="fa-solid fa-arrow-left mr-1.5"></i>${escapeHtml(t('wc_back_to_wallets'))}
        </button>
      </div>`;
    return;
  }

  if (state === 'error') {
    const errText = String(opts.message || t('wc_qr_err_default'));
    const detailText = String(opts.detail || "").trim();
    const host = typeof window !== "undefined" && window.location?.hostname ? window.location.hostname : "";
    const showDomainHint = Boolean(opts.domainHint && host);
    body.innerHTML = `
      <div class="space-y-4">
        <div class="p-4 rounded-2xl bg-rose-950/35 border border-rose-500/35 text-xs text-rose-200 leading-relaxed space-y-2">
          <p class="font-bold text-rose-300">${escapeHtml(t('wc_qr_err_heading'))}</p>
          <p>${escapeHtml(errText)}</p>
          ${showDomainHint ? `<div class="pt-1 flex items-center justify-between gap-2 bg-slate-950/60 border border-rose-500/25 rounded-lg px-2.5 py-2">
            <span class="font-mono text-[11px] text-amber-300 truncate">${escapeHtml(host)}</span>
            <button type="button" onclick="copyCurrentHostnameForReown()" class="shrink-0 px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-md text-[11px] font-semibold transition cursor-pointer">${escapeHtml(t('wc_copy_domain'))}</button>
          </div>` : ""}
          ${detailText ? `<p class="font-mono text-[10px] text-rose-300/80 break-all pt-0.5">${escapeHtml(t('wc_detail_prefix'))} ${escapeHtml(detailText.slice(0, 180))}</p>` : ""}
        </div>
        <div class="grid grid-cols-2 gap-2.5">
          <button type="button" onclick="cancelWalletConnectFlow()" class="min-h-[44px] px-3 py-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-xl text-xs font-semibold text-slate-300 hover:text-white transition cursor-pointer">
            <i class="fa-solid fa-arrow-left mr-1"></i>${escapeHtml(t('wc_btn_back'))}
          </button>
          <button type="button" onclick="connectWithWalletConnect()" class="min-h-[44px] px-3 py-2.5 bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 rounded-xl text-xs font-bold text-sky-200 transition cursor-pointer">
            <i class="fa-solid fa-rotate-right mr-1"></i>${escapeHtml(t('wc_btn_retry'))}
          </button>
        </div>
      </div>`;
    return;
  }

  const dataUrl = String(opts.dataUrl || "");
  const uri = String(opts.uri || "");
  const wcQuickLinks = buildWalletConnectQrLinks(uri);

  body.innerHTML = `
    <div id="walletQrPanel" class="space-y-4">
      <div class="flex flex-col items-center text-center space-y-3">
        ${dataUrl
          ? `<div class="p-3.5 bg-white rounded-2xl shadow-lg border border-slate-200 inline-flex items-center justify-center">
              <img id="walletQrImage" src="${escapeAttr(dataUrl)}" alt="WalletConnect QR Code" class="w-56 h-56 sm:w-60 sm:h-60 block select-none">
            </div>`
          : `<div class="p-4 rounded-2xl bg-slate-900 border border-slate-700 text-xs text-slate-300 max-w-xs">
              ${t('wc_qr_ready_fallback_html')}
            </div>`}
        <div class="space-y-1 max-w-xs">
          <p class="text-sm font-bold text-white">${escapeHtml(t('wc_qr_ready_title'))}</p>
          <p class="text-xs text-slate-400 leading-relaxed">${t('wc_qr_ready_hint_html')}</p>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-2">
        ${wcQuickLinks.map(item => `
          <a href="${escapeAttr(item.href)}" target="_top" rel="noopener noreferrer" class="min-h-[44px] px-3 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-600 rounded-xl flex items-center justify-center gap-2 text-xs font-semibold text-slate-100 transition">
            <span class="w-6 h-6 rounded-md bg-slate-800 text-amber-300 font-mono text-[10px] font-bold flex items-center justify-center shrink-0">${escapeHtml(item.badge)}</span>
            <span class="truncate">${escapeHtml(item.name)}</span>
          </a>
        `).join('')}
      </div>
      <div class="grid grid-cols-2 gap-2">
        <button type="button" id="btnCopyWcUri" onclick="copyWalletConnectUri()" class="min-h-[44px] px-3 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-xl text-xs font-semibold text-slate-200 flex items-center justify-center gap-1.5 transition cursor-pointer">
          <i class="fa-regular fa-copy"></i><span>${escapeHtml(t('wc_btn_copy_qr'))}</span>
        </button>
        <button type="button" onclick="cancelWalletConnectFlow()" class="min-h-[44px] px-3 py-2 bg-slate-900/70 hover:bg-slate-800 border border-slate-800 rounded-xl text-xs font-semibold text-slate-400 hover:text-white flex items-center justify-center gap-1.5 transition cursor-pointer">
          <i class="fa-solid fa-arrow-left"></i><span>${escapeHtml(t('wc_btn_back'))}</span>
        </button>
      </div>
    </div>`;
}

function openConnectWalletModal() {
  try { window.dispatchEvent(new Event("eip6963:requestProvider")); } catch (_) {}
  const modal = ensureWalletModalDOM();
  renderWalletModalContent();
  modal.classList.remove('hidden');
}

function closeConnectWalletModal() {
  walletConnectAttemptSeq++;
  activeWalletConnectUri = "";
  const modal = $('modalConnectWallet');
  if (modal) modal.classList.add('hidden');
}

function cancelWalletConnectFlow() {
  walletConnectAttemptSeq++;
  activeWalletConnectUri = "";
  renderWalletModalContent();
}

async function copyCurrentHostnameForReown() {
  const host = typeof window !== "undefined" && window.location?.origin ? window.location.origin : "";
  if (!host) return;
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(host);
      showToast(t('wc_toast_domain_copied'), t('wc_toast_domain_copied_msg', { host }), "success");
      return;
    }
  } catch (_) {}
  showToast(t('wc_toast_manual_copy'), t('wc_toast_domain_manual_msg', { host }), "info");
}

async function copyWalletConnectUri() {
  if (!activeWalletConnectUri) return;
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(activeWalletConnectUri);
      showToast(t('wc_toast_qr_copied'), t('wc_toast_qr_copied_msg'), "success");
      return;
    }
  } catch (_) {}
  showToast(t('wc_toast_copy_fail'), t('wc_toast_qr_copy_fail_msg'), "warning");
}

async function copyCurrentPageUrlForMobileWallet() {
  const url = typeof window !== "undefined" ? window.location.href : "";
  if (!url) return;
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(url);
      showToast(t('wc_toast_link_copied'), t('wc_toast_link_copied_msg'), "success");
      return;
    }
  } catch (_) {}
  showToast(t('wc_toast_manual_copy'), t('wc_toast_url_manual_msg', { url }), "info");
}

function createSafeWalletConnectStorage() {
  const PREFIX = "IVG_WC2_";
  const mem = new Map();
  let useLs = false;
  try {
    const probeKey = PREFIX + "__probe__";
    localStorage.setItem(probeKey, "1");
    localStorage.removeItem(probeKey);
    useLs = typeof localStorage.key === "function";
  } catch (_) {
    useLs = false;
  }
  const parseStored = raw => {
    if (raw === null || raw === undefined) return undefined;
    try { return JSON.parse(raw); } catch (_) { return raw; }
  };
  return {
    async getKeys() {
      if (!useLs) return Array.from(mem.keys());
      try {
        const keys = [];
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.startsWith(PREFIX)) keys.push(k.slice(PREFIX.length));
        }
        return keys;
      } catch (_) {
        useLs = false;
        return Array.from(mem.keys());
      }
    },
    async getEntries() {
      const keys = await this.getKeys();
      const out = [];
      for (const k of keys) {
        const v = await this.getItem(k);
        if (v !== undefined) out.push([k, v]);
      }
      return out;
    },
    async getItem(key) {
      const k = String(key);
      if (!useLs) return mem.has(k) ? parseStored(mem.get(k)) : undefined;
      try {
        return parseStored(localStorage.getItem(PREFIX + k));
      } catch (_) {
        useLs = false;
        return mem.has(k) ? parseStored(mem.get(k)) : undefined;
      }
    },
    async setItem(key, value) {
      const k = String(key);
      const serialized = typeof value === "string" ? value : JSON.stringify(value);
      mem.set(k, serialized);
      if (!useLs) return;
      try {
        localStorage.setItem(PREFIX + k, serialized);
      } catch (_) {
        useLs = false;
      }
    },
    async removeItem(key) {
      const k = String(key);
      mem.delete(k);
      if (!useLs) return;
      try {
        localStorage.removeItem(PREFIX + k);
      } catch (_) {
        useLs = false;
      }
    }
  };
}

const IVG_CORE_SCRIPT_BASE_URL = (() => {
  try {
    const cur = (typeof document !== "undefined" && document.currentScript?.src)
      || (typeof document !== "undefined" && Array.from(document.scripts || []).find(s => /ivanguard-core\.js/i.test(s.src || ""))?.src)
      || "";
    if (cur) return new URL("./", cur).href;
  } catch (_) {}
  return "./";
})();

function loadExternalScript(url) {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${url}"]`);
    if (existing && existing.dataset.loaded === "1") return resolve();
    if (existing) existing.remove();
    const s = document.createElement("script");
    s.src = url;
    s.async = true;
    try {
      const targetOrigin = new URL(url, window.location.href).origin;
      if (targetOrigin !== window.location.origin) s.crossOrigin = "anonymous";
    } catch (_) {}
    s.onload = () => { s.dataset.loaded = "1"; resolve(); };
    s.onerror = () => { s.remove(); reject(new Error(`Gagal memuat ${url}`)); };
    document.head.appendChild(s);
  });
}

async function loadWalletConnectProviderClass() {
  const pickGlobal = () => {
    const localBundle = typeof window !== "undefined" ? window.__IVG_WC_BUNDLE__ : null;
    const localCls = localBundle?.EthereumProvider || localBundle?.default?.EthereumProvider || localBundle?.default;
    if (localCls && typeof localCls.init === "function") return localCls;
    const ns = typeof window !== "undefined" ? window["@walletconnect/ethereum-provider"] : null;
    const cls = ns?.EthereumProvider || ns?.default?.EthereumProvider || ns?.default;
    return cls && typeof cls.init === "function" ? cls : null;
  };
  const already = pickGlobal();
  if (already) return already;
  if (typeof window !== "undefined") {
    try { if (typeof window.global === "undefined") window.global = window; } catch (_) {}
    try {
      if (!window.process || typeof window.process !== "object") window.process = { env: { NODE_ENV: "production" } };
      else if (!window.process.env || typeof window.process.env !== "object") window.process.env = { NODE_ENV: "production" };
    } catch (_) {}
  }
  if (!walletConnectModulePromise) {
    walletConnectModulePromise = (async () => {
      const bundleUrls = [
        `${IVG_CORE_SCRIPT_BASE_URL}ivanguard-wc.js?v=6.0`,
        "https://cdn.jsdelivr.net/npm/@walletconnect/ethereum-provider@2.17.3/dist/index.umd.js",
        "https://unpkg.com/@walletconnect/ethereum-provider@2.17.3/dist/index.umd.js"
      ];
      let lastErr = null;
      for (const url of bundleUrls) {
        try {
          await loadExternalScript(url);
          const cls = pickGlobal();
          if (cls) return cls;
        } catch (err) {
          lastErr = err;
        }
      }
      throw lastErr || new Error("Modul WalletConnect tidak tersedia");
    })().catch(err => {
      walletConnectModulePromise = null;
      throw err;
    });
  }
  return walletConnectModulePromise;
}

async function loadQrCodeGenerator() {
  const wrapGlobal = () => {
    const localGen = typeof window !== "undefined" ? window.__IVG_WC_BUNDLE__?.generateQrSvgDataUrl : null;
    if (typeof localGen === "function") {
      return { async toDataURL(text) { return localGen(String(text || "")); } };
    }
    const fn = typeof window !== "undefined" ? window.qrcode : null;
    if (typeof fn !== "function") return null;
    return {
      async toDataURL(text) {
        const qr = fn(0, "M");
        qr.addData(String(text || ""));
        qr.make();
        const svg = qr.createSvgTag({ cellSize: 5, margin: 2, scalable: true });
        return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
      }
    };
  };
  const already = wrapGlobal();
  if (already) return already;
  if (!qrCodeModulePromise) {
    qrCodeModulePromise = (async () => {
      const scriptUrls = [
        `${IVG_CORE_SCRIPT_BASE_URL}ivanguard-wc.js?v=6.0`,
        "https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js",
        "https://unpkg.com/qrcode-generator@1.4.4/qrcode.min.js"
      ];
      let lastErr = null;
      for (const url of scriptUrls) {
        try {
          await loadExternalScript(url);
          const wrapped = wrapGlobal();
          if (wrapped) return wrapped;
        } catch (err) {
          lastErr = err;
        }
      }
      throw lastErr || new Error("Generator QR Code tidak tersedia");
    })().catch(err => {
      qrCodeModulePromise = null;
      throw err;
    });
  }
  return qrCodeModulePromise;
}

async function initWalletConnectInstance(projectId) {
  if (walletConnectProviderInstance) return walletConnectProviderInstance;
  const EthereumProvider = await loadWalletConnectProviderClass();
  const rawOrigin = typeof window !== "undefined" && window.location?.origin ? window.location.origin : "";
  const originUrl = /^https?:\/\//i.test(rawOrigin) ? rawOrigin : "https://mysatpam.com";
  walletConnectProviderInstance = await EthereumProvider.init({
    projectId,
    chains: [SHIDO_CHAIN_ID_NUM],
    optionalChains: [SHIDO_CHAIN_ID_NUM],
    rpcMap: { [SHIDO_CHAIN_ID_NUM]: SHIDO_RPC_URLS[0] },
    showQrModal: false,
    storage: createSafeWalletConnectStorage(),
    metadata: {
      name: "MySatpam — IvanGuard Enterprise V6.0",
      description: "Sistem Patroli NFC Blockchain di Shido Network",
      url: originUrl,
      icons: []
    }
  });
  return walletConnectProviderInstance;
}

async function connectWithWalletConnect() {
  const projectId = getEffectiveWalletConnectProjectId();
  if (!projectId) {
    showToast(t('wc_toast_disabled_title'), t('wc_toast_disabled_msg'), "warning");
    return;
  }
  const attemptId = ++walletConnectAttemptSeq;
  activeWalletConnectUri = "";
  renderWalletQrView('loading');

  let uriTimeoutId = null;
  let relayerRef = null;
  let onRelayerError = null;
  const clearQrWatchers = () => {
    if (uriTimeoutId) { clearTimeout(uriTimeoutId); uriTimeoutId = null; }
    if (relayerRef && onRelayerError && typeof relayerRef.removeListener === "function") {
      try { relayerRef.removeListener('relayer_error', onRelayerError); } catch (_) {}
    }
    relayerRef = null;
    onRelayerError = null;
  };

  try {
    const wcProv = await initWalletConnectInstance(projectId);
    const qrLib = await loadQrCodeGenerator().catch(() => null);
    if (attemptId !== walletConnectAttemptSeq) return;

    let uriDisplayed = false;
    const onDisplayUri = async uri => {
      if (attemptId !== walletConnectAttemptSeq || !uri) return;
      uriDisplayed = true;
      clearQrWatchers();
      activeWalletConnectUri = String(uri);
      let dataUrl = "";
      if (qrLib && typeof qrLib.toDataURL === "function") {
        try {
          dataUrl = await qrLib.toDataURL(activeWalletConnectUri);
        } catch (_) {
          dataUrl = "";
        }
      }
      if (attemptId !== walletConnectAttemptSeq) return;
      renderWalletQrView('ready', { uri: activeWalletConnectUri, dataUrl });
    };

    if (typeof wcProv.on === "function") {
      wcProv.on('display_uri', onDisplayUri);
    }

    relayerRef = wcProv?.signer?.client?.core?.relayer || null;
    if (relayerRef && typeof relayerRef.on === "function") {
      onRelayerError = err => {
        if (attemptId !== walletConnectAttemptSeq || uriDisplayed) return;
        clearQrWatchers();
        const detail = String(err?.message || err || "Relayer error");
        const isDomain = /origin|unauthorized|domain|allowlist|403|3000/i.test(detail);
        renderWalletQrView('error', {
          message: isDomain ? t('wc_qr_err_relayer_domain') : t('wc_qr_err_relayer_net'),
          detail,
          domainHint: isDomain
        });
      };
      relayerRef.on('relayer_error', onRelayerError);
    }

    uriTimeoutId = setTimeout(() => {
      if (attemptId !== walletConnectAttemptSeq || uriDisplayed) return;
      clearQrWatchers();
      renderWalletQrView('error', {
        message: t('wc_qr_err_timeout'),
        detail: t('wc_qr_err_timeout_detail'),
        domainHint: true
      });
    }, 15000);

    try {
      if (wcProv.session && Array.isArray(wcProv.accounts) && wcProv.accounts.length > 0) {
        uriDisplayed = true;
        clearQrWatchers();
      } else if (typeof wcProv.connect === "function") {
        await wcProv.connect();
      } else {
        await wcProv.enable();
      }
    } finally {
      clearQrWatchers();
      if (typeof wcProv.removeListener === "function") {
        try { wcProv.removeListener('display_uri', onDisplayUri); } catch (_) {}
      }
    }

    if (attemptId !== walletConnectAttemptSeq) return;
    closeConnectWalletModal();
    await connectWithProvider(wcProv, {
      silent: false,
      isAutoRestore: false,
      label: t('wc_mobile_label'),
      type: "walletconnect",
      walletId: "walletconnect"
    });
  } catch (err) {
    clearQrWatchers();
    if (attemptId !== walletConnectAttemptSeq) return;
    const detail = String(err?.message || err?.reason || (typeof err === "string" ? err : "") || "Unknown error");
    if (/user rejected|modal closed|cancelled|canceled|proposal expired/i.test(detail)) {
      renderWalletQrView('error', { message: t('wc_qr_err_rejected'), detail });
    } else if (/origin|unauthorized|domain|allowlist|403|3000|invalid project/i.test(detail)) {
      renderWalletQrView('error', {
        message: t('wc_qr_err_domain_unallowed'),
        detail,
        domainHint: true
      });
    } else {
      renderWalletQrView('error', {
        message: t('wc_qr_err_failed'),
        detail,
        domainHint: /socket|relay|ws|network|connect/i.test(detail)
      });
    }
  }
}

async function connectDiscoveredWallet(walletId) {
  const target = getAvailableInjectedWallets().find(w => w.id === walletId);
  if (!target?.provider) {
    showToast(t('mm_toast_unavailable_title'), t('mm_toast_unavailable_msg'), "warning");
    return;
  }
  closeConnectWalletModal();
  await connectWithProvider(target.provider, {
    silent: false,
    isAutoRestore: false,
    label: target.name,
    type: "injected",
    walletId: target.id
  });
}

function openCompanyAdminPanel(compId, skipSync = false) {
  const comp = db.companies[compId];
  if (!comp) return;
  if (connectedMetaMaskAddress && !canAccessCompanyPanel(comp.adminWallet, connectedMetaMaskAddress, db.ownerWallet)) {
    return showToast(t('toast_access_denied'), t('mm_toast_other_admin'), "error");
  }
  db.activeAdminCompanyId = comp.id;
  db.activeAdminSelectedZoneId = comp.zones[0]?.id || null;
  db.activeAdminSelectedPostId = comp.posts.find(p => p.zoneId === db.activeAdminSelectedZoneId)?.id || null;
  saveStateToStorage();
  switchMode('admin');
  if (!skipSync && comp.adminWallet && IVG_PAGE === 'admin') syncFromSmartContract(false);
}

function toggleMetaMask() { connectedMetaMaskAddress ? disconnectMetaMask() : openConnectWalletModal(); }

async function disconnectMetaMask() {
  try { localStorage.setItem(STORAGE_KEY + "_MM_DISCONNECTED", "1"); } catch (_) {}
  try { localStorage.removeItem(LAST_VIEW_KEY); } catch (_) {}
  try { localStorage.removeItem(WALLET_LAST_ID_KEY); } catch (_) {}
  const prevProv = activeEthereumProvider;
  const prevType = activeWalletType;
  connectedMetaMaskAddress = browserProvider = browserSigner = null;
  activeEthereumProvider = null;
  activeWalletLabel = "Wallet";
  activeWalletType = "";
  bindActiveProviderEvents(null);
  headerBrandingUnlocked = false;
  syncHeaderBrandingLockUI();
  db.activeAdminCompanyId = null;
  enforcePrivateDeviceIsolation();
  saveStateToStorage();
  setMetaMaskHeaderUI(null);
  setShortcutVisibility(false);
  updatePendingOwnerBanner();
  if ($('selfRegWallet')) $('selfRegWallet').value = "";
  try {
    if (prevType === "walletconnect" && typeof prevProv?.disconnect === "function") {
      await prevProv.disconnect();
      walletConnectProviderInstance = null;
    } else if (prevProv?.request) {
      await prevProv.request({ method: 'wallet_revokePermissions', params: [{ eth_accounts: {} }] });
    }
  } catch (_) {}
  showToast(t('mm_toast_disconnected'), t('mm_toast_disconnected_msg'), "info");
  switchMode('guard');
}

async function connectWithProvider(provider, opts = {}) {
  const silent = Boolean(opts.silent);
  const isAutoRestore = Boolean(opts.isAutoRestore);
  const label = String(opts.label || detectInjectedWalletName(provider) || "Wallet");
  const type = String(opts.type || "injected");
  const walletId = String(opts.walletId || "");
  if (!provider || typeof provider.request !== "function") {
    if (!silent) openConnectWalletModal();
    return;
  }
  try {
    if (!silent && !isAutoRestore && type !== "walletconnect") {
      showToast(t('mm_toast_connecting', { label }), t('mm_toast_connecting_msg', { label }), "info");
    }
    browserProvider = new ethers.BrowserProvider(provider);
    let accounts = [];
    if (isAutoRestore) {
      accounts = await browserProvider.send('eth_accounts', []);
    } else if (type === "walletconnect") {
      accounts = Array.isArray(provider.accounts) && provider.accounts.length
        ? provider.accounts
        : await browserProvider.send('eth_accounts', []);
    } else {
      if (!silent && localStorage.getItem(STORAGE_KEY + "_MM_DISCONNECTED") === "1") {
        const prev = await browserProvider.send('eth_accounts', []).catch(() => []);
        if (prev?.length) {
          await provider.request({ method: 'wallet_requestPermissions', params: [{ eth_accounts: {} }] }).catch(() => {});
        }
      }
      accounts = await browserProvider.send('eth_requestAccounts', []);
    }
    if (!accounts?.length) {
      if (!silent) showToast(t('mm_toast_cancelled'), t('mm_toast_cancelled_msg', { label }), "warning");
      return;
    }
    if (!isAutoRestore) {
      try { localStorage.removeItem(STORAGE_KEY + "_MM_DISCONNECTED"); } catch (_) {}
    }
    activeEthereumProvider = provider;
    activeWalletLabel = label;
    activeWalletType = type;
    if (walletId) {
      try { localStorage.setItem(WALLET_LAST_ID_KEY, walletId); } catch (_) {}
    }
    bindActiveProviderEvents(provider);

    let switchedOk = true;
    try {
      const curCid = await provider.request({ method: 'eth_chainId' }).catch(() => "");
      if (String(curCid || "").toLowerCase() !== SHIDO_CHAIN_ID_HEX.toLowerCase()) {
        await provider.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: SHIDO_CHAIN_ID_HEX }] });
      }
    } catch (swErr) {
      if (swErr?.code === 4902 || /unrecognized chain|4902/i.test(String(swErr?.message || ""))) {
        try {
          await provider.request({
            method: 'wallet_addEthereumChain',
            params: [{ chainId: SHIDO_CHAIN_ID_HEX, chainName: 'Shido Network', nativeCurrency: { name: 'Shido', symbol: 'SHIDO', decimals: 18 }, rpcUrls: [SHIDO_RPC_URLS[0]], blockExplorerUrls: [SHIDO_EXPLORER_URL] }]
          });
        } catch (_) { switchedOk = false; }
      } else {
        switchedOk = false;
      }
    }

    browserSigner = await browserProvider.getSigner();
    connectedMetaMaskAddress = await browserSigner.getAddress();
    setMetaMaskHeaderUI(connectedMetaMaskAddress);
    updateWalletNetworkDot(switchedOk ? 'green' : 'red', switchedOk ? t('wallet_net_connected', { wallet: label }) : t('wallet_net_wrong'));
    if ($('selfRegWallet')) $('selfRegWallet').value = connectedMetaMaskAddress;
    if (silent) return;

    if (SHIDOGUARD_CONTRACT_ADDRESS === ethers.ZeroAddress) {
      switchMode('register');
      return showToast(t('mm_toast_connected'), t('mm_toast_deploy_contract'), "warning");
    }

    const contract = getContract(browserSigner);
    try {
      const [ownerAddr, pendingAddr, hdr] = await Promise.all([
        contract.platformOwner(),
        contract.pendingPlatformOwner().catch(() => ethers.ZeroAddress),
        fetchCompanyHeaderCompat(browserProvider || browserSigner, connectedMetaMaskAddress)
      ]);
      const cData = hdr.cData;
      const isOwner = Boolean(ownerAddr && ownerAddr.toLowerCase() === connectedMetaMaskAddress.toLowerCase());
      if (ownerAddr && ownerAddr !== ethers.ZeroAddress) db.ownerWallet = ownerAddr;
      db.pendingOwnerWallet = pendingAddr && pendingAddr !== ethers.ZeroAddress ? pendingAddr : "";
      platformMetaCachedAt = Date.now();
      updatePendingOwnerBanner();

      const preserveOwnerAdminTarget = Boolean(
        isOwner && IVG_PAGE === 'admin' && db.activeAdminCompanyId && db.companies[db.activeAdminCompanyId]
      );
      let matchedComp = null;
      if (cData?.isRegistered) {
        matchedComp = Object.values(db.companies).find(c => c.adminWallet?.toLowerCase() === connectedMetaMaskAddress.toLowerCase());
        if (!matchedComp) {
          const key = `PT_${connectedMetaMaskAddress.slice(2, 8).toUpperCase()}`;
          matchedComp = db.companies[key] = createEmptyCompany(key, cData.name || t('common_new_company'), connectedMetaMaskAddress);
        }
        matchedComp.adminWallet = connectedMetaMaskAddress;
        if (hdr.snap) applyCompanySnapshotV5(matchedComp, hdr.snap);
        else applyCompanyHeaderFromChain(matchedComp, cData);
        if (!preserveOwnerAdminTarget) db.activeAdminCompanyId = matchedComp.id;
      } else if (!preserveOwnerAdminTarget) {
        db.activeAdminCompanyId = null;
      }
      if (!isOwner) enforcePrivateDeviceIsolation();
      saveStateToStorage();
      setShortcutVisibility(isOwner);

      if (isOwner) {
        if (IVG_PAGE === 'admin' && db.activeAdminCompanyId && db.companies[db.activeAdminCompanyId]) {
          openCompanyAdminPanel(db.activeAdminCompanyId, true);
          await syncFromSmartContract(false);
        } else {
          if (matchedComp) db.activeAdminCompanyId = matchedComp.id;
          switchMode('owner');
          if (IVG_PAGE === 'owner') {
            await syncFromSmartContract(false, true);
            if (!isAutoRestore) showToast(t('mm_toast_owner_detected'), matchedComp ? t('mm_toast_owner_both') : t('mm_toast_owner_welcome'), "success");
          }
        }
      } else if (matchedComp) {
        openCompanyAdminPanel(matchedComp.id, true);
        if (IVG_PAGE === 'admin') {
          if (!isAutoRestore) showToast(t('mm_toast_admin_verified'), t('mm_toast_admin_welcome', { name: matchedComp.name }), "success");
          await syncFromSmartContract(false);
        }
      } else {
        switchMode('register');
        if (IVG_PAGE === 'register') {
          if (!isAutoRestore) showToast(t('mm_toast_connected'), t('mm_toast_register_hint'), "info");
        }
      }
    } catch (_) {
      const cachedIsOwner = Boolean(db.ownerWallet && connectedMetaMaskAddress && db.ownerWallet.toLowerCase() === connectedMetaMaskAddress.toLowerCase());
      const cachedComp = Object.values(db.companies).find(c => c.adminWallet?.toLowerCase() === connectedMetaMaskAddress.toLowerCase());
      setShortcutVisibility(cachedIsOwner);
      if (IVG_PAGE === 'owner' && cachedIsOwner) {
        if (typeof renderOwnerPanel === 'function') renderOwnerPanel();
      } else if (IVG_PAGE === 'admin' && (cachedComp || (cachedIsOwner && db.activeAdminCompanyId && db.companies[db.activeAdminCompanyId]))) {
        openCompanyAdminPanel((cachedComp && !cachedIsOwner) ? cachedComp.id : (db.activeAdminCompanyId || cachedComp.id), true);
      } else {
        switchMode('register');
      }
      showToast(t('mm_toast_connected'), t('mm_toast_contract_read_fail'), "warning");
    }
  } catch (_) {
    if (!silent) showToast(t('mm_toast_connect_fail', { label }), t('mm_toast_unlock_wallet', { label }), "warning");
  }
}

async function submitSelfServiceCompany() {
  const rawId = $('selfRegId').value.trim().toUpperCase().replace(/\s+/g, '_');
  const name = $('selfRegName').value.trim();
  const shiftMode = Number($('selfRegShiftMode').value);
  const dep = Math.max(0, parseFloat($('selfRegDeposit').value) || 0);
  const tzOffset = getLocalTzOffsetInt8();
  if (!rawId || !name) return showToast(t('reg_err_incomplete'), t('reg_err_incomplete_msg'), "warning");
  if (utf8ByteLength(name) > 128) return showToast(t('reg_err_name_long'), t('reg_err_name_long_msg'), "warning");

  const activeProv = getActiveEthereumProvider();
  if (!browserSigner && activeProv) await connectWithProvider(activeProv, { silent: true });
  if (!browserSigner || !connectedMetaMaskAddress) {
    openConnectWalletModal();
    return showToast(t('reg_err_wallet'), t('reg_err_wallet_msg'), "error");
  }

  const contract = getContract(browserSigner);
  const { cData: existing } = await fetchCompanyHeaderCompat(browserProvider || browserSigner, connectedMetaMaskAddress);
  const alreadyOnChain = Boolean(existing?.isRegistered);

  if (!alreadyOnChain) {
    const txHash = await trySendOnChainTx(
      "registerCompanyWithWallet",
      [name, shiftMode, 360, shiftMode === 2 ? 1020 : 840, 1320, tzOffset],
      String(dep), t('reg_tx_summary', { name })
    );
    if (!txHash) return;
  }

  const comp = createEmptyCompany(rawId, name, connectedMetaMaskAddress);
  if (alreadyOnChain) applyCompanyHeaderFromChain(comp, existing);
  else {
    const fee = dep * (db.platformFeeBps / 10000);
    comp.gasTank = Math.max(0, dep - fee);
    comp.shiftRule = { mode: shiftMode, shift1Start: "06:00", shift2Start: shiftMode === 2 ? "17:00" : "14:00", shift3Start: "22:00", timezoneOffset: tzOffset };
  }
  db.companies[rawId] = comp;
  db.activeAdminCompanyId = rawId;
  enforcePrivateDeviceIsolation();
  saveStateToStorage();

  setShortcutVisibility(isConnectedPlatformOwner());
  if (alreadyOnChain) await recoverCompanyHierarchyFromChain(comp, contract, false);
  openCompanyAdminPanel(rawId, true);
  if (typeof switchAdminTab === 'function') switchAdminTab('hierarchy');
  showToast(t('reg_success_title'), t('reg_success_msg', { name: comp.name }), "success");
}


// Shared NFC Role & Guard Scope Helpers
function guardDailyKey(username, nfcHash, dateKey) {
  return `${String(username || "").trim().toLowerCase()}:${normalizeNfcUid(nfcHash)}:${dateKey}`;
}

const isMasterTagType = tagType => Number(tagType) === 1 || Number(tagType) === 2;
const isPoskoTag = nfc => Boolean(nfc) && Number(nfc.tagType) === 2 && nfc.isPosko !== false;
function getNfcRole(nfc) {
  const t = Number(nfc?.tagType ?? 1);
  if (t === 0) return 'SUB';
  if (t === 2) return nfc?.isPosko === false ? 'PATROL_POINT' : 'PATROL_POSKO';
  return 'POST_MASTER';
}
function formatTagTypeLabel(tagType, isPosko = true) {
  const tt = Number(tagType ?? 1);
  if (tt === 2) return t(isPosko === false ? 'tag_type_patrol_pt' : 'tag_type_posko');
  return t(tt === 1 ? 'tag_type_master' : 'tag_type_sub');
}
const formatNfcRoleLabel = nfc => formatTagTypeLabel(nfc?.tagType, nfc?.isPosko);
const formatDutyTypeLabel = dutyType => t(Number(dutyType) === 2 ? 'duty_type_patrol' : (Number(dutyType) === 1 ? 'duty_type_static' : 'duty_type_none'));

function getGuardScopeSummary(comp, guard) {
  const dutyType = Number(guard.dutyType || 0);
  const since = guard.dutyUpdatedAt ? t('scope_since', { date: getCompanyLocalParts(comp, new Date(Number(guard.dutyUpdatedAt) * 1000)).dateKey }) : "";
  if (dutyType === 2) {
    const zName = comp.zones.find(z => z.id === guard.currentZoneId)?.name || t('scope_cross_post');
    return t('scope_patrol_fmt', { zone: zName, since });
  }
  if (dutyType === 1 && guard.currentPostId) {
    const pName = comp.posts.find(p => p.id === guard.currentPostId)?.name || "-";
    const zName = comp.zones.find(z => z.id === guard.currentZoneId)?.name || "-";
    return t('scope_static_fmt', { post: pName, zone: zName, since });
  }
  return t('scope_none');
}

// Shared Tx History & Company Sync Code Modals
function openTxHistoryModal() {
  $('txHistoryListContainer').innerHTML = txLogHistory.length === 0
    ? `<div class="p-4 text-center text-slate-400">${escapeHtml(t('tx_empty'))}</div>`
    : txLogHistory.map(item => {
      const hashHtml = /^0x[0-9a-fA-F]{64}$/.test(item.txHash)
        ? `<a href="${SHIDO_EXPLORER_URL}/tx/${item.txHash}" target="_blank" rel="noopener noreferrer" class="font-mono text-[10px] text-emerald-400 underline">${item.txHash.slice(0, 12)}... ↗</a>`
        : `<span class="font-mono text-[10px] text-sky-400">${escapeHtml(String(item.txHash).slice(0, 12))}...</span>`;
      return `<div class="p-3 rounded-xl bg-slate-900 border border-slate-800 flex justify-between items-center gap-2"><div><span class="font-mono font-bold text-emerald-400">${escapeHtml(item.method)}()</span><p class="text-slate-200">${escapeHtml(item.detail)}</p><span class="text-[10px] text-slate-400 font-mono">${escapeHtml(item.time)} • ${escapeHtml(item.mode)}</span></div>${hashHtml}</div>`;
    }).join('');
  $('modalTxHistory').classList.remove('hidden');
}
function closeTxHistoryModal() { $('modalTxHistory').classList.add('hidden'); }

function exportCompanySyncCode() {
  const comp = db.companies[db.activeAdminCompanyId];
  if (!comp) return showToast(t('common_failed'), t('sync_copy_no_comp'), "error");
  const payload = {
    ...comp, allHistoryLogs: [], guardDailyRecords: {},
    nfcs: comp.nfcs.map(n => ({ ...n, dailyRecords: {} })),
    guards: comp.guards.map(({ username, name, dutyType, currentZoneId, currentPostId, dutyUpdatedAt, stealthAddress }) => ({ username, name, dutyType: Number(dutyType || 0), currentZoneId: currentZoneId || "", currentPostId: currentPostId || "", dutyUpdatedAt: Number(dutyUpdatedAt || 0), stealthAddress: stealthAddress || "" })),
    leaders: (comp.leaders || []).map(({ username, name, dutyUpdatedAt, stealthAddress }) => ({ username, name, role: "pimpinan", dutyUpdatedAt: Number(dutyUpdatedAt || 0), stealthAddress: stealthAddress || "" }))
  };
  copyToClipboard(`SHIDOGUARD_SYNC::${utf8ToBase64(JSON.stringify(payload))}`);
  showToast(t('sync_copy_ok'), t('sync_copy_ok_msg'), "success");
}

function importCompanySyncCode() {
  const inp = $('inputImportSyncCode');
  if (inp) inp.value = '';
  $('modalImportSyncCode')?.classList.remove('hidden');
  setTimeout(() => inp?.focus(), 40);
}

function submitImportSyncModal() {
  const code = String($('inputImportSyncCode')?.value || '').trim();
  if (!code) return showToast(t('sync_empty_title'), t('sync_empty_msg'), "warning");
  if (applyImportedCompanySyncCode(code)) closeImportSyncModal();
}

function applyImportedCompanySyncCode(rawCode) {
  const code = String(rawCode || '').trim();
  if (!code.startsWith("SHIDOGUARD_SYNC::")) {
    showToast(t('sync_invalid_title'), t('sync_invalid_msg'), "error");
    return false;
  }
  try {
    const comp = JSON.parse(base64ToUtf8(code.replace("SHIDOGUARD_SYNC::", "").trim()));
    if (!comp?.id) {
      showToast(t('sync_fail_title'), t('sync_fail_incomplete'), "error");
      return false;
    }
    comp.guardDailyRecords = comp.guardDailyRecords || {};
    comp.allHistoryLogs = Array.isArray(comp.allHistoryLogs) ? comp.allHistoryLogs : [];
    comp.zones = Array.isArray(comp.zones) ? comp.zones : [];
    comp.posts = Array.isArray(comp.posts) ? comp.posts : [];
    comp.shiftRule = normalizeShiftRule(comp.shiftRule);
    comp.bujpName = typeof comp.bujpName === 'string' ? comp.bujpName.trim() : "";
    comp.bujpLogoUrl = normalizeLogoUrl(comp.bujpLogoUrl);
    comp.headerBujpName = typeof comp.headerBujpName === 'string' && comp.headerBujpName.trim() ? comp.headerBujpName.trim() : comp.bujpName;
    comp.headerBujpLogoUrl = normalizeLogoUrl(comp.headerBujpLogoUrl) || comp.bujpLogoUrl;
    comp.heroCompanyName = typeof comp.heroCompanyName === 'string' ? comp.heroCompanyName.trim() : "";
    comp.heroCompanyLogoUrl = normalizeLogoUrl(comp.heroCompanyLogoUrl);
    delete comp.bujpLogoDataUrl;
    comp.tapTargets = normalizeTapTargets(comp.tapTargets);
    comp.nfcs = (comp.nfcs || []).map(n => {
      const tt = Number.isFinite(Number(n.tagType)) ? Number(n.tagType) : (n.isMasterTag ? 1 : 0);
      return { ...n, tagType: tt, isPosko: tt === 2 ? n.isPosko !== false : false, dailyRecords: n.dailyRecords || {} };
    });
    comp.guards = (comp.guards || []).map(g => ({
      ...g,
      username: String(g.username || "").trim().toLowerCase(),
      name: String(g.name || "").trim(),
      role: "guard",
      dutyType: Number(g.dutyType || 0),
      currentZoneId: g.currentZoneId || "",
      currentPostId: g.currentPostId || "",
      dutyUpdatedAt: Number(g.dutyUpdatedAt || 0),
      stealthAddress: g.stealthAddress || ""
    }));
    comp.leaders = (comp.leaders || []).map(l => ({
      username: String(l.username || "").trim().toLowerCase(),
      name: String(l.name || "").trim(),
      role: "pimpinan",
      dutyUpdatedAt: Number(l.dutyUpdatedAt || 0),
      stealthAddress: l.stealthAddress || ""
    }));
    db.companies[comp.id] = comp;
    if (comp.adminWallet && EVM_ADDR_RE.test(comp.adminWallet)) {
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
    enforcePrivateDeviceIsolation();
    saveStateToStorage();
    if (typeof populateGuardCompanySelect === 'function') populateGuardCompanySelect();
    applyBujpBrandingUI(comp);
    if ($('guardLoginCompInput')) $('guardLoginCompInput').value = comp.id;
    showToast(t('sync_loaded_title'), t('sync_loaded_msg', { name: getCompanyDisplayName(comp) }), "success");
    return true;
  } catch (_) {
    showToast(t('sync_fail_title'), t('sync_fail_corrupt'), "error");
    return false;
  }
}


// =========================================================================
// 12. BOOTSTRAP & SESSION RESTORE
// =========================================================================
async function restoreMetaMaskSessionOnLoad() {
  if (localStorage.getItem(STORAGE_KEY + "_MM_DISCONNECTED") === "1") return false;
  const lastWalletId = (() => {
    try { return String(localStorage.getItem(WALLET_LAST_ID_KEY) || "").trim(); } catch (_) { return ""; }
  })();

  if (lastWalletId === "walletconnect") {
    const wcPid = getEffectiveWalletConnectProjectId();
    if (wcPid) {
      try {
        const wcProv = await initWalletConnectInstance(wcPid);
        if (Array.isArray(wcProv.accounts) && wcProv.accounts.length > 0) {
          await connectWithProvider(wcProv, {
            silent: false,
            isAutoRestore: true,
            label: "Wallet HP (WalletConnect)",
            type: "walletconnect",
            walletId: "walletconnect"
          });
          return true;
        }
      } catch (_) {}
    }
  }

  const wallets = getAvailableInjectedWallets();
  const preferred = (lastWalletId && wallets.find(w => w.id === lastWalletId)) || wallets[0];
  const prov = preferred?.provider || (typeof window !== "undefined" ? window.ethereum : null);
  if (!prov || typeof prov.request !== "function") return false;
  try {
    const accs = await prov.request({ method: 'eth_accounts' });
    if (accs?.length) {
      await connectWithProvider(prov, {
        silent: false,
        isAutoRestore: true,
        label: preferred?.name || detectInjectedWalletName(prov),
        type: "injected",
        walletId: preferred?.id || lastWalletId
      });
      return true;
    }
  } catch (_) {}
  return false;
}

function restoreGuardSessionOnLoad() {
  const saved = loadGuardSession();
  if (!saved) return null;
  const savedAdmin = String(saved.adminWallet || "").trim().toLowerCase();
  let comp =
    db.companies[saved.compId] ||
    (savedAdmin ? Object.values(db.companies).find(c => String(c.adminWallet || "").trim().toLowerCase() === savedAdmin) : null) ||
    (lockedTenant?.id ? db.companies[lockedTenant.id] : null);

  // Jika cache localStorage kosong/terpotong tapi sesi satpam masih valid, buat kerangka PT sementara agar tidak auto-logout sebelum sync on-chain selesai
  if (!comp && (saved.compId || lockedTenant?.id)) {
    const compId = lockedTenant?.id || saved.compId;
    const adminW = saved.adminWallet || lockedTenant?.adminWallet || "";
    comp = createEmptyCompany(compId, lockedTenant?.name || compId, adminW);
    db.companies[compId] = comp;
  }
  if (!comp) return null;

  // Pastikan compId di sesi selalu sinkron dengan ID perusahaan kanonik (termasuk setelah ?pt=... atau rename saat sync)
  const syncedSession = {
    ...saved,
    compId: comp.id,
    adminWallet: comp.adminWallet || saved.adminWallet
  };
  if (!findActiveAccount(comp, syncedSession)) {
    if (syncedSession.role === "pimpinan") {
      if (!Array.isArray(comp.leaders)) comp.leaders = [];
      comp.leaders.push({
        username: syncedSession.username,
        name: syncedSession.guardName || syncedSession.username,
        role: "pimpinan",
        dutyUpdatedAt: 0,
        stealthAddress: syncedSession.stealthAddress || ""
      });
    } else {
      comp.guards.push({
        username: syncedSession.username,
        name: syncedSession.guardName || syncedSession.username,
        role: "guard",
        dutyType: 0,
        currentZoneId: "",
        currentPostId: "",
        dutyUpdatedAt: 0,
        stealthAddress: syncedSession.stealthAddress || ""
      });
    }
  }
  saveGuardSession(syncedSession);
  return syncedSession;
}

async function bootIvanGuardApp() {
  if (typeof initThemeAndI18nUI === 'function') initThemeAndI18nUI();
  // 1. Muat sesi satpam lebih dulu agar pemindahan ID tenant ikut memigrasikan sesi aktif
  activeGuardSession = loadGuardSession();

  // 2. Cek Link Portal Khusus Perusahaan (?pt=KODE&w=0x...) atau kunci portal tersimpan
  const urlTenant = parsePrivatePortalParams(window.location.search);
  if (urlTenant) {
    saveLockedTenant(urlTenant);
  } else {
    lockedTenant = loadLockedTenant();
  }
  if (lockedTenant) {
    ensureLockedTenantCompanyInDb(lockedTenant);
  }

  // 3. Pulihkan sesi satpam secara tangguh (tahan refresh, cache penuh, perubahan comp.id & case username)
  activeGuardSession = restoreGuardSessionOnLoad();

  // === MULTI-PAGE MODE (login.html / satpam.html / register.html / admin.html / owner.html) ===
  if (IVG_PAGE === 'pimpinan') {
    if (!activeGuardSession || activeGuardSession.role !== 'pimpinan') {
      navigateIvgPage(activeGuardSession ? 'satpam' : 'login', window.location.search);
      return;
    }
    db.activeAdminCompanyId = activeGuardSession.compId;
    enforcePrivateDeviceIsolation();
    saveStateToStorage();
    initContractBannerUI();
    updateNetworkUI();
    const pComp = db.companies[activeGuardSession.compId];
    if (pComp) {
      await loadCompanyArchiveFromIDB(pComp);
      if (typeof initPimpinanPanel === 'function') initPimpinanPanel();
    }
    applyBujpBrandingUI();
    initShidoRpcReader();
    return;
  }

  if (IVG_PAGE === 'satpam') {
    if (!activeGuardSession) {
      navigateIvgPage('login', window.location.search);
      return;
    }
    if (activeGuardSession.role === 'pimpinan') {
      navigateIvgPage('pimpinan', window.location.search);
      return;
    }
    enforcePrivateDeviceIsolation();
    saveStateToStorage();
    initContractBannerUI();
    updateNetworkUI();
    applyBujpBrandingUI();
    startClockTicker();
    if (typeof initGuardSelectors === 'function') initGuardSelectors();
    if (typeof refreshGuardView === 'function') refreshGuardView();
    initShidoRpcReader();
    return;
  }

  if (IVG_PAGE === 'login') {
    if (activeGuardSession) {
      navigateIvgPage(activeGuardSession.role === 'pimpinan' ? 'pimpinan' : 'satpam', window.location.search);
      return;
    }
    enforcePrivateDeviceIsolation();
    saveStateToStorage();
    initContractBannerUI();
    if (typeof populateGuardCompanySelect === 'function') populateGuardCompanySelect();
    updateNetworkUI();
    applyBujpBrandingUI();
    const restoredMM = await restoreMetaMaskSessionOnLoad();
    if (!restoredMM) initShidoRpcReader();
    return;
  }

  if (IVG_PAGE === 'admin') {
    initContractBannerUI();
    updateNetworkUI();
    if (db.activeAdminCompanyId && db.companies[db.activeAdminCompanyId]) {
      await loadCompanyArchiveFromIDB(db.companies[db.activeAdminCompanyId]);
      if (typeof initAdminPanel === 'function') initAdminPanel();
    }
    applyBujpBrandingUI();
    const restoredMM = await restoreMetaMaskSessionOnLoad();
    if (!restoredMM) {
      try { localStorage.removeItem(LAST_VIEW_KEY); } catch (_) {}
      enforcePrivateDeviceIsolation();
      saveStateToStorage();
      navigateIvgPage('login');
    }
    return;
  }

  if (IVG_PAGE === 'owner') {
    initContractBannerUI();
    updateNetworkUI();
    if (typeof renderOwnerPanel === 'function') renderOwnerPanel();
    applyBujpBrandingUI();
    const restoredMM = await restoreMetaMaskSessionOnLoad();
    if (!restoredMM) {
      try { localStorage.removeItem(LAST_VIEW_KEY); } catch (_) {}
      enforcePrivateDeviceIsolation();
      saveStateToStorage();
      navigateIvgPage('login');
    }
    return;
  }

  if (IVG_PAGE === 'register') {
    enforcePrivateDeviceIsolation();
    saveStateToStorage();
    initContractBannerUI();
    updateNetworkUI();
    applyBujpBrandingUI();
    const restoredMM = await restoreMetaMaskSessionOnLoad();
    if (!restoredMM) initShidoRpcReader();
    return;
  }

  navigateIvgPage(activeGuardSession ? (activeGuardSession.role === 'pimpinan' ? 'pimpinan' : 'satpam') : 'login', window.location.search);
}
