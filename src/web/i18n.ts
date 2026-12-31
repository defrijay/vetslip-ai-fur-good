export type Lang = "en" | "ms";

const EN = {
  disclaimerStrip: "PetFinder.my AI Fur Good prototype. Simulated only.",
  offlineStrip: "Offline. Your draft stays on this device. Payments pause until online.",
  navAppeals: "Appeals",
  navNewAppeal: "New appeal",
  navReview: "Review",
  tourBarLabel: "Tour: Step {n} of 4",
  tourExpand: "Open guide",
  tourCollapse: "Hide guide",
  tourReset: "Reset demo",
  tourFreshNote: "You can also upload your own photos below.",
  tourStep1Title: "1. New appeal",
  tourStep1Desc: "Load a stray dog photo (CC0) and publish an itemised bill.",
  tourStep1Btn: "Load sample appeal",
  tourStep2Title: "2. Reused photo",
  tourStep2Desc: "Check a cropped, brighter copy of Oyen's photo with a WhatsApp caption.",
  tourStep2Btn: "Run copy check",
  tourStep3Title: "3. Cover a line",
  tourStep3Desc: "Open Oyen's bill and stamp the FVRCP vaccine line (RM 45).",
  tourStep3Btn: "Open Oyen's bill",
  tourStep4Title: "4. Post proof",
  tourStep4Desc: "Attach a sample clinic receipt and a second photo of Oyen.",
  tourStep4Btn: "Open proof form",
  appealsHeading: "Active clinic bills",
  appealsLead: "Pick one item to cover. All payments here are simulated.",
  emptyAppeals: "No appeals yet. Start with a sample or add a bill.",
  statusPublished: "Open",
  statusPartlyCovered: "Partly covered",
  statusFullyCovered: "Fully covered",
  statusProofSubmitted: "Proof posted",
  statusClosed: "Closed",
  statusFlagged: "Needs review",
  statusDisputed: "In review",
  statusExpired: "Expired",
  remainingLabel: "Remaining",
  remainingShort: "{amount} left",
  coveredShort: "Covered",
  openLinesCount: "{n} open item(s)",
  viewBillBtn: "Open {name}'s bill",
  backToListings: "All appeals",
  indexNoteNoMatch: "Index check: no copy found in VetSlip's current list.*",
  indexNoteDisclaimer: "*Checks only images already in this index. Passing does not prove a bill is genuine.",
  billHeading: "Bill items",
  coverShortBtn: "Cover {amount}",
  coverItemAria: "Cover {item}, {amount}",
  coveredStampLabel: "COVERED (SIM)",
  coveredBy: "By {name}",
  allCoveredNote: "All items are covered. Watch for clinic proof below.",
  rescuerSectionTitle: "Rescuer section",
  rescuerSectionHint: "Already paid at the clinic? Add the receipt and a new photo here.",
  postProofBtn: "Post proof update",
  shareAppealBtn: "Copy appeal link",
  linkCopied: "Link copied for WhatsApp.",
  evidenceHeading: "Timeline",
  proofSectionHeading: "Clinic proof",
  proofCoversLabel: "Covers paid items:",
  receiptPhotoLabel: "Clinic receipt (demo)",
  afterCarePhotoLabel: "After-care photo",
  payoutClinic: "Simulated payout: clinic invoice direct",
  payoutShelter: "Simulated payout: registered shelter account",
  coverSheetTitle: "Cover this item",
  amountDue: "Amount",
  donorNameLabel: "Your name (optional, shown on stamp)",
  donorNamePlaceholder: "Anonymous",
  paymentMethodLabel: "Payment method (simulated)",
  duitnowOption: "DuitNow QR (est. fee RM 0.00*)",
  fpxOption: "FPX bank (est. fee RM 1.00*)",
  feeFootnote: "*Reference Malaysian NGO gateway fees. No real money moves here.",
  lineAlreadyCoveredErr: "Another donor just covered this item. The bill is refreshed.",
  cancelBtn: "Cancel",
  receiptTitle: "Donor copy",
  receiptSubTag: "SIMULATED PAYMENT, NOT A TAX RECEIPT",
  receiptNextStep: "When the clinic slip and after-care photo arrive, they appear on the same bill.",
  shareReceiptBtn: "Share receipt",
  copyWhatsappBtn: "Copy WhatsApp message",
  downloadPngBtn: "Download PNG copy",
  backToBillBtn: "Back to {name}'s bill",
  segBarHint: "Tap any open segment to cover that item.",
  createHeading: "New rescue bill",
  createCopyTag: "Rescuer copy (draft saved on device)",
  uploadZoneTitle: "Tap to add a pet photo",
  uploadZoneSub: "JPEG, PNG, or WebP. GPS metadata removed on this phone.",
  uploadReplaceBtn: "Change photo",
  petNameLabel: "Pet name",
  speciesLabel: "Species",
  speciesCat: "Cat",
  speciesDog: "Dog",
  speciesOther: "Other",
  locationLabel: "Area (city / state)",
  billLinesLabel: "Bill items (RM)",
  presetDeworm: "+ Deworming RM 25",
  presetVaccine: "+ FVRCP RM 45",
  presetNeuter: "+ Neutering RM 150",
  presetWound: "+ Wound care RM 60",
  addCustomLine: "+ Add custom item",
  totalRequested: "Total bill",
  livePreviewTitle: "Live slip preview",
  livePreviewEmpty: "Your bill slip updates as you add items.",
  payoutTargetLabel: "Payout target (simulated)",
  checkPhotoBtn: "Add photo to continue",
  checkingLocal: "Removing GPS tags and checking photo index...",
  checkClearTitle: "No close copy found",
  checkClearBody: "Compared against {n} earlier photo(s) in this index.",
  checkMatchTitle: "A similar photo is already in this list",
  checkMatchPlain:
    "This photo looks close to appeal {id}. If it is your own rescue photo edited or re-saved, add a short note so a moderator can review it.",
  checkMatchYourUpload: "Your upload",
  checkMatchIndexed: "Earlier ({id})",
  techDetailsToggle: "Technical details",
  techStageHashExact: "Exact file match (SHA-256)",
  techStagePerceptual: "Perceptual hash match (stage 1)",
  techStageEmbedding: "Visual model match (stage 2)",
  checkMatchNoteLabel: "Note for moderator",
  checkMatchNotePlaceholder: "Example: brightened copy of my own rescue photo.",
  publishAppealBtn: "Publish bill, {amount}",
  submitForReviewBtn: "Send with note for review",
  replacePhotoBtn: "Use a different photo",
  compareSideBtn: "Side-by-side",
  compareSliderBtn: "Slider",
  proofHeading: "Post clinic proof",
  proofCopyTag: "Rescuer copy",
  proofReceiptField: "1. Clinic receipt photo",
  proofReceiptSub: "Checked for reuse against earlier receipts.",
  proofAfterCareField: "2. After-care photo (optional)",
  proofAfterCareSub: "Shows donors how the animal is recovering.",
  proofClinicNoteField: "Short clinic note (optional)",
  proofPublishBtn: "Publish clinic proof",
  proofReceiptMatchWarn: "A similar receipt appears in appeal {id}. A moderator can review it.",
  proofReceiptClear: "No matching receipt found in this index.",
  reviewHeading: "Moderator view (demo)",
  reviewLead: "Compare both photos before clearing or closing a flagged bill.",
  reviewEmpty: "No bills waiting for review.",
  clearFlagBtn: "Clear flag and publish",
  holdFlagBtn: "Keep on hold",
  closeAppealBtn: "Close appeal",
  confirmClosePrompt: "Close this appeal permanently?",
  confirmCloseYes: "Yes, close appeal",
  rescuerNoteLabel: "Rescuer note:",
  fileNonImageErr: "Choose a JPEG, PNG, or WebP photo.",
  fileTooLargeErr: "File is over 15 MB. Choose a smaller photo.",
  fileResizedNote: "Resized on this phone to max 960 px before checking.",
  invalidDraftErr: "Add a pet name, a photo check, and at least one bill item (RM 1.00 or more).",
  modelStageStatus: "Runs on your phone. Donor pages load zero ML code.",
};

