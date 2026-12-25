import { Locale, SheetFlowApiErrorPayload } from './types';

export interface Translations {
  appTitle: string;
  appSubtitle: string;
  privacyBadge: string;
  privacyInspectorBtn: string;
  newSession: string;
  langToggleLabel: string;
  skipToContent: string;
  nav: {
    upload: string;
    workspace: string;
    templates: string;
  };
  stepsNav: [string, string, string, string, string];
  hero: {
    headline: string;
    subheadline: string;
    resumeBanner: string;
    resumeBtn: string;
    demoTitle: string;
    demoStandardLabel: string;
    demoStandardDesc: string;
    demoRenamedLabel: string;
    demoRenamedDesc: string;
    demoLoading: string;
    architectureTitle: string;
    architectureLocalTitle: string;
    architectureLocalDesc: string;
    architectureAiTitle: string;
    architectureAiDesc: string;
  };
  privacyModal: {
    title: string;
    subtitle: string;
    rowsSentLabel: string;
    columnsSentLabel: string;
    payloadLabel: string;
    noSessionNotice: string;
    localVaultLabel: string;
    localVaultDesc: string;
    closeBtn: string;
  };
  workspaceEmpty: {
    title: string;
    body: string;
    goUploadBtn: string;
  };
  upload: {
    title: string;
    subtitle: string;
    dropzoneTitle: string;
    dropzoneHint: string;
    chooseFile: string;
    uploading: string;
    fileSummary: string;
    rowsLabel: string;
    columnsLabel: string;
    typeText: string;
    typeNumber: string;
    sampleTitle: string;
    replaceFile: string;
    sheetLabel: string;
  };
  instruction: {
    title: string;
    subtitle: string;
    placeholder: string;
    generateBtn: string;
    generatingBtn: string;
    runBtn: string;
    runningBtn: string;
    dismissBtn: string;
    clarificationTitle: string;
    clarificationHint: string;
    unsupportedTitle: string;
    outageTitle: string;
    outageBody: string;
    retryBtn: string;
    useTemplateBtn: string;
    orDivider: string;
  };
  editor: {
    title: string;
    subtitle: string;
    stepsBtn: string;
    closeDrawer: string;
    emptyState: string;
    stepLabel: string;
    enableLabel: string;
    disableLabel: string;
    moveUp: string;
    moveDown: string;
    editBtn: string;
    saveEditBtn: string;
    cancelEditBtn: string;
    removeBtn: string;
    remainingRows: string;
    excludedRows: string;
    modifiedValues: string;
    disabledBadge: string;
    columnLabel: string;
    valueLabel: string;
    operatorLabel: string;
    keepLabel: string;
    keepFirst: string;
    keepLast: string;
    orderLabel: string;
    orderAsc: string;
    orderDesc: string;
    newNameLabel: string;
    targetFormatLabel: string;
    countryCodeLabel: string;
    strategyLabel: string;
    strategyValue: string;
    strategyDropRow: string;
    delimiterLabel: string;
    newColumnLabel: string;
    newColumnsLabel: string;
    columnsLabel: string;
    leftColumnLabel: string;
    rightColumnLabel: string;
    rightValueLabel: string;
    thresholdLabel: string;
    recalculating: string;
    operations: Record<string, string>;
    operators: Record<string, string>;
  };
  preview: {
    title: string;
    subtitle: string;
    beforeTab: string;
    afterTab: string;
    diffTab: string;
    sideBySide: string;
    originalRows: string;
    finalRows: string;
    showingSample: string;
    excludedBadge: string;
    modifiedBadge: string;
    showExcluded: string;
    hideExcluded: string;
    emptyResultTitle: string;
    emptyResultBody: string;
    noPreviewYet: string;
    errorBannerTitle: string;
    stepPrefix: string;
    columnPrefix: string;
    offendingValuesLabel: string;
    rowPrefix: string;
  };
  templates: {
    title: string;
    subtitle: string;
    saveBtn: string;
    refreshBtn: string;
    emptyList: string;
    applyBtn: string;
    applyingBtn: string;
    requiredCols: string;
    stepsCount: string;
    saveModalTitle: string;
    saveModalDesc: string;
    templateNameLabel: string;
    templateNamePlaceholder: string;
    confirmSaveBtn: string;
    cancelBtn: string;
    savedSuccess: string;
    mappingModalTitle: string;
    mappingModalDesc: string;
    missingColumnLabel: string;
    selectReplacementPlaceholder: string;
    applyWithMappingBtn: string;
  };
  exportSection: {
    exportBtn: string;
    exportingBtn: string;
    formatLabel: string;
    blockedHint: string;
    confirmEmptyTitle: string;
    confirmEmptyBody: string;
    confirmEmptyBtn: string;
    cancelBtn: string;
  };
  errors: Record<string, string>;
}

