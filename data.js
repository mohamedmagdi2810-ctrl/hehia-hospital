const STORAGE_KEY = 'hehia_hospital_portal_v3';

const DEFAULT_DATA = {
  users: typeof getAllDefinedUsers === 'function' ? getAllDefinedUsers() : [],
  departments: [
    {
      id: 'emergency',
      name: 'الاستقبال والطوارئ',
      status: 'available',
      hours: '24 ساعة',
      is24h: true,
      doctor: 'أخصائي طوارئ مناوب',
      waitTime: 'فوري حسب الأولوية',
      location: 'المبنى الرئيسي - الدور الأرضي (مدخل الطوارئ)',
      totalBeds: 20,
      occupiedBeds: 12,
      keywords: 'طوارئ استقبال حوادث غرز سموم جلطات سكتة قلب'
    },
    {
      id: 'internal',
      name: 'الباطنة',
      status: 'available',
      hours: '9 ص - 9 م',
      is24h: false,
      doctor: 'أخصائي باطنة مناوب',
      waitTime: '15 دقيقة',
      location: 'مبنى العيادات - الدور الأول',
      totalBeds: 24,
      occupiedBeds: 18,
      keywords: 'باطنة سكر ضغط معدة كبد'
    },
    {
      id: 'dialysis',
      name: 'الكلى والغسيل الكلوي',
      status: 'busy',
      hours: '7 ص - 11 م',
      is24h: false,
      doctor: 'أخصائي كلى مناوب',
      waitTime: '30 دقيقة (حسب جدول الجلسات)',
      location: 'مبنى الكلى - الدور الأرضي',
      totalBeds: 30,
      occupiedBeds: 26,
      keywords: 'كلى غسيل كلوي فشل كلوي مغص'
    },
    {
      id: 'pediatrics',
      name: 'الأطفال',
      status: 'available',
      hours: '24 ساعة',
      is24h: true,
      doctor: 'أخصائي أطفال مناوب',
      waitTime: '10 دقائق',
      location: 'الدور الثاني - جناح الأطفال',
      totalBeds: 18,
      occupiedBeds: 11,
      keywords: 'اطفال أطفال رضيع حرارة'
    },
    {
      id: 'obgyn',
      name: 'النساء والتوليد (استقبال النسا)',
      status: 'available',
      hours: '24 ساعة',
      is24h: true,
      doctor: 'أخصائي نساء وتوليد مناوب',
      waitTime: '15 دقيقة',
      location: 'الدور الثاني - يمين المصعد (استقبال النسا بالدور الأرضي)',
      totalBeds: 22,
      occupiedBeds: 14,
      keywords: 'نساء نسا ولادة توليد استقبال النسا حوامل'
    },
    {
      id: 'surgery',
      name: 'الجراحة العامة',
      status: 'busy',
      hours: '9 ص - 5 م',
      is24h: false,
      doctor: 'أخصائي جراحة مناوب',
      waitTime: '35 دقيقة',
      location: 'مبنى العمليات - الدور الثالث',
      totalBeds: 20,
      occupiedBeds: 17,
      keywords: 'جراحة عامة غرز عمليات خياطة'
    },
    {
      id: 'ortho',
      name: 'العظام',
      status: 'unavailable',
      hours: 'يعود غداً 9 ص',
      is24h: false,
      doctor: 'عيادة الغد: أخصائي عظام',
      waitTime: 'غير متاح حالياً (الطوارئ تستقبل الكسور)',
      location: 'مبنى العيادات - الدور الأرضي',
      totalBeds: 14,
      occupiedBeds: 9,
      keywords: 'عظام كسور جبس مفاصل'
    },
    {
      id: 'dental',
      name: 'الأسنان',
      status: 'available',
      hours: '9 ص - 2 م',
      is24h: false,
      doctor: 'طبيب أسنان مناوب',
      waitTime: '20 دقيقة',
      location: 'مبنى العيادات - الدور الأول (غرفة 104)',
      totalBeds: 4,
      occupiedBeds: 2,
      keywords: 'اسنان أسنان خلع حشو ضرس'
    },
    {
      id: 'ophthalmology',
      name: 'الرمد (العيون)',
      status: 'available',
      hours: '9 ص - 3 م',
      is24h: false,
      doctor: 'أخصائي رمد مناوب',
      waitTime: '25 دقيقة',
      location: 'مبنى العيادات - الدور الثاني (غرفة 202)',
      totalBeds: 6,
      occupiedBeds: 3,
      keywords: 'رمد عيون نظر كشف عين'
    },
    {
      id: 'burns',
      name: 'مركز ههيا للحروق والتجميل',
      status: 'available',
      hours: '24 ساعة',
      is24h: true,
      doctor: 'أخصائي حروق وتجميل مناوب',
      waitTime: 'فوري للحالات الحرجة',
      location: 'مبنى مركز الحروق الملحق - الدور الأرضي والأول',
      totalBeds: 28,
      occupiedBeds: 19,
      keywords: 'حروق تجميل عزل مركز الحروق'
    },
    {
      id: 'icu',
      name: 'العناية المركزة (ICU)',
      status: 'busy',
      hours: '24 ساعة',
      is24h: true,
      doctor: 'أخصائي عناية مركزة مناوب',
      waitTime: 'حالات حرجة فقط',
      location: 'المبنى الرئيسي - الدور الثالث',
      totalBeds: 16,
      occupiedBeds: 14,
      keywords: 'عناية مركزة حرجة تنفس صناعي'
    },
    {
      id: 'nicu',
      name: 'المبتسرين والحضانات',
      status: 'available',
      hours: '24 ساعة',
      is24h: true,
      doctor: 'أخصائي مبتسرين مناوب',
      waitTime: 'حسب توفر الحضانة',
      location: 'الدور الثاني - بجوار قسم الأطفال',
      totalBeds: 18,
      occupiedBeds: 13,
      keywords: 'حضانات مبتسرين حديثي الولادة'
    },
    {
      id: 'labs',
      name: 'معامل التحاليل الطبية',
      status: 'available',
      hours: '24 ساعة (للطوارئ) / 8 ص - 2 م للعيادات',
      is24h: true,
      doctor: 'أخصائي تحاليل طبية',
      waitTime: '15 - 45 دقيقة',
      location: 'الدور الأرضي - الممر الأيسر',
      totalBeds: 0,
      occupiedBeds: 0,
      keywords: 'تحاليل معمل دم بول وظائف كبد كلى'
    },
    {
      id: 'bloodbank',
      name: 'بنك الدم',
      status: 'available',
      hours: '24 ساعة',
      is24h: true,
      doctor: 'أخصائي بنك الدم',
      waitTime: 'فوري لحالات الطوارئ',
      location: 'الدور الأرضي - بجوار المعمل',
      totalBeds: 0,
      occupiedBeds: 0,
      keywords: 'دم بنك الدم تبرع فصائل بلازما'
    },
    {
      id: 'radiology',
      name: 'الأشعة التشخيصية (عادية ومقطعية)',
      status: 'available',
      hours: '24 ساعة',
      is24h: true,
      doctor: 'أخصائي أشعة تشخيصية',
      waitTime: '20 دقيقة',
      location: 'الدور الأرضي - أمام الطوارئ',
      totalBeds: 0,
      occupiedBeds: 0,
      keywords: 'اشعة أشعة مقطعية سونار رنين'
    }
  ],
  services: [
    { id: 's1', name: 'جلسات الغسيل الكلوي الصباحية', deptId: 'dialysis', location: 'مبنى الكلى - الدور الأرضي', hours: '7 ص - 3 م', status: 'available' },
    { id: 's2', name: 'جلسات الغسيل الكلوي المسائية', deptId: 'dialysis', location: 'مبنى الكلى - الدور الأرضي', hours: '4 م - 11 م', status: 'busy' },
    { id: 's3', name: 'الأشعة المقطعية (CT)', deptId: 'radiology', location: 'الدور الأرضي - وحدة الأشعة', hours: '24 ساعة', status: 'available' },
    { id: 's4', name: 'تحاليل الطوارئ السريعة', deptId: 'labs', location: 'الدور الأرضي - المعمل', hours: '24 ساعة', status: 'available' },
    { id: 's5', name: 'عيادة الأسنان الصباحية', deptId: 'dental', location: 'العيادات - الدور الأول', hours: '9 ص - 2 م', status: 'available' },
    { id: 's6', name: 'عيادة الرمد وكشف قاع العين', deptId: 'ophthalmology', location: 'العيادات - الدور الثاني', hours: '9 ص - 3 م', status: 'available' }
  ],
  patients: [],
  emergencyServices: [
    {
      title: 'حالات توقف القلب والإنعاش',
      desc: 'تدخل فوري لإنعاش القلب والرئتين (CPR) وجهاز الصدمات الكهربائية داخل غرفة الإنعاش.',
      urgency: 'حرجة - فورية'
    },
    {
      title: 'ألم الصدر (Chest Pain) والجلطات',
      desc: 'عمل رسم قلب فوري (ECG) وإنزيمات قلب لتشخيص الذبحة الصدرية أو الجلطات القلبية مبكراً.',
      urgency: 'حرجة - فورية'
    },
    {
      title: 'تقييم السكتة الدماغية',
      desc: 'فحص عصبي عاجل وأشعة مقطعية على المخ لتحديد نوع الجلطة أو النزيف في الساعات الذهبية الأولى.',
      urgency: 'حرجة - فورية'
    },
    {
      title: 'حالات صعوبة التنفس',
      desc: 'توفير الأكسجين الفوري، جلسات استنشاق (نيبولايزر)، والتعامل مع أزمات الربو والالتهاب الرئوي.',
      urgency: 'طارئة - عاجلة'
    },
    {
      title: 'حالات الحوادث والإصابات',
      desc: 'تقييم الإصابات المتعددة، إيقاف النزيف، تثبيت الكسور، وعمل الأشعة اللازمة.',
      urgency: 'طارئة - عاجلة'
    },
    {
      title: 'السقوط من المرتفعات',
      desc: 'فحص العمود الفقري والحوض والبطن بالسونار والأشعة لاستبعاد النزيف الداخلي والكسور.',
      urgency: 'حرجة - فورية'
    },
    {
      title: 'الغرز الجراحية وإيقاف النزيف',
      desc: 'تنظيف وتعقيم الجروح القطعية وعمل الغرز الجراحية وتطعيم التيتانوس عند الحاجة.',
      urgency: 'متوسطة - هامة'
    },
    {
      title: 'حالات السموم والتسمم',
      desc: 'غسيل المعدة، إعطاء الترياق المناسب، ومراقبة العلامات الحيوية لحالات التسمم الدوائي أو الغذائي.',
      urgency: 'طارئة - عاجلة'
    },
    {
      title: 'نوبات التشنج',
      desc: 'إعطاء مضادات التشنجات الفورية وتأمين مجرى التنفس والبحث عن السبب الطبي للنوبة.',
      urgency: 'طارئة - عاجلة'
    },
    {
      title: 'المغص الكلوي الحاد',
      desc: 'تسكين الألم الحاد بالمحاليل والمسكنات الوريدية وعمل تحاليل وسونار على المسالك البولية.',
      urgency: 'متوسطة - هامة'
    },
    {
      title: 'حالات السكر والضغط المرتفع والمنخفض',
      desc: 'قياس السكر والضغط الفوري وضبطهما بالأنسولين أو الجلوكوز الوريدي أو خافضات الضغط.',
      urgency: 'طارئة - عاجلة'
    },
    {
      title: 'استقبال طوارئ الحروق والنسا',
      desc: 'التعامل الأولي مع الحروق وتقييم طوارئ الحمل والولادة بالتنسيق مع مركز الحروق وقسم النسا.',
      urgency: 'طارئة - عاجلة'
    }
  ],
  patientDuties: [
    {
      title: '1. عند الدخول والاستقبال',
      items: [
        'إحضار بطاقة الرقم القومي للمريض أو المرافق (أو شهادة الميلاد للأطفال).',
        'إبلاغ موظف الاستقبال بالأعراض بدقة وأي أمراض مزمنة أو حساسية أدوية.',
        'قص تذكرة الكشف من شباك التذاكر والتوجه للقسم الموضح على اللوحة.'
      ]
    },
    {
      title: '2. واجبات المرافق داخل الطوارئ',
      items: [
        'يُسمح بمرافق واحد فقط مع المريض داخل غرفة الكشف لمنع التزاحم.',
        'الالتزام الكامل بمساحة الانتظار وعدم الوقوف أمام غرف الإنعاش أو العمليات.',
        'الهدوء والتعاون مع فريق التمريض والأمن الطبي لسرعة إنقاذ الحالات الحرجة.'
      ]
    },
    {
      title: '3. نظام الأولويات والزيارة',
      items: [
        'الدخول في الطوارئ يتم حسب خطورة الحالة (Triage) وليس بأسبقية الحضور.',
        'الالتزام بمواعيد الزيارة الرسمية في الأقسام الداخلية والعناية المركزة.',
        'ممنوع تماماً التدخين أو إحضار مأكولات مخالفة لتعليمات الطبيب داخل الأقسام.'
      ]
    }
  ],
  shiftSchedule: [],
  triageLevels: [
    { key: 'critical', title: 'حالة حرجة (فورية)', desc: 'خطر على الحياة، يتطلب تدخلاً فورياً (علاج في غضون ثوانٍ)', cls: 'triage-critical' },
    { key: 'urgent', title: 'حالة طارئة (عاجلة)', desc: 'مهدد للحياة إذا لم يعالج بسرعة (علاج في غضون 15 دقيقة)', cls: 'triage-urgent' },
    { key: 'moderate', title: 'حالة متوسطة (هامة)', desc: 'قد تتدهور الحالة وتصبح خطيرة (علاج في غضون 30-60 دقيقة)', cls: 'triage-moderate' },
    { key: 'stable', title: 'حالة مستقرة (أقل استعجالاً)', desc: 'غير مهددة للحياة (علاج في غضون ساعتين)', cls: 'triage-stable' },
    { key: 'routine', title: 'حالة غير طارئة (روتينية)', desc: 'يمكن علاجها في العيادات الخارجية (قد تتطلب وقتاً أطول)', cls: 'triage-routine' }
  ],
  guidelines: [
    { step: 1, title: 'التسجيل عند الوصول', desc: 'أبلغ موظف الاستقبال ببياناتك وحالتك فور الوصول.' },
    { step: 2, title: 'الفرز الأولي', desc: 'يتم قياس العلامات الحيوية لتحديد مستوى خطورة حالتك.' },
    { step: 3, title: 'فهم نظام الأولويات', desc: 'الأولوية دائماً للحالات الأشد خطورة وليس لأسبقية الوصول.' },
    { step: 4, title: 'الانتظار في المنطقة المخصصة', desc: 'يرجى الالتزام بمكانك ومتابعة شاشة النداء.' }
  ]
};

