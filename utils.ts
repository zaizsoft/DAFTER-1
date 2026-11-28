
import { WEEKLY_SCHEDULE, ALL_LESSONS, ALL_LESSONS_BY_TERM } from './constants';
import { WeeklySlot, Lesson, TermKey, PostponedSession } from './types';

export const formatDate = (date: Date): string => {
  return date.toLocaleDateString('ar-DZ', { year: 'numeric', month: '2-digit', day: '2-digit' });
};

export const getDayName = (date: Date): string => {
  return date.toLocaleDateString('ar-DZ', { weekday: 'long' });
};

/**
 * ترتيب الحصص حسب التوقيت الصباحي والمسائي
 */
export const getTimeSortValue = (timeStr: string): number => {
  const match = timeStr.match(/^(\d{1,2}):(\d{2})/);
  if (!match) return 0;
  let hour = parseInt(match[1], 10);
  const min = parseInt(match[2], 10);
  // في التوقيت المدرسي بالجزائر، 01:00 إلى 06:00 تمثل الفترة المسائية (13:00 إلى 18:00)
  if (hour >= 1 && hour <= 6) {
    hour += 12;
  }
  return hour * 60 + min;
};

/**
 * تحويل التوقيت إلى نظام الـ 24 ساعة المعتمد رسمياً في الجداول المدرسية
 * مثل: "12:00 - 01:00" -> "12:00 - 13:00"
 * "01:00 - 02:00" -> "13:00 - 14:00"
 * "02:00 - 03:00" -> "14:00 - 15:00"
 * "04:00 - 05:00" -> "16:00 - 17:00"
 */
export const formatTimeTo24Hour = (timeStr: string): string => {
  if (!timeStr) return '';
  const parts = timeStr.split('-').map(p => p.trim());
  if (parts.length === 0) return timeStr;

  const convertSingleTime = (t: string): string => {
    const match = t.match(/^(\d{1,2}):(\d{2})$/);
    if (!match) return t;
    let hour = parseInt(match[1], 10);
    const min = match[2];
    
    // في النظام المدرسي بالجزائر، الساعات المسائية (01:00 حتى 06:00) تمثل (13:00 حتى 18:00)
    if (hour >= 1 && hour <= 6) {
      hour += 12;
    }
    return `${hour.toString().padStart(2, '0')}:${min}`;
  };

  if (parts.length === 1) {
    return convertSingleTime(parts[0]);
  }
  return `${convertSingleTime(parts[0])} - ${convertSingleTime(parts[1])}`;
};

/**
 * تنسيق خانة الفوج في الدفتر اليومي
 * تُعرض في الخانة صيغة مثل "4 ( أ )" أو "2 ( ب )" بدلاً من كتابة "السنة 4 (أ)"
 */
export const formatGroupForDailySheet = (row: { gradeSection?: string; section?: string; grade?: string }): string => {
  const grade = row.grade;
  const sec = row.section;

  // إذا توفر المستوى والقسم مباشرة
  if (grade && sec) {
    const cleanSection = sec === '1' ? 'أ' : sec === '2' ? 'ب' : sec.trim();
    return `${grade} ( ${cleanSection} )`;
  }

  const str = (row.gradeSection || '').replace(/^السنة\s*/, '').trim();
  if (str) {
    // مطابقة صيغ مثل "4 (أ)" أو "4 ( أ )" أو "4(أ)"
    const match = str.match(/^([1-5])\s*\(\s*(.*?)\s*\)$/);
    if (match) {
      let s = match[2].trim();
      if (s === '1') s = 'أ';
      if (s === '2') s = 'ب';
      return `${match[1]} ( ${s} )`;
    }
    if (str.includes('أولى') || str.includes('الاولى')) return `1 ( ${str.includes('ب') ? 'ب' : 'أ'} )`;
    if (str.includes('ثانية') || str.includes('الثانية')) return `2 ( ${str.includes('ب') ? 'ب' : 'أ'} )`;
    if (str.includes('ثالثة') || str.includes('الثالثة')) return `3 ( ${str.includes('ب') ? 'ب' : 'أ'} )`;
    if (str.includes('رابعة') || str.includes('الرابعة')) return `4 ( ${str.includes('ب') ? 'ب' : 'أ'} )`;
    if (str.includes('خامسة') || str.includes('الخامسة')) return `5 ( ${str.includes('ب') ? 'ب' : 'أ'} )`;
    return str;
  }

  return '4 ( أ )';
};

/**
 * التحقق مما إذا كان الدرس حصة إدماجية (يدعم الهمزة أو بدونها: إدماجية / ادماجية)
 */
export const isIntegrationLesson = (lesson?: Lesson | null): boolean => {
  if (!lesson?.topic) return false;
  return lesson.topic.includes('إدماجية') || lesson.topic.includes('ادماجية') || lesson.topic.includes('دماجية');
};

/**
 * تحديد الدرس المناسب للحصة مع مراعاة الفصل/الميدان، الحصص المؤجلة، وحذف حصص الإدماج التعويضية:
 * 1. في العطل المدرسية: تؤجل الحصص دون حذف الحصص الإدماجية الأولى أو الثانية، وتستأنف فور انتهاء العطلة.
 * 2. في حالات الندوة أو المنافسة الرياضية أو التأجيل العادي:
 *    - إذا كانت الحصة المؤجلة حصة عادية: تُعاد برمجتها في الحصة الموالية للقسم وتُحذف أول حصة إدماجية قادمة من الترتيب.
 *    - إذا كانت الحصة المؤجلة أصلاً حصة إدماجية: تُحذف نهائياً ويواصل القسم برنامجه بالدرس الموالي لأن الحصة الإدماجية لا تُعاد.
 */