export const translations: Record<Locale, Translations> = {
  ar: {
    appTitle: 'SheetFlow AI',
    appSubtitle: 'تنظيف ملفات CSV بدقة حتمية وخصوصية تامة للبيانات',
    privacyBadge: '0% من صفوف البيانات يُرسل للذكاء الاصطناعي',
    privacyInspectorBtn: 'ماذا يرى الذكاء الاصطناعي؟',
    newSession: 'جلسة جديدة',
    langToggleLabel: 'English',
    skipToContent: 'تخطي إلى المحتوى الرئيسي',
    nav: {
      upload: 'الرفع والبدء',
      workspace: 'استوديو المعالجة',
      templates: 'مكتبة القوالب',
    },
    stepsNav: [
      '1. رفع CSV',
      '2. التعليمات أو القالب',
      '3. تعديل الخطوات',
      '4. مقارنة النتائج',
      '5. التصدير والحفظ',
    ],
    hero: {
      headline: 'حوّل أوامرك العربية أو الإنجليزية إلى خطوات تنظيف بيانات حتمية',
      subheadline:
        'استوديو هندسة بيانات يحوّل لغتك الطبيعية إلى خطة تنفيذ دقيقة وقابلة للتعديل — 0% من صفوفك تصل للذكاء الاصطناعي.',
      resumeBanner: 'لديك جلسة نشطة حالياً:',
      resumeBtn: 'العودة إلى استوديو المعالجة',
      demoTitle: 'جرّب ببيانات جاهزة (Live Demo)',
      demoStandardLabel: 'بيانات طلبات المتجر (orders-sample.csv)',
      demoStandardDesc: '5 صفوف تحتوي مسافات زائدة، طلبات ملغاة، وتكرارات',
      demoRenamedLabel: 'بيانات بأعمدة مختلفة (orders-renamed-sample.csv)',
      demoRenamedDesc: 'لاختبار ربط الأعمدة في القوالب بدون ذكاء اصطناعي',
      demoLoading: 'جاري تحميل العينة...',
      architectureTitle: 'كيف تُحمى بياناتك؟',
      architectureLocalTitle: 'صفوف البيانات تبقى محلية في الجلسة',
      architectureLocalDesc: 'لا يغادر أي صف أو قيمة خلية خادم الجلسة نحو Gemini أبداً.',
      architectureAiTitle: 'يُرسل الهيكل فقط (أسماء الأعمدة + الأنواع)',
      architectureAiDesc: 'يتلقى الذكاء الاصطناعي أسماء الأعمدة ونوعها لبناء خطة حتمية قابلة للتدقيق.',
    },
    privacyModal: {
      title: 'مفتّش الخصوصية: ماذا يرى الذكاء الاصطناعي؟',
      subtitle: 'إثبات حي للحمولة الدقيقة المرسلة إلى Gemini أثناء تحليل التعليمات.',
      rowsSentLabel: 'صفوف البيانات المرسلة',
      columnsSentLabel: 'الأعمدة المرسلة (الهيكل فقط)',
      payloadLabel: 'الحمولة الفعلية المرسلة إلى Gemini (JSON)',
      noSessionNotice: 'ارفع ملف CSV أو حمّل عينة جاهزة لعرض هيكل الأعمدة الفعلي المرسل.',
      localVaultLabel: 'محفوظ في جلستك فقط (0% مشاركة مع AI)',
      localVaultDesc: 'جميع قيم الصفوف، الأسماء، المبالغ، والملاحظات تُعالج محلياً بمحرك حتمي.',
      closeBtn: 'إغلاق',
    },
    workspaceEmpty: {
      title: 'لا يوجد ملف CSV نشط في هذه الجلسة',
      body: 'ارفع ملف CSV من صفحة البداية أو حمّل إحدى العينات الجاهزة فوراً لبدء المعالجة.',
      goUploadBtn: 'الانتقال لصفحة الرفع',
    },
    upload: {
      title: '1. رفع ملف البيانات',
      subtitle: 'ارفع ملفاً بصيغة CSV أو Excel (.xlsx) أو JSON (بحد أقصى 5 ميجابايت). تبقى النسخة الأصلية محفوظة دون تعديل.',
      dropzoneTitle: 'اسحب ملف CSV أو Excel أو JSON وأفلته هنا، أو اختر ملفاً من جهازك',
      dropzoneHint: 'يتم الحفاظ على الأصفار البادئة في المعرّفات كنص تلقائياً.',
      chooseFile: 'اختيار ملف',
      uploading: 'جاري قراءة الملف وفحص الأعمدة...',
      fileSummary: 'الملف النشط',
      rowsLabel: 'إجمالي الصفوف',
      columnsLabel: 'الأعمدة المكتشفة',
      typeText: 'نص',
      typeNumber: 'رقم',
      sampleTitle: 'عينة من البيانات الأصلية',
      replaceFile: 'رفع ملف آخر',
      sheetLabel: 'ورقة العمل',
    },
    instruction: {
      title: '2. كتابة التعليمات بالذكاء الاصطناعي',
      subtitle: 'اكتب ما تريد تنفيذه بالعربية أو الإنجليزية. يُرسل اسم العمود ونوعه فقط بدون أي صفوف.',
      placeholder:
        'مثال: استبعد الطلبات الملغاة، ثم احذف التكرار حسب رقم الطلب مع إبقاء أول ظهور، ورتّب المبلغ من الأكبر إلى الأصغر.',
      generateBtn: 'توليد الخطوات',
      generatingBtn: 'جاري تحليل التعليمات...',
      runBtn: 'تنفيذ',
      runningBtn: 'جاري التنفيذ...',
      dismissBtn: 'إغلاق التنبيه',
      clarificationTitle: 'توضيح مطلوب قبل بناء الخطة',
      clarificationHint: 'أضف التفاصيل المطلوبة في مربع التعليمات أعلاه ثم أعد المحاولة.',
      unsupportedTitle: 'عملية خارج النطاق المدعوم',
      outageTitle: 'خدمة الذكاء الاصطناعي غير متاحة مؤقتاً',
      outageBody:
        'ملف الـ CSV الخاص بك ما زال محفوظاً بأمان في الجلسة. يمكنك إعادة المحاولة أو تطبيق قالب محفوظ بدون ذكاء اصطناعي.',
      retryBtn: 'إعادة المحاولة',
      useTemplateBtn: 'الانتقال إلى القوالب المحفوظة',
      orDivider: 'أو اختر قالباً محفوظاً أدناه للتنفيذ الفوري بدون ذكاء اصطناعي',
    },
    editor: {
      title: 'خطوات المعالجة',
      subtitle: 'عطّل، عدّل، أو أعد ترتيب الخطوات — يُعاد الحساب فوراً.',
      stepsBtn: 'الخطوات',
      closeDrawer: 'إغلاق لوحة الخطوات',
      emptyState: 'لم يتم توليد خطوات بعد. اكتب أمراً أو طبّق قالباً.',
      stepLabel: 'خطوة',
      enableLabel: 'تفعيل',
      disableLabel: 'تعطيل',
      moveUp: 'تحريك لأعلى',
      moveDown: 'تحريك لأسفل',
      editBtn: 'تعديل',
      saveEditBtn: 'حفظ',
      cancelEditBtn: 'إلغاء',
      removeBtn: 'حذف الخطوة',
      remainingRows: 'الصفوف المتبقية',
      excludedRows: 'المستبعدة',
      modifiedValues: 'قيم معدّلة',
      disabledBadge: 'معطّلة',
      columnLabel: 'العمود',
      valueLabel: 'القيمة',
      operatorLabel: 'المعامل',
      keepLabel: 'الاحتفاظ بـ',
      keepFirst: 'أول ظهور (first)',
      keepLast: 'آخر ظهور (last)',
      orderLabel: 'الترتيب',
      orderAsc: 'تصاعدي (asc)',
      orderDesc: 'تنازلي (desc)',
      newNameLabel: 'الاسم الجديد للعمود',
      targetFormatLabel: 'صيغة التاريخ المستهدفة',
      countryCodeLabel: 'رمز الدولة (اختياري)',
      strategyLabel: 'استراتيجية المعالجة',
      strategyValue: 'تعبئة بقيمة محددة',
      strategyDropRow: 'حذف الصف الفارغ',
      delimiterLabel: 'الفاصل',
      newColumnLabel: 'اسم العمود الجديد',
      newColumnsLabel: 'أسماء الأعمدة الجديدة (مفصولة بفاصلة)',
      columnsLabel: 'الأعمدة المراد دمجها (مفصولة بفاصلة)',
      leftColumnLabel: 'العمود الأيسر',
      rightColumnLabel: 'العمود الأيمن (أو اتركه فارغاً لقيمة ثابتة)',
      rightValueLabel: 'القيمة الثابتة اليمنى',
      thresholdLabel: 'نسبة التشابه (0.1 - 1.0)',
      recalculating: 'جاري إعادة حساب المعاينة...',
      operations: {
        trim: 'إزالة المسافات الزائدة',
        keep: 'الإبقاء على الصفوف المطابقة',
        exclude: 'استبعاد الصفوف المطابقة',
        deduplicate: 'حذف التكرار',
        sort_text: 'فرز نصي',
        sort_numeric: 'فرز رقمي',
        rename_column: 'إعادة تسمية عمود',
        delete_column: 'حذف عمود',
        normalize_date: 'توحيد صيغة التاريخ',
        normalize_phone: 'توحيد أرقام الهاتف',
        normalize_currency: 'توحيد العملات والأرقام',
        fill_missing: 'معالجة القيم المفقودة',
        split_column: 'تقسيم عمود',
        merge_columns: 'دمج أعمدة',
        computed_column: 'عمود محسوب',
        fuzzy_deduplicate: 'حذف التكرار الضبابي',
      },
      operators: {
        eq: 'يساوي (=)',
        neq: 'لا يساوي (≠)',
        gt: 'أكبر من (>)',
        gte: 'أكبر أو يساوي (≥)',
        lt: 'أصغر من (<)',
        lte: 'أصغر أو يساوي (≤)',
      },
    },
    preview: {
      title: 'جدول البيانات',
      subtitle: 'عاين تأثير الخطوات على البيانات قبل التصدير.',
      beforeTab: 'قبل',
      afterTab: 'بعد',
      diffTab: 'الفروقات',
      sideBySide: 'عرض متجاور',
      originalRows: 'الأصلي',
      finalRows: 'النتيجة',
      showingSample: 'عرض أول 20 صفاً',
      excludedBadge: 'مستبعد',
      modifiedBadge: 'معدّل',
      showExcluded: 'إظهار المستبعدة',
      hideExcluded: 'إخفاء المستبعدة',
      emptyResultTitle: 'تنبيه: تمت تصفية جميع الصفوف (0 صف متبقٍ)',
      emptyResultBody: 'سيتم طلب تأكيد صريح قبل تصدير ملف CSV يحتوي على العناوين فقط.',
      noPreviewYet: 'ستظهر مقارنة البيانات هنا بمجرد وجود خطوات فعّالة.',
      errorBannerTitle: 'تعذّر تنفيذ الخطة — يلزم تصحيح الخطأ قبل التصدير',
      stepPrefix: 'الخطوة رقم',
      columnPrefix: 'العمود',
      offendingValuesLabel: 'قيم غير متوافقة',
      rowPrefix: 'صف',
    },
    templates: {
      title: 'القوالب المحفوظة (0 استدعاء للذكاء الاصطناعي)',
      subtitle: 'احفظ خطوات التنظيف لتطبيقها فوراً على الملفات المتكررة.',
      saveBtn: 'حفظ كقالب',
      refreshBtn: 'تحديث',
      emptyList: 'لا توجد قوالب محفوظة بعد.',
      applyBtn: 'تطبيق القالب',
      applyingBtn: 'جاري التطبيق...',
      requiredCols: 'الأعمدة المطلوبة',
      stepsCount: 'خطوات',
      saveModalTitle: 'حفظ خطة التنظيف كقالب',
      saveModalDesc: 'يُحفظ هيكل الخطوات وأسماء الأعمدة فقط في قاعدة البيانات (0% من بيانات الملف).',
      templateNameLabel: 'اسم القالب',
      templateNamePlaceholder: 'مثال: تنظيف طلبات المتجر الأسبوعي',
      confirmSaveBtn: 'حفظ القالب',
      cancelBtn: 'إلغاء',
      savedSuccess: 'تم حفظ القالب بنجاح.',
      mappingModalTitle: 'ربط الأعمدة المطلوبة للجلسة الحالية',
      mappingModalDesc:
        'بعض الأعمدة المطلوبة في القالب غير موجودة بنفس الاسم في الملف الحالي. اختر العمود البديل لهذه الجلسة فقط (لن يتغير القالب المحفوظ):',
      missingColumnLabel: 'العمود المطلوب في القالب',
      selectReplacementPlaceholder: 'اختر العمود البديل من الملف...',
      applyWithMappingBtn: 'تطبيق بالربط المحدد',
    },
    exportSection: {
      exportBtn: '5. تصدير الملف',
      exportingBtn: 'جاري تجهيز الملف...',
      formatLabel: 'صيغة التصدير',
      blockedHint: 'التصدير معطّل حتى يتم حل خطأ الخطة الموضح أعلاه.',
      confirmEmptyTitle: 'تأكيد تصدير ملف بدون صفوف',
      confirmEmptyBody:
        'أدت خطوات التصفية الحالية إلى إزالة جميع الصفوف (0 صف متبقٍ). هل تريد تصدير ملف CSV يحتوي على أسماء الأعمدة فقط؟',
      confirmEmptyBtn: 'نعم، صدّر العناوين فقط',
      cancelBtn: 'تراجع',
    },
    errors: {
      EMPTY_FILE: 'الملف فارغ أو لا يحتوي على صفوف بيانات صالحة.',
      DUPLICATE_HEADERS: 'يوجد أسماء أعمدة مكررة في الملف. يجب أن يكون لكل عمود اسم فريد.',
      UNREADABLE_CSV: 'تعذّر قراءة ملف CSV. تأكد من سلامة التنسيق والترميز (UTF-8).',
      UNREADABLE_FILE: 'تعذّر قراءة الملف. تأكد من سلامة التنسيق.',
      UNSUPPORTED_FILE_FORMAT: 'صيغة الملف غير مدعومة. الصيغ المدعومة هي CSV و XLSX و JSON.',
      SHEET_NOT_FOUND: 'ورقة العمل المحددة غير موجودة في ملف Excel.',
      FILE_TOO_LARGE: 'حجم الملف يتجاوز الحد المسموح به (5 ميجابايت).',
      LLM_UNAVAILABLE: 'خدمة الذكاء الاصطناعي غير متاحة حالياً. ملفك ما زال محفوظاً في الجلسة.',
      TEMPLATE_NAME_EXISTS: 'يوجد قالب محفوظ بهذا الاسم بالفعل. اختر اسماً آخر.',
      NETWORK_ERROR: 'تعذّر الاتصال بالخادم. تأكد من تشغيل الباك-إند على المنفذ 3001.',
    },
  },
  en: {
    appTitle: 'SheetFlow AI',
    appSubtitle: 'Deterministic CSV cleaning with strict schema-only AI privacy',
    privacyBadge: '0% of CSV data rows sent to AI',
    privacyInspectorBtn: 'What AI Sees',
    newSession: 'New Session',
    langToggleLabel: 'العربية',
    skipToContent: 'Skip to main content',
    nav: {
      upload: 'Upload & Start',
      workspace: 'Pipeline Studio',
      templates: 'Recipes Library',
    },
    stepsNav: [
      '1. Upload CSV',
      '2. Instruct or Template',
      '3. Edit Steps',
      '4. Compare Preview',
      '5. Export & Save',
    ],
    hero: {
      headline: 'Turn Arabic or English commands into deterministic data pipelines',
      subheadline:
        'A precision data studio that compiles natural language into editable, auditable cleaning steps — 0% of your rows ever reach AI.',
      resumeBanner: 'Active session in progress:',
      resumeBtn: 'Return to Pipeline Studio',
      demoTitle: 'Try Live Demo Dataset',
      demoStandardLabel: 'Store Orders Sample (orders-sample.csv)',
      demoStandardDesc: '5 rows with extra whitespace, cancelled orders, and duplicates',
      demoRenamedLabel: 'Renamed Columns Sample (orders-renamed-sample.csv)',
      demoRenamedDesc: 'Test zero-AI template column mapping across schemas',
      demoLoading: 'Loading sample...',
      architectureTitle: 'Zero-Row Privacy Guarantee',
      architectureLocalTitle: 'Data rows stay inside your session',
      architectureLocalDesc: 'Cell values and customer records are never transmitted to Gemini.',
      architectureAiTitle: 'Schema-only metadata sent to AI',
      architectureAiDesc: 'Only column names and inferred types are shared to compile deterministic steps.',
    },
    privacyModal: {
      title: '0% Data Privacy Inspector: What AI Sees',
      subtitle: 'Live inspection of the exact JSON payload sent to Gemini during instruction parsing.',
      rowsSentLabel: 'Data rows sent to AI',
      columnsSentLabel: 'Columns sent (Schema only)',
      payloadLabel: 'Exact Gemini Request Payload (JSON)',
      noSessionNotice: 'Upload a CSV or load a Live Demo dataset to inspect the live schema payload.',
      localVaultLabel: 'Kept in local session only (0% shared with AI)',
      localVaultDesc: 'All row values, names, amounts, and notes execute deterministically on the engine.',
      closeBtn: 'Close',
    },
    workspaceEmpty: {
      title: 'No active CSV file in this session',
      body: 'Upload a CSV from the start page or load a Live Demo sample below to open the studio.',
      goUploadBtn: 'Go to Upload Stage',
    },
    upload: {
      title: '1. Upload Data File',
      subtitle: 'Upload a CSV, Excel (.xlsx), or JSON file (max 5 MB). Your original dataset is never mutated.',
      dropzoneTitle: 'Drag and drop your CSV, Excel, or JSON file here, or browse from your device',
      dropzoneHint: 'Leading zeros in ID columns are automatically preserved as text.',
      chooseFile: 'Choose File',
      uploading: 'Parsing file and inferring column types...',
      fileSummary: 'Active File',
      rowsLabel: 'Total Rows',
      columnsLabel: 'Detected Columns',
      typeText: 'text',
      typeNumber: 'number',
      sampleTitle: 'Original Data Sample',
      replaceFile: 'Upload Different File',
      sheetLabel: 'Sheet',
    },
    instruction: {
      title: '2. Natural Language Instructions',
      subtitle: 'Describe what to clean in Arabic or English. Only column names and types are sent to the AI.',
      placeholder:
        'Example: Exclude cancelled orders, deduplicate by order_id keeping the first occurrence, and sort amount descending.',
      generateBtn: 'Generate Steps',
      generatingBtn: 'Interpreting instruction...',
      runBtn: 'Run',
      runningBtn: 'Running...',
      dismissBtn: 'Dismiss',
      clarificationTitle: 'Clarification Needed',
      clarificationHint: 'Refine your instruction above with the missing details and try again.',
      unsupportedTitle: 'Unsupported Operation',
      outageTitle: 'AI Service Temporarily Unavailable',
      outageBody:
        'Your uploaded CSV is still safely stored in this session. You can retry or apply a saved template without AI.',
      retryBtn: 'Retry',
      useTemplateBtn: 'Go to Saved Templates',
      orDivider: 'Or apply a saved template below (0 LLM calls)',
    },
    editor: {
      title: 'Pipeline Steps',
      subtitle: 'Toggle, edit, or reorder steps — recalculates live.',
      stepsBtn: 'Steps',
      closeDrawer: 'Close steps drawer',
      emptyState: 'No steps yet. Run a command or apply a template.',
      stepLabel: 'Step',
      enableLabel: 'Enable',
      disableLabel: 'Disable',
      moveUp: 'Move Up',
      moveDown: 'Move Down',
      editBtn: 'Edit',
      saveEditBtn: 'Save',
      cancelEditBtn: 'Cancel',
      removeBtn: 'Remove Step',
      remainingRows: 'Remaining',
      excludedRows: 'Excluded',
      modifiedValues: 'Modified',
      disabledBadge: 'Disabled',
      columnLabel: 'Column',
      valueLabel: 'Value',
      operatorLabel: 'Operator',
      keepLabel: 'Keep',
      keepFirst: 'First occurrence',
      keepLast: 'Last occurrence',
      orderLabel: 'Order',
      orderAsc: 'Ascending (asc)',
      orderDesc: 'Descending (desc)',
      newNameLabel: 'New column name',
      targetFormatLabel: 'Target date format',
      countryCodeLabel: 'Country code (optional)',
      strategyLabel: 'Missing value strategy',
      strategyValue: 'Fill with value',
      strategyDropRow: 'Drop empty row',
      delimiterLabel: 'Delimiter',
      newColumnLabel: 'New column name',
      newColumnsLabel: 'New columns (comma-separated)',
      columnsLabel: 'Columns to merge (comma-separated)',
      leftColumnLabel: 'Left column',
      rightColumnLabel: 'Right column (optional)',
      rightValueLabel: 'Right constant value',
      thresholdLabel: 'Similarity threshold (0.1 - 1.0)',
      recalculating: 'Recalculating preview...',
      operations: {
        trim: 'Trim Whitespace',
        keep: 'Keep Matching Rows',
        exclude: 'Exclude Matching Rows',
        deduplicate: 'Deduplicate',
        sort_text: 'Sort Text',
        sort_numeric: 'Sort Numeric',
        rename_column: 'Rename Column',
        delete_column: 'Delete Column',
        normalize_date: 'Normalize Date',
        normalize_phone: 'Normalize Phone',
        normalize_currency: 'Normalize Currency',
        fill_missing: 'Fill Missing Values',
        split_column: 'Split Column',
        merge_columns: 'Merge Columns',
        computed_column: 'Computed Column',
        fuzzy_deduplicate: 'Fuzzy Deduplicate',
      },
      operators: {
        eq: 'Equals (=)',
        neq: 'Not Equals (≠)',
        gt: 'Greater Than (>)',
        gte: 'Greater or Equal (≥)',
        lt: 'Less Than (<)',
        lte: 'Less or Equal (≤)',
      },
    },
    preview: {
      title: 'Data Table',
      subtitle: 'Inspect processed rows and inline diffs before exporting.',
      beforeTab: 'Before',
      afterTab: 'After',
      diffTab: 'Diff',
      sideBySide: 'Side-by-Side',
      originalRows: 'Original',
      finalRows: 'Final',
      showingSample: 'Showing up to 20 rows',
      excludedBadge: 'Excluded',
      modifiedBadge: 'Modified',
      showExcluded: 'Show excluded',
      hideExcluded: 'Hide excluded',
      emptyResultTitle: 'Warning: All rows filtered out (0 rows remaining)',
      emptyResultBody: 'Explicit confirmation will be required before exporting a headers-only CSV.',
      noPreviewYet: 'Before/After comparison will appear once active steps are evaluated.',
      errorBannerTitle: 'Plan Validation Error — Fix before exporting',
      stepPrefix: 'Step',
      columnPrefix: 'Column',
      offendingValuesLabel: 'Offending values',
      rowPrefix: 'Row',
    },
    templates: {
      title: 'Saved Templates (0 LLM Calls)',
      subtitle: 'Save active steps to reuse deterministically on recurring CSV files.',
      saveBtn: 'Save as Template',
      refreshBtn: 'Refresh',
      emptyList: 'No saved templates yet.',
      applyBtn: 'Apply Template',
      applyingBtn: 'Applying...',
      requiredCols: 'Required columns',
      stepsCount: 'steps',
      saveModalTitle: 'Save Cleaning Plan as Template',
      saveModalDesc: 'Only step definitions and column names are saved in PostgreSQL (0% file data).',
      templateNameLabel: 'Template Name',
      templateNamePlaceholder: 'e.g., Weekly Store Orders Cleanup',
      confirmSaveBtn: 'Save Template',
      cancelBtn: 'Cancel',
      savedSuccess: 'Template saved successfully.',
      mappingModalTitle: 'Session-Only Column Mapping Required',
      mappingModalDesc:
        'Some required template columns are missing in the current CSV. Choose replacement columns for this session only (the saved template remains unchanged):',
      missingColumnLabel: 'Template Column',
      selectReplacementPlaceholder: 'Select column from uploaded CSV...',
      applyWithMappingBtn: 'Apply with Mapping',
    },
    exportSection: {
      exportBtn: '5. Export File',
      exportingBtn: 'Preparing download...',
      formatLabel: 'Export format',
      blockedHint: 'Export is disabled until the plan error above is resolved.',
      confirmEmptyTitle: 'Confirm Headers-Only CSV Export',
      confirmEmptyBody:
        'The current filters removed all rows (0 rows remaining). Do you want to export a CSV containing headers only?',
      confirmEmptyBtn: 'Yes, Export Headers Only',
      cancelBtn: 'Cancel',
    },
    errors: {
      EMPTY_FILE: 'The uploaded file is empty or has no data rows.',
      DUPLICATE_HEADERS: 'Duplicate column headers detected. Every column header must be unique.',
      UNREADABLE_CSV: 'Unable to parse CSV file. Check formatting and UTF-8 encoding.',
      UNREADABLE_FILE: 'Unable to parse the uploaded file. Check formatting.',
      UNSUPPORTED_FILE_FORMAT: 'Unsupported file format. Supported formats are .csv, .xlsx, and .json.',
      SHEET_NOT_FOUND: 'The selected worksheet was not found in the Excel workbook.',
      FILE_TOO_LARGE: 'File size exceeds the 5 MB limit.',
      LLM_UNAVAILABLE: 'AI service is currently unavailable. Your file remains intact in the session.',
      TEMPLATE_NAME_EXISTS: 'A template with this name already exists. Please choose another name.',
      NETWORK_ERROR: 'Unable to connect to the backend server on port 3001.',
    },
  },
};

export function formatApiError(
  payload: SheetFlowApiErrorPayload,
  locale: Locale,
): string {
  const t = translations[locale];
  const baseMessage = t.errors[payload.code] || payload.message;
  const parts: string[] = [];

  if (typeof payload.stepIndex === 'number') {
    parts.push(`${t.preview.stepPrefix} ${payload.stepIndex + 1}`);
  }
  if (payload.column) {
    parts.push(`${t.preview.columnPrefix}: "${payload.column}"`);
  }

  if (parts.length > 0) {
    return `[${parts.join(' • ')}] ${baseMessage}`;
  }
  return baseMessage;
}
