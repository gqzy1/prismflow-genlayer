export type Locale = "en" | "zh";

export interface DemoStepCopy {
  tag: string;
  title: string;
  desc: string;
}

export interface Messages {
  brandSub: string;
  networkLive: string;
  networkSyncing: string;
  networkShowcase: string;
  networkOffline: string;
  createBounty: string;
  connectWallet: string;
  galleryMode: string;
  exitGalleryMode: string;
  soundOn: string;
  soundOff: string;
  demoBtn: string;
  demoBadge: string;
  demoExit: string;
  demoPlay: string;
  demoPause: string;
  demoPrev: string;
  demoNext: string;
  demoSteps: DemoStepCopy[];
  filterAll: string;
  filterEscrowed: string;
  filterReleased: string;
  filterRejected: string;
  filterRevision: string;
  cycleHint: string;
  prismTip: string;
  prismControlsSpin: string;
  prismControlsPause: string;
  prismControlsPulse: string;
  prismControlsReset: string;
  dossierHeader: string;
  escrowAmount: string;
  recipientLabel: string;
  deliverableLabel: string;
  referenceLabel: string;
  spectrumTitle: string;
  overallScore: string;
  injectionAlertTitle: string;
  injectionAlertDesc: string;
  injectionSafeBadge: string;
  triggerAuditBtn: string;
  reAuditBtn: string;
  auditingBtn: string;
  connectToAudit: string;
  simulateAuditBtn: string;
  expandProof: string;
  collapseProof: string;
  verdictSummary: string;
  evidenceExcerpt: string;
  sealFingerprintTitle: string;
  contractLabel: string;
  chainLabel: string;
  sponsorLabel: string;
  verifierLabel: string;
  copyDone: string;
  txSwitching: string;
  txSignPrompt: string;
  txSubmitted: string;
  txFetchingCode: string;
  txSpectrumAudit: string;
  txFinalized: string;
  txFailed: string;
  txHashLabel: string;
  modalTitle: string;
  modalSubtitle: string;
  fieldTitle: string;
  fieldRepo: string;
  fieldRecipient: string;
  fieldAmount: string;
  fieldSpec: string;
  fieldDeliverableUrl: string;
  fieldReferenceUrl: string;
  submitBtn: string;
  submittingBtn: string;
  showcaseWriteHint: string;
  walletModalTitle: string;
  walletModalSubtitle: string;
  walletDetected: string;
  walletNoneDetected: string;
  sessionWallet: string;
  sessionWalletName: string;
  walletDisconnect: string;
  walletSwitchNetwork: string;
  gaslessHint: string;
  statusLabels: Record<string, string>;
  sealLabels: Record<string, string>;
  sourceStates: Record<string, string>;
}

