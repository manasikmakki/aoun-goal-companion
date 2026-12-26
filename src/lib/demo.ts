export type Lang = "en" | "ar";
export type Task = {
  id: number;
  title: string;
  titleAr: string;
  category: string;
  categoryAr: string;
  steps: string[];
  stepsAr: string[];
  done: number;
  due: string;
  dueAr: string;
  sourceKey?: string;
  starter?: boolean;
  progressKnown?: boolean;
};
export const initialTasks: Task[] = [
  {
    id: 1,
    starter: true,
    title: "Plan a weekend getaway",
    titleAr: "خطط لعطلة نهاية الأسبوع",
    category: "Travel & lifestyle",
    categoryAr: "السفر ونمط الحياة",
    steps: [
      "Choose a destination",
      "Set your travel budget",
      "Compare places to stay",
      "Create your itinerary",
      "Pack the essentials",
    ],
    stepsAr: [
      "اختر الوجهة",
      "حدد ميزانية السفر",
      "قارن أماكن الإقامة",
      "ضع برنامج الرحلة",
      "جهز الأمتعة",
    ],
    done: 3,
    due: "Tomorrow",
    dueAr: "غداً",
  },
  {
    id: 2,
    starter: true,
    title: "Build a healthier routine",
    titleAr: "ابدأ روتيناً أكثر صحة",
    category: "Personal growth",
    categoryAr: "التطوير الشخصي",
    steps: [
      "Define your wellness goals",
      "Create a weekly exercise plan",
      "Plan balanced meals",
      "Track your daily habits",
    ],
    stepsAr: [
      "حدد أهدافك الصحية",
      "ضع خطة تمارين أسبوعية",
      "خطط لوجبات متوازنة",
      "تابع عاداتك اليومية",
    ],
    done: 1,
    due: "Dec 28",
    dueAr: "٢٨ ديسمبر",
  },
  {
    id: 3,
    starter: true,
    title: "Organize monthly finances",
    titleAr: "نظم ميزانيتك الشهرية",
    category: "Finance",
    categoryAr: "المالية",
    steps: [
      "Review income and expenses",
      "Group spending categories",
      "Set a savings goal",
      "Create next month’s budget",
    ],
    stepsAr: ["راجع الدخل والمصروفات", "صنف النفقات", "حدد هدف الادخار", "ضع ميزانية الشهر المقبل"],
    done: 0,
    due: "Dec 30",
    dueAr: "٣٠ ديسمبر",
  },
  {
    id: 4,
    starter: true,
    title: "Daily Planner",
    titleAr: "المخطط اليومي",
    category: "Everyday essentials",
    categoryAr: "احتياجات الحياة اليومية",
    steps: [
      "Review today’s priorities",
      "Choose your three most important tasks",
      "Set aside time for focused work",
      "Review your day and prepare for tomorrow",
    ],
    stepsAr: [
      "راجع أولويات اليوم",
      "اختر أهم ثلاث مهام",
      "خصص وقتاً للعمل بتركيز",
      "راجع يومك واستعد للغد",
    ],
    done: 0,
    due: "Today",
    dueAr: "اليوم",
  },
];
export function progress(task: Task) {
  return Math.round((task.done / task.steps.length) * 100);
}
export function advanceTask(task: Task): Task {
  return { ...task, done: Math.min(task.steps.length, task.done + 1) };
}
export function buildPlan(goal: string, lang: Lang): string[] {
  return lang === "ar"
    ? [
        `حدد النتيجة التي تريد تحقيقها: ${goal}`,
        "اجمع المعلومات والموارد اللازمة.",
        "قسم الهدف إلى مهام صغيرة وحدد أولوياتها.",
        "حدد وقتاً مناسباً لتنفيذ كل خطوة.",
        "راجع التقدم وعدل الخطة حسب الحاجة.",
      ]
    : [
        `Define what success looks like for “${goal}”.`,
        "Gather the information and resources you need.",
        "Break the goal into small tasks and prioritize them.",
        "Set a realistic timeline for each step.",
        "Review your progress and adjust the plan.",
      ];
}
export type Message = {
  role: "user" | "assistant";
  text: string;
  plan?: string[];
  personalizedPlan?: import("./ai-schema").PersonalizedPlan;
  sourceKey?: string;
};
export type Conversation = { id: number; title: string; messages: Message[] };