const MS: Record<keyof typeof EN, string> = {
  disclaimerStrip: "Prototaip PetFinder.my AI Fur Good. Simulasi sahaja.",
  offlineStrip: "Luar talian. Draf kekal pada peranti ini. Bayaran dijeda sementara.",
  navAppeals: "Rayuan",
  navNewAppeal: "Baru",
  navReview: "Moderator",
  tourBarLabel: "Panduan: Langkah {n} dari 4",
  tourExpand: "Buka",
  tourCollapse: "Tutup",
  tourReset: "Set semula",
  tourFreshNote: "Anda juga boleh muat naik foto sendiri di bawah.",
  tourStep1Title: "1. Rayuan baru",
  tourStep1Desc: "Muat foto anjing terbiar (CC0) dan terbitkan bil terperinci.",
  tourStep1Btn: "Muat contoh bil",
  tourStep2Title: "2. Foto berulang",
  tourStep2Desc: "Semak salinan foto Oyen yang dipotong dan diberi kapsyen WhatsApp.",
  tourStep2Btn: "Uji semakan foto",
  tourStep3Title: "3. Tanggung item",
  tourStep3Desc: "Buka bil Oyen dan cop item vaksin FVRCP (RM 45).",
  tourStep3Btn: "Buka bil Oyen",
  tourStep4Title: "4. Hantar bukti",
  tourStep4Desc: "Lampirkan resit klinik demo dan foto baharu Oyen.",
  tourStep4Btn: "Buka borang bukti",
  appealsHeading: "Bil klinik aktif",
  appealsLead: "Pilih satu item untuk ditanggung. Semua bayaran adalah simulasi.",
  emptyAppeals: "Tiada rayuan lagi. Mula dengan contoh atau tambah bil baru.",
  statusPublished: "Dibuka",
  statusPartlyCovered: "Sebahagian",
  statusFullyCovered: "Penuh",
  statusProofSubmitted: "Ada bukti",
  statusClosed: "Ditutup",
  statusFlagged: "Perlu semakan",
  statusDisputed: "Disemak",
  statusExpired: "Tamat",
  remainingLabel: "Baki diperlukan",
  remainingShort: "Kurang {amount}",
  coveredShort: "Ditanggung",
  openLinesCount: "{n} item terbuka",
  viewBillBtn: "Buka bil {name}",
  backToListings: "Semua rayuan",
  indexNoteNoMatch: "Semakan indeks: tiada salinan ditemui dalam senarai semasa.*",
  indexNoteDisclaimer: "*Hanya menyemak imej sedia ada dalam indeks. Lulus bukan bukti rasmi.",
  billHeading: "Item bil",
  coverShortBtn: "Tanggung {amount}",
  coverItemAria: "Tanggung {item}, {amount}",
  coveredStampLabel: "DITANGGUNG (SIM)",
  coveredBy: "Oleh {name}",
  allCoveredNote: "Semua item telah ditanggung. Tunggu bukti klinik di bawah.",
  rescuerSectionTitle: "Bahagian penyelamat",
  rescuerSectionHint: "Sudah bayar di klinik? Muat naik resit dan foto baharu di sini.",
  postProofBtn: "Hantar bukti klinik",
  shareAppealBtn: "Salin pautan rayuan",
  linkCopied: "Pautan disalin untuk WhatsApp.",
  evidenceHeading: "Garis masa",
  proofSectionHeading: "Bukti klinik",
  proofCoversLabel: "Merangkumi item dibayar:",
  receiptPhotoLabel: "Resit klinik (demo)",
  afterCarePhotoLabel: "Foto selepas rawatan",
  payoutClinic: "Bayaran simulasi: terus ke invois klinik",
  payoutShelter: "Bayaran simulasi: akaun shelter berdaftar",
  coverSheetTitle: "Tanggung item ini",
  amountDue: "Jumlah",
  donorNameLabel: "Nama anda (pilihan, pada cop)",
  donorNamePlaceholder: "Tanpa nama",
  paymentMethodLabel: "Kaedah bayaran (simulasi)",
  duitnowOption: "DuitNow QR (caj anggaran RM 0.00*)",
  fpxOption: "FPX bank (caj anggaran RM 1.00*)",
  feeFootnote: "*Rujukan kadar gerbang NGO Malaysia. Tiada wang sebenar dipindahkan.",
  lineAlreadyCoveredErr: "Penderma lain baru menanggung item ini. Bil dikemas kini.",
  cancelBtn: "Batal",
  receiptTitle: "Salinan penderma",
  receiptSubTag: "BAYARAN SIMULASI, BUKAN RESIT CUKAI",
  receiptNextStep: "Resit klinik dan foto rawatan akan muncul pada bil yang sama apabila dihantar.",
  shareReceiptBtn: "Kongsi resit",
  copyWhatsappBtn: "Salin mesej WhatsApp",
  downloadPngBtn: "Muat turun PNG",
  backToBillBtn: "Kembali ke bil {name}",
  segBarHint: "Ketik segmen terbuka untuk menanggung item itu.",
  createHeading: "Bil penyelamatan baru",
  createCopyTag: "Salinan penyelamat (draf disimpan)",
  uploadZoneTitle: "Ketik untuk tambah foto haiwan",
  uploadZoneSub: "JPEG, PNG, atau WebP. Metadata GPS dibuang pada telefon.",
  uploadReplaceBtn: "Tukar foto",
  petNameLabel: "Nama haiwan",
  speciesLabel: "Spesies",
  speciesCat: "Kucing",
  speciesDog: "Anjing",
  speciesOther: "Lain-lain",
  locationLabel: "Kawasan (bandar / negeri)",
  billLinesLabel: "Item bil (RM)",
  presetDeworm: "+ Ubat cacing RM 25",
  presetVaccine: "+ FVRCP RM 45",
  presetNeuter: "+ Pemandulan RM 150",
  presetWound: "+ Rawatan luka RM 60",
  addCustomLine: "+ Tambah item lain",
  totalRequested: "Jumlah bil",
  livePreviewTitle: "Pratinjau slip langsung",
  livePreviewEmpty: "Slip dikemas kini semasa anda menambah item.",
  payoutTargetLabel: "Sasaran bayaran (simulasi)",
  checkPhotoBtn: "Tambah foto dahulu",
  checkingLocal: "Membuang GPS dan menyemak indeks foto...",
  checkClearTitle: "Tiada salinan hampir ditemui",
  checkClearBody: "Dibandingkan dengan {n} foto terdahulu dalam indeks ini.",
  checkMatchTitle: "Foto serupa sudah ada dalam senarai ini",
  checkMatchPlain:
    "Foto ini hampir sama dengan rayuan {id}. Jika ini foto anda sendiri yang disunting, tambah nota ringkas untuk semakan moderator.",
  checkMatchYourUpload: "Muat naik anda",
  checkMatchIndexed: "Terdahulu ({id})",
  techDetailsToggle: "Detail teknis",
  techStageHashExact: "Padanan fail tepat (SHA-256)",
  techStagePerceptual: "Padanan hash persepsi (tahap 1)",
  techStageEmbedding: "Padanan model visual (tahap 2)",
  checkMatchNoteLabel: "Nota untuk moderator",
  checkMatchNotePlaceholder: "Contoh: salinan foto sendiri yang dicerahkan.",
  publishAppealBtn: "Terbitkan bil, {amount}",
  submitForReviewBtn: "Hantar untuk semakan",
  replacePhotoBtn: "Guna foto lain",
  compareSideBtn: "Berdampingan",
  compareSliderBtn: "Penggelongsor",
  proofHeading: "Hantar bukti klinik",
  proofCopyTag: "Salinan penyelamat",
  proofReceiptField: "1. Foto resit klinik",
  proofReceiptSub: "Disemak daripada penggunaan semula resit lama.",
  proofAfterCareField: "2. Foto selepas rawatan (pilihan)",
  proofAfterCareSub: "Menunjukkan keadaan terkini haiwan.",
  proofClinicNoteField: "Nota klinik ringkas (pilihan)",
  proofPublishBtn: "Terbitkan bukti klinik",
  proofReceiptMatchWarn: "Resit serupa wujud dalam rayuan {id}. Moderator boleh menyemaknya.",
  proofReceiptClear: "Tiada resit sepadan dalam indeks semasa.",
  reviewHeading: "Tampilan moderator (demo)",
  reviewLead: "Bandingkan kedua-dua foto sebelum meluluskan atau menutup bil.",
  reviewEmpty: "Tiada bil menunggu semakan.",
  clearFlagBtn: "Lulus dan terbitkan",
  holdFlagBtn: "Tangguh",
  closeAppealBtn: "Tutup rayuan",
  confirmClosePrompt: "Tutup rayuan ini secara kekal?",
  confirmCloseYes: "Ya, tutup rayuan",
  rescuerNoteLabel: "Nota penyelamat:",
  fileNonImageErr: "Pilih fail imej JPEG, PNG, atau WebP.",
  fileTooLargeErr: "Fail melebihi 15 MB. Pilih foto lebih kecil.",
  fileResizedNote: "Foto dikecilkan pada telefon kepada maks 960 px.",
  invalidDraftErr: "Masukkan nama haiwan, semakan foto, dan sekurang-kurangnya satu item (RM 1.00+).",
  modelStageStatus: "Dijalankan pada telefon. Paparan penderma memuat 0 KB kod ML.",
};