// Sync users from js/users.js so any user edited in users.js works immediately
const Store = {
  load() {
    const fileUsers = typeof getAllDefinedUsers === 'function' ? getAllDefinedUsers() : [];
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const init = structuredClone(DEFAULT_DATA);
        init.users = fileUsers;
        return init;
      }
      const parsed = JSON.parse(raw);
      // Merge any newly added users from js/users.js by username
      const existingMap = new Map((parsed.users || []).map((u) => [u.username, u]));
      fileUsers.forEach((fu) => {
        if (!existingMap.has(fu.username)) {
          existingMap.set(fu.username, fu);
        } else {
          // Keep name, password & jobTitle synced with users.js edits
          const cur = existingMap.get(fu.username);
          cur.fullName = fu.fullName;
          cur.password = fu.password;
          cur.role = fu.role;
          cur.deptId = fu.deptId;
          cur.jobTitle = fu.jobTitle;
        }
      });
      parsed.users = Array.from(existingMap.values());
      return parsed;
    } catch {
      const fallback = structuredClone(DEFAULT_DATA);
      fallback.users = fileUsers;
      return fallback;
    }
  },
  save(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  },
  reset() {
    const fresh = structuredClone(DEFAULT_DATA);
    fresh.users = typeof getAllDefinedUsers === 'function' ? getAllDefinedUsers() : [];
    this.save(fresh);
    return fresh;
  }
};