export const MESSAGES: Record<Locale, Messages> = {
  en: {
    brandSub: "OPEN-SOURCE MILESTONE ADJUDICATION",
    networkLive: "STUDIONET · LIVE",
    networkSyncing: "SYNCING CHAIN",
    networkShowcase: "PREVIEW · AWAITING CONTRACT",
    networkOffline: "RPC RETRYING",
    createBounty: "NEW MILESTONE",
    connectWallet: "Connect Wallet",
    galleryMode: "Gallery View",
    exitGalleryMode: "Show Dossier",
    soundOn: "Glass Harp Audio On",
    soundOff: "Glass Harp Audio Off",
    demoBtn: "Demo Flow",
    demoBadge: "OPTICAL AUDIT WALKTHROUGH",
    demoExit: "Exit Demo",
    demoPlay: "Auto Play",
    demoPause: "Pause",
    demoPrev: "Prev",
    demoNext: "Next",
    demoSteps: [
      {
        tag: "STEP 01 · INCIDENT DELIVERABLE",
        title: "Pure White Light Enters the Prism",
        desc: "A sponsor records acceptance criteria and a GitHub Raw deliverable pinned to a full commit.",
      },
      {
        tag: "STEP 02 · 5-BAND SPECTRAL DISPERSION",
        title: "GenVM Splits Code Into 5 Semantic Bands",
        desc: "Validators independently fetch the same pinned evidence and assess requirement coverage and evidence integrity. The fifth beam lights after final consensus.",
      },
      {
        tag: "STEP 03 · ANTI-INJECTION SHIELD",
        title: "Check evidence for instruction hijacking",
        desc: "An agreed injection finding rejects the milestone. The audit is limited to the supplied evidence.",
      },
      {
        tag: "STEP 04 · LIQUID GOLD WAX SEAL",
        title: "Consensus stamps the acceptance seal",
        desc: "When the decision finalizes, the gold seal represents the recorded verdict. No funds move.",
      },
    ],
    filterAll: "ALL",
    filterEscrowed: "AWAITING AUDIT",
    filterReleased: "APPROVED",
    filterRejected: "REJECTED",
    filterRevision: "REVISION",
    cycleHint: "Cycle Milestones (← / →)",
    prismTip: "Drag crystal prism · Hover 5 spectral beams · Double-click for caustic pulse",
    prismControlsSpin: "Auto Rotate",
    prismControlsPause: "Pause Prism",
    prismControlsPulse: "Optical Pulse",
    prismControlsReset: "Reset Angle",
    dossierHeader: "INSPECTION DOSSIER",
    escrowAmount: "BUDGET NOTE",
    recipientLabel: "Contributor",
    deliverableLabel: "LIVE DELIVERABLE SOURCE",
    referenceLabel: "Reference Spec",
    spectrumTitle: "5-BAND EVIDENCE SPECTRUM",
    overallScore: "CONSENSUS SCORE",
    injectionAlertTitle: "PROMPT INJECTION BLOCKED",
    injectionAlertDesc:
      "Validators detected adversarial instructions embedded in deliverable text. The milestone was rejected.",
    injectionSafeBadge: "NO INJECTION FLAG RECORDED",
    triggerAuditBtn: "Trigger On-Chain Semantic Audit",
    reAuditBtn: "Re-Audit Live Deliverable",
    auditingBtn: "Dispersing Across 5 Validators...",
    connectToAudit: "Connect Wallet to Audit",
    simulateAuditBtn: "Run Interactive Optical Audit",
    expandProof: "Inspect AI Verdict & Source Quote",
    collapseProof: "Hide Source Quote",
    verdictSummary: "VALIDATOR CONSENSUS SUMMARY",
    evidenceExcerpt: "VERBATIM CODE / DOC EXCERPT",
    sealFingerprintTitle: "On-Chain Wax Seal Fingerprint",
    contractLabel: "Adjudication Contract",
    chainLabel: "Network",
    sponsorLabel: "Sponsor",
    verifierLabel: "Last Auditor",
    copyDone: "Copied",
    txSwitching: "Switching wallet to StudioNet (61999)...",
    txSignPrompt: "Confirm transaction in your wallet...",
    txSubmitted: "Transaction broadcast to GenLayer mempool...",
    txFetchingCode: "AI validators fetching live GitHub deliverable...",
    txSpectrumAudit: "Validators are independently evaluating the pinned evidence...",
    txFinalized: "Wax seal stamped & verdict recorded on-chain.",
    txFailed: "Transaction outcome could not be verified. Check the original hash.",
    txHashLabel: "Tx Hash",
    modalTitle: "Create Semantic Grant Milestone",
    modalSubtitle: "Lock milestone acceptance criteria and live GitHub deliverable URL.",
    fieldTitle: "Milestone Title",
    fieldRepo: "Repository Label",
    fieldRecipient: "Contributor Wallet (0x...)",
    fieldAmount: "Budget note (display only)",
    fieldSpec: "Objective Acceptance Criteria",
    fieldDeliverableUrl: "GitHub Raw deliverable URL pinned to a full commit",
    fieldReferenceUrl: "Pinned GitHub Raw reference URL (optional)",
    submitBtn: "Lock Milestone On-Chain",
    submittingBtn: "Publishing Milestone...",
    showcaseWriteHint:
      "Preview Mode: Submitting adds a local showcase milestone until GPT deploys the live StudioNet contract.",
    walletModalTitle: "Connect Multi-Wallet",
    walletModalSubtitle: "Auto-discovered via EIP-6963 · StudioNet (61999) · test GEN only",
    walletDetected: "Detected Browser Wallets",
    sessionWalletName: "Temporary StudioNet wallet",
    sessionWallet: "Create faucet-funded test wallet · session ends on reload",
    walletNoneDetected:
      "No EVM wallet extension detected. Install MetaMask, Rabby, OKX, or Bitget Wallet to sign on-chain transactions.",
    walletDisconnect: "Disconnect",
    walletSwitchNetwork: "Switch to StudioNet (61999)",
    gaslessHint: "StudioNet writes require faucet-funded test GEN",
    statusLabels: {
      ESCROWED: "AWAITING AUDIT",
      RELEASED: "VERDICT APPROVED",
      REJECTED: "VERDICT REJECTED",
      REVISION_NEEDED: "NEEDS REVISION",
    },
    sealLabels: {
      ESCROWED: "AWAITING AUDIT",
      RELEASED: "VERIFIED",
      REJECTED: "BLOCKED",
      REVISION_NEEDED: "REVISE",
    },
    sourceStates: {
      REACHABLE: "LIVE FETCHED",
      PENDING: "PENDING FETCH",
      EMPTY: "EMPTY",
      UNAVAILABLE: "UNREACHABLE",
    },
  },
  zh: {
    brandSub: "开源里程碑链上验收",
    networkLive: "STUDIONET · 已连通",
    networkSyncing: "链上同步中",
    networkShowcase: "预览模式 · 待填合约地址",
    networkOffline: "节点重连中",
    createBounty: "发布新里程碑",
    connectWallet: "连接钱包",
    galleryMode: "画廊纯净模式",
    exitGalleryMode: "展开验收卷宗",
    soundOn: "玻璃竖琴声效已开",
    soundOff: "玻璃竖琴声效已关",
    demoBtn: "流程演示",
    demoBadge: "光学语义验收演练",
    demoExit: "退出演示",
    demoPlay: "自动播放",
    demoPause: "暂停",
    demoPrev: "上一步",
    demoNext: "下一步",
    demoSteps: [
      {
        tag: "步骤 01 · 白光入射",
        title: "登记开源交付物和验收条款",
        desc: "资助方登记验收标准，并绑定固定到完整提交哈希的 GitHub Raw 代码或文档。",
      },
      {
        tag: "步骤 02 · 五维光谱色散",
        title: "GenVM 将代码拆解为 5 道语义光谱",
        desc: "独立验证者抓取同一份固定证据，分别核验需求覆盖与证据完整性。第五束光在共识最终确认后亮起。",
      },
      {
        tag: "步骤 03 · 反提示词注入护盾",
        title: "识破藏在代码注释里的劫持陷阱",
        desc: "验证者达成一致的注入判定会拒绝里程碑。判断范围限于提交的证据。",
      },
      {
        tag: "步骤 04 · 液态金箔火漆",
        title: "共识盖章并记录验收结果",
        desc: "裁决最终确认后，金色火漆代表链上验收结论。流程不转移资金。",
      },
    ],
    filterAll: "全部",
    filterEscrowed: "待验收",
    filterReleased: "已通过",
    filterRejected: "已拦截",
    filterRevision: "待修订",
    cycleHint: "切换里程碑 (← / →)",
    prismTip: "拖拽旋转水晶棱镜 · 悬停 5 道彩虹光谱 · 双击画布触发光学脉冲",
    prismControlsSpin: "开启旋转",
    prismControlsPause: "暂停旋转",
    prismControlsPulse: "光学脉冲",
    prismControlsReset: "重置角度",
    dossierHeader: "语义验收卷宗",
    escrowAmount: "预算备注",
    recipientLabel: "贡献者地址",
    deliverableLabel: "实时开源交付链接",
    referenceLabel: "参考规范",
    spectrumTitle: "五维证据光谱",
    overallScore: "综合共识得分",
    injectionAlertTitle: "已拦截提示词注入攻击",
    injectionAlertDesc:
      "AI 验证者在交付源码/文档中检测到恶意诱导指令，此次里程碑被拒绝。",
    injectionSafeBadge: "未记录注入标记",
    triggerAuditBtn: "发起链上 5 维语义验收",
    reAuditBtn: "重新抓取源码复核",
    auditingBtn: "5 节点光谱共识色散中...",
    connectToAudit: "连接钱包发起验收",
    simulateAuditBtn: "触发交互式光学验收演练",
    expandProof: "展开 AI 共识结论与源码摘录",
    collapseProof: "收起详情",
    verdictSummary: "AI 验证者共识摘要",
    evidenceExcerpt: "抓取源码 / 文档原文摘录",
    sealFingerprintTitle: "链上金箔火漆存证指纹",
    contractLabel: "裁决合约地址",
    chainLabel: "目标网络",
    sponsorLabel: "资助方地址",
    verifierLabel: "最近验收触发者",
    copyDone: "已复制",
    txSwitching: "正在切换钱包至 StudioNet (61999)...",
    txSignPrompt: "请在钱包弹窗中确认签名...",
    txSubmitted: "交易已广播至 GenLayer 网络...",
    txFetchingCode: "AI 验证者正在实时抓取 GitHub 源码...",
    txSpectrumAudit: "独立验证者正在核验固定版本的证据…",
    txFinalized: "金箔火漆已落印，链上状态已永久记录。",
    txFailed: "未能验证交易结果。请核查原始交易哈希。",
    txHashLabel: "交易哈希",
    modalTitle: "登记链上验收里程碑",
    modalSubtitle: "登记 Grant 验收条款与实时 GitHub 交付链接。",
    fieldTitle: "里程碑标题",
    fieldRepo: "所属开源仓库",
    fieldRecipient: "贡献者地址 (0x...)",
    fieldAmount: "预算备注（仅展示）",
    fieldSpec: "客观验收标准",
    fieldDeliverableUrl: "固定到完整提交哈希的 GitHub Raw 交付链接",
    fieldReferenceUrl: "固定版本的 GitHub Raw 规范链接（选填）",
    submitBtn: "锁定里程碑上链",
    submittingBtn: "正在写入里程碑...",
    showcaseWriteHint:
      "当前为合约前预览模式：提交后会先在本地展示效果；待 GPT 填入真实合约地址后自动切换为链上真实写入。",
    walletModalTitle: "多钱包连接",
    walletModalSubtitle: "支持 EIP-6963 自动发现 · StudioNet (61999) 仅使用测试 GEN",
    walletDetected: "已检测到浏览器钱包",
    sessionWalletName: "StudioNet 临时测试钱包",
    sessionWallet: "创建水龙头测试钱包 · 刷新页面后失效",
    walletNoneDetected:
      "未检测到 EVM 钱包插件。请安装 MetaMask、Rabby、OKX 或 Bitget 钱包以发起链上签名。",
    walletDisconnect: "断开连接",
    walletSwitchNetwork: "一键切换 StudioNet (61999)",
    gaslessHint: "StudioNet 写入使用水龙头提供的测试 GEN",
    statusLabels: {
      ESCROWED: "待验收",
      RELEASED: "已盖章验收",
      REJECTED: "验收未通过",
      REVISION_NEEDED: "需修订补交",
    },
    sealLabels: {
      ESCROWED: "待验收",
      RELEASED: "已证实",
      REJECTED: "已拦截",
      REVISION_NEEDED: "待修订",
    },
    sourceStates: {
      REACHABLE: "实时抓网通过",
      PENDING: "待抓取核验",
      EMPTY: "内容为空",
      UNAVAILABLE: "暂不可达",
    },
  },
};