export type DictKey = keyof typeof EN;

export function t(lang: Lang, key: DictKey, vars?: Record<string, string | number>): string {
  const dict = lang === "ms" ? MS : EN;
  let s = dict[key] ?? EN[key];
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      s = s.replaceAll(`{${k}}`, String(v));
    }
  }
  return s;
}

export function formatStageLabel(lang: Lang, stage: string): string {
  if (stage === "exact_sha256") return t(lang, "techStageHashExact");
  if (stage === "embedding_cosine") return t(lang, "techStageEmbedding");
  return t(lang, "techStagePerceptual");
}

function fmtShortRM(sen: number): string {
  const ringgit = Math.floor(sen / 100);
  const cents = sen % 100;
  return cents === 0 ? `RM ${ringgit}` : `RM ${ringgit}.${String(cents).padStart(2, "0")}`;
}

export function formatTimelineEntry(
  lang: Lang,
  ev: { event_type: string; payload_json: string; actor: string },
  lines: ReadonlyArray<{ id: string; label: string }>
): string {
  let payload: Record<string, unknown> = {};
  try {
    payload = JSON.parse(ev.payload_json) as Record<string, unknown>;
  } catch {
    payload = {};
  }

  const lineLabel =
    typeof payload.billLineId === "string"
      ? lines.find((l) => l.id === payload.billLineId)?.label ?? (lang === "ms" ? "item bil" : "bill item")
      : lang === "ms"
        ? "item bil"
        : "bill item";
  const amount = typeof payload.amountSen === "number" ? fmtShortRM(payload.amountSen) : "";
  const total = typeof payload.totalSen === "number" ? fmtShortRM(payload.totalSen) : "";
  const donor = typeof payload.donorName === "string" && payload.donorName.trim() ? payload.donorName : lang === "ms" ? "Penderma" : "A donor";

  switch (ev.event_type) {
    case "appeal_published":
      return lang === "ms"
        ? `Penyelamat menerbitkan bil (${total || "jumlah penuh"}).`
        : `Rescuer published this bill${total ? ` for ${total}` : ""}.`;
    case "appeal_flagged":
      return lang === "ms"
        ? "Foto ditandai untuk semakan moderator."
        : "Photo sent to moderator review before publishing.";
    case "line_covered_sim":
      return lang === "ms"
        ? `${donor} menanggung ${lineLabel}${amount ? `, ${amount}` : ""} (simulasi).`
        : `${donor} covered ${lineLabel}${amount ? `, ${amount}` : ""} (simulated).`;
    case "proof_submitted":
      return lang === "ms"
        ? "Penyelamat menghantar resit klinik dan foto rawatan."
        : "Rescuer posted clinic receipt and after-care photo.";
    case "flag_cleared":
      return lang === "ms"
        ? "Moderator meluluskan semakan dan menerbitkan bil."
        : "Moderator cleared the review and published this bill.";
    case "flag_held":
      return lang === "ms" ? "Moderator menangguhkan bil ini." : "Moderator placed this bill on hold.";
    case "flag_rejected":
      return lang === "ms" ? "Moderator menutup bil ini." : "Moderator closed this bill.";
    default:
      return ev.event_type.replaceAll("_", " ");
  }
}