export const getLessonForSlot = (
  slot: WeeklySlot,
  startDate: Date,
  targetDate: Date,
  meetingsState: Record<string, 'completed' | 'incomplete'>,
  termKey: TermKey = '1',
  postponedSessions?: PostponedSession[]
): { lesson: Lesson, isIncomplete: boolean } => {
  const lessonsForTerm = ALL_LESSONS_BY_TERM[termKey] || ALL_LESSONS_BY_TERM['1'];
  const originalLessons = lessonsForTerm[slot.grade] || ALL_LESSONS[slot.grade] || [];

  // 1. تحديد كافة المواعيد المبرمجة لهذا القسم من البداية حتى اليوم المطلوب
  const classMeetings: { date: string, slot: WeeklySlot }[] = [];
  const current = new Date(startDate);
  current.setHours(0, 0, 0, 0);
  const end = new Date(targetDate);
  end.setHours(0, 0, 0, 0);

  // إذا كان التاريخ المطلوب يسبق تاريخ بداية الفصل الدراسي، يعتبر عطلة صيفية ولا توجد حصص
  if (end < current) {
    return {
      lesson: {
        id: "vacation",
        topic: "عطلة صيفية / عطلة مدرسية",
        knowledgeResource: "فترة عطلة رسمية تسبق بداية الفصل الدراسي وتاريخ انطلاق الحصص.",
        content: "لا توجد حصص مبرمجة في هذه الفترة.",
        teachingSituation: "فترة عطلة صيفية / مدرسية تسبق تاريخ بداية الفصل الدراسي المعتمد في الإعدادات.",
        tools: "—"
      },
      isIncomplete: false
    };
  }

  const tempDate = new Date(current);
  while (tempDate <= end) {
    const dayIdx = tempDate.getDay();
    const dailySlots = WEEKLY_SCHEDULE
      .filter(s => s.grade === slot.grade && s.section === slot.section && s.dayIndex === dayIdx)
      .sort((a, b) => getTimeSortValue(a.time) - getTimeSortValue(b.time));

    dailySlots.forEach(s => {
      classMeetings.push({ date: formatDate(tempDate), slot: s });
    });
    tempDate.setDate(tempDate.getDate() + 1);
  }

  // تحديد ترتيب الحصة الحالية (فهرس اللقاء)
  const currentMeetingDateStr = formatDate(end);
  const currentMeetingIdx = classMeetings.findIndex(m => m.date === currentMeetingDateStr && m.slot.time === slot.time);

  if (currentMeetingIdx === -1 || originalLessons.length === 0) {
    return { lesson: originalLessons[0], isIncomplete: false };
  }

  // 2. المحاكاة الزمنية المتسلسلة للحصص من أول لقاء حتى اللقاء الحالي
  const remainingLessons = [...originalLessons];
  let pointer = 0;

  for (let i = 0; i < currentMeetingIdx; i++) {
    const m = classMeetings[i];
    const key = `${m.date}_${m.slot.grade}_${m.slot.section}_${m.slot.time}`;
    const actualIdx = remainingLessons.length > 0 ? pointer % remainingLessons.length : 0;
    const scheduledLesson = remainingLessons[actualIdx] || originalLessons[0];

    if (meetingsState[key] === 'incomplete') {
      const expectedGradeSection = `${m.slot.grade} (${m.slot.section})`;
      const postponeEntry = postponedSessions?.find(
        ps =>
          ps.key === key ||
          (ps.date === m.date &&
            ps.gradeSection === expectedGradeSection &&
            (!ps.time || ps.time === m.slot.time))
      );
      const isHoliday = postponeEntry?.reasonType === 'holiday';

      if (isHoliday) {
        // عطلة مدرسية: تتأجل الحصة دون حذف أي حصة إدماجية، وتُدرس في اللقاء الموالي
        continue;
      }

      if (isIntegrationLesson(scheduledLesson)) {
        // الحصة المصادفة لليوم (ندوة / منافسة / تأجيل) هي أصلاً إدماجية:
        // تُحذف مباشرة ولا تُعاد، ويواصل البرنامج بالدرس الذي يليها في اللقاء الموالي
        if (remainingLessons.length > 1) {
          remainingLessons.splice(actualIdx, 1);
          pointer = actualIdx % remainingLessons.length;
        } else {
          pointer++;
        }
      } else {
        // الحصة المصادفة لليوم هي حصة عادية:
        // تُعاد برمجتها في اللقاء الموالي للقسم (المؤشر pointer يبقى عليها)،
        // وتُحذف أول حصة إدماجية قادمة من ترتيب دروس القسم
        const nextIntegrationIdx = remainingLessons.findIndex(
          (l, idx) => idx >= actualIdx && isIntegrationLesson(l)
        );
        if (nextIntegrationIdx !== -1 && remainingLessons.length > 1) {
          remainingLessons.splice(nextIntegrationIdx, 1);
        }
      }
    } else {
      // الحصة أُنجزت في موعدها -> التقدم للدرس الموالي
      pointer++;
    }
  }

  // 3. استخراج الدرس المبرمج للقاء الحالي
  const finalIdx = remainingLessons.length > 0 ? pointer % remainingLessons.length : 0;
  const finalLesson = remainingLessons[finalIdx] || originalLessons[0];

  // التحقق مما إذا كانت الحصة الحالية "نفسها" قد وسمت بأنها غير مكتملة
  const currentKey = `${currentMeetingDateStr}_${slot.grade}_${slot.section}_${slot.time}`;
  const isIncompleteNow = meetingsState[currentKey] === 'incomplete';

  return {
    lesson: finalLesson,
    isIncomplete: isIncompleteNow
  };
};
