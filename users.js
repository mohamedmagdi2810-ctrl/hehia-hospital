/**
 * ============================================================================
 * ملف المستخدمين والصلاحيات - مستشفى ههيا المركزي
 * ============================================================================
 * أضف هنا اليوزرات والباسوردات حسب الدرجة الوظيفية والقسم:
 *   - username  : اسم المستخدم للدخول
 *   - password  : كلمة المرور
 *   - fullName  : الاسم أو المسمى الوظيفي الظاهر داخل النظام
 *   - deptId    : كود القسم (emergency, internal, dialysis, pediatrics, obgyn, surgery, ortho, dental, ophthalmology, burns, icu, nicu, labs, bloodbank, radiology, all)
 *   - attendance: 'present' (شغال حالياً) أو 'absent' (غائب)
 *   - active    : true (مفعل) أو false (موقوف)
 */

const HOSPITAL_USERS = {
  // ==================== 1. الإدارة والمديرون ====================
  admins: [
    {
      id: 'adm_1',
      username: 'admin',
      password: '123',
      fullName: 'د. هبة الضريبي (مديرة المستشفى)',
      role: 'admin',
      jobTitle: 'مديرة المستشفى',
      deptId: 'all',
      attendance: 'present',
      active: true
    }
  ],

  // ==================== 2. الأطباء (مقسمين حسب القسم) ====================
  doctors: [
    {
      id: 'doc_1',
      username: 'doctor',
      password: '123',
      fullName: 'طبيب مناوب',
      role: 'doctor',
      jobTitle: 'طبيب مقيم / أخصائي',
      deptId: 'all',
      attendance: 'present',
      active: true
    }
  ],

  // ==================== 3. هيئة التمريض (مقسمين حسب القسم) ====================
  nurses: [
    {
      id: 'nur_head',
      username: 'head.nurse',
      password: '123',
      fullName: 'رئيسة التمريض',
      role: 'nurse',
      jobTitle: 'رئيسة التمريض',
      deptId: 'all',
      attendance: 'present',
      active: true
    },
    {
      id: 'nur_1',
      username: 'nurse',
      password: '123',
      fullName: 'تمريض المناوبة',
      role: 'nurse',
      jobTitle: 'هيئة التمريض',
      deptId: 'emergency',
      attendance: 'present',
      active: true
    }
  ]
};

function getAllDefinedUsers() {
  return [
    ...(HOSPITAL_USERS.admins || []),
    ...(HOSPITAL_USERS.doctors || []),
    ...(HOSPITAL_USERS.nurses || [])
  ];
}
