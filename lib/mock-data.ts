export type RequirementType = "必修" | "選択";

export interface ReviewItem {
  id: string;
  courseId: string;
  /** 表示用（投稿はすべて匿名のため固定ラベル等を使用） */
  anonymousLabel: string;
  rating: number;
  easiness: number;
  satisfaction: number;
  costPerformance: number;
  scoreRange: string;
  workloadLevel: number;
  examDifficulty: number;
  classFormat: string;
  assignmentFrequency: string;
  examCount: string;
  academicYear: string;
  isRetake: boolean;
  comment: string;
  helpfulCount: number;
}

export interface CourseItem {
  id: string;
  name: string;
  teacher: string;
  schedule: string;
  yearLevel: string;
  courseTrack: string;
  term: string;
  requirement: RequirementType;
  credits: number;
  classFormat: string;
  assignmentSummary: string;
  examSummary: string;
  syllabusSummary: string;
  gradingBreakdown: string;
  reviews: ReviewItem[];
}

export interface CourseStats {
  reviewCount: number;
  avgRating: number;
  avgEasiness: number;
  avgSatisfaction: number;
  avgCostPerformance: number;
}

export interface MockUserSummary {
  displayName: string;
  email: string;
  isUniversityVerified: boolean;
  postedReviewsCount: number;
  helpfulReceivedCount: number;
  favoriteCourseIds: string[];
}

export const MOCK_USER: MockUserSummary = {
  displayName: "情報太郎（学内認証済み）",
  email: "student@example.ac.jp",
  isUniversityVerified: true,
  postedReviewsCount: 4,
  helpfulReceivedCount: 23,
  favoriteCourseIds: ["info-alg-1", "info-db-2"],
};

export const MOCK_COURSES: CourseItem[] = [
  {
    id: "info-alg-1",
    name: "アルゴリズムとデータ構造",
    teacher: "佐藤 健一",
    schedule: "火曜2限",
    yearLevel: "2年",
    courseTrack: "情報システムコース",
    term: "2年前期",
    requirement: "必修",
    credits: 2,
    classFormat: "対面",
    assignmentSummary: "毎回",
    examSummary: "2回",
    syllabusSummary:
      "計算量・ソート・探索・木構造・グラフアルゴリズムの基礎と実装力を養う情報学部の基幹科目です。",
    gradingBreakdown: "期末試験 60% / 毎週の実装課題 30% / 小テスト 10%",
    reviews: [
      {
        id: "rev-1",
        courseId: "info-alg-1",
        anonymousLabel: "匿名ユーザー",
        rating: 4,
        easiness: 3.5,
        satisfaction: 4.5,
        costPerformance: 4.0,
        scoreRange: "80〜89",
        workloadLevel: 4,
        examDifficulty: 3,
        classFormat: "対面",
        assignmentFrequency: "毎回",
        examCount: "2回",
        academicYear: "2025年度",
        isRetake: false,
        comment:
          "課題は毎回出ますが、実装するとそのまま試験範囲の理解につながります。過去問の傾向を押さえておくとテストも解きやすいです。",
        helpfulCount: 14,
      },
      {
        id: "rev-2",
        courseId: "info-alg-1",
        anonymousLabel: "匿名ユーザー",
        rating: 5,
        easiness: 3.0,
        satisfaction: 5.0,
        costPerformance: 4.2,
        scoreRange: "90〜100",
        workloadLevel: 4,
        examDifficulty: 4,
        classFormat: "対面",
        assignmentFrequency: "毎回",
        examCount: "2回",
        academicYear: "2024年度",
        isRetake: false,
        comment:
          "説明がとても論理的で分かりやすいです。少し重いですが確実に力がつきます。",
        helpfulCount: 9,
      },
    ],
  },
  {
    id: "info-intro-1",
    name: "情報学入門",
    teacher: "田中 美咲",
    schedule: "月曜1限",
    yearLevel: "1年",
    courseTrack: "共通",
    term: "1年前期",
    requirement: "必修",
    credits: 2,
    classFormat: "Zoom",
    assignmentSummary: "毎回",
    examSummary: "なし（レポート）",
    syllabusSummary:
      "情報社会におけるデータ活用、コンピュータの仕組み、情報倫理についてオムニバス形式で学びます。",
    gradingBreakdown: "小レポート 60% / 期末レポート 40%",
    reviews: [
      {
        id: "rev-3",
        courseId: "info-intro-1",
        anonymousLabel: "匿名ユーザー",
        rating: 4,
        easiness: 4.6,
        satisfaction: 4.2,
        costPerformance: 4.7,
        scoreRange: "80〜89",
        workloadLevel: 2,
        examDifficulty: 1,
        classFormat: "Zoom",
        assignmentFrequency: "毎回",
        examCount: "なし",
        academicYear: "2025年度",
        isRetake: false,
        comment:
          "Zoom で受けやすく、毎回の感想ミニレポートをきちんと出せば単位は取りやすいです。",
        helpfulCount: 18,
      },
    ],
  },
  {
    id: "info-db-2",
    name: "データベース設計論",
    teacher: "高橋 誠",
    schedule: "水曜3限",
    yearLevel: "2年",
    courseTrack: "知能情報コース",
    term: "2年後期",
    requirement: "選択",
    credits: 2,
    classFormat: "対面",
    assignmentSummary: "隔週",
    examSummary: "1回",
    syllabusSummary:
      "関係データベースの理論、正規化、SQL の実践およびトランザクション管理を扱います。",
    gradingBreakdown: "期末試験 70% / SQL 演習課題 30%",
    reviews: [
      {
        id: "rev-4",
        courseId: "info-db-2",
        anonymousLabel: "匿名ユーザー",
        rating: 5,
        easiness: 4.2,
        satisfaction: 4.8,
        costPerformance: 4.5,
        scoreRange: "70〜79",
        workloadLevel: 2,
        examDifficulty: 3,
        classFormat: "対面",
        assignmentFrequency: "隔週",
        examCount: "1回",
        academicYear: "2025年度",
        isRetake: false,
        comment:
          "ER図と正規化の手順を丁寧に解説してくれるので、テスト対策がしやすい良授業です。",
        helpfulCount: 11,
      },
      {
        id: "rev-5",
        courseId: "info-db-2",
        anonymousLabel: "匿名ユーザー",
        rating: 3,
        easiness: 3.4,
        satisfaction: 3.8,
        costPerformance: 3.6,
        scoreRange: "60〜69",
        workloadLevel: 3,
        examDifficulty: 4,
        classFormat: "対面",
        assignmentFrequency: "隔週",
        examCount: "1回",
        academicYear: "2023年度",
        isRetake: true,
        comment:
          "SQL の記述問題が試験で多めに出ます。配布資料の演習問題を自力で解けるようにしておくのが大切です。",
        helpfulCount: 6,
      },
    ],
  },
  {
    id: "info-web-3",
    name: "Webアプリケーション開発",
    teacher: "佐藤 健一",
    schedule: "木曜4限",
    yearLevel: "3年",
    courseTrack: "情報システムコース",
    term: "3年前期",
    requirement: "選択",
    credits: 2,
    classFormat: "ハイブリッド",
    assignmentSummary: "数回",
    examSummary: "なし（制作課題）",
    syllabusSummary:
      "HTTP の基礎からフロントエンド・API 設計・セキュリティ対策まで、チーム開発を通して実践します。",
    gradingBreakdown: "最終プロダクト 60% / 中間発表・課題 40%",
    reviews: [
      {
        id: "rev-6",
        courseId: "info-web-3",
        anonymousLabel: "匿名ユーザー",
        rating: 5,
        easiness: 4.0,
        satisfaction: 4.9,
        costPerformance: 4.4,
        scoreRange: "90〜100",
        workloadLevel: 3,
        examDifficulty: 1,
        classFormat: "ハイブリッド",
        assignmentFrequency: "数回",
        examCount: "なし",
        academicYear: "2025年度",
        isRetake: false,
        comment:
          "佐藤先生の授業の中でも実践度が高く、就活のポートフォリオにも活かせる内容でした。",
        helpfulCount: 21,
      },
    ],
  },
  {
    id: "info-ml-3",
    name: "機械学習基礎",
    teacher: "鈴木 悠斗",
    schedule: "金曜2限",
    yearLevel: "3年",
    courseTrack: "知能情報コース",
    term: "3年前期",
    requirement: "必修",
    credits: 2,
    classFormat: "対面",
    assignmentSummary: "毎回",
    examSummary: "2回",
    syllabusSummary:
      "教師あり学習・教師なし学習・ニューラルネットワークの数理と Python による実装を学びます。",
    gradingBreakdown: "中間・期末試験 60% / プログラミング課題 40%",
    reviews: [
      {
        id: "rev-7",
        courseId: "info-ml-3",
        anonymousLabel: "匿名ユーザー",
        rating: 4,
        easiness: 2.5,
        satisfaction: 4.4,
        costPerformance: 3.5,
        scoreRange: "70〜79",
        workloadLevel: 5,
        examDifficulty: 4,
        classFormat: "対面",
        assignmentFrequency: "毎回",
        examCount: "2回",
        academicYear: "2024年度",
        isRetake: false,
        comment:
          "線形代数と微分の前提知識が必要で課題量も多めですが、質問対応が手厚いです。",
        helpfulCount: 8,
      },
    ],
  },
  {
    id: "info-hci-2",
    name: "ヒューマンインタフェース",
    teacher: "田中 美咲",
    schedule: "木曜2限",
    yearLevel: "2年",
    courseTrack: "メディア情報コース",
    term: "2年前期",
    requirement: "選択",
    credits: 2,
    classFormat: "オンデマンド",
    assignmentSummary: "毎回",
    examSummary: "1回",
    syllabusSummary:
      "UI/UX デザインの原則、ユーザビリティ評価手法、アクセシビリティ設計を体系的に学習します。",
    gradingBreakdown: "期末試験 50% / デザイン演習 50%",
    reviews: [
      {
        id: "rev-8",
        courseId: "info-hci-2",
        anonymousLabel: "匿名ユーザー",
        rating: 4,
        easiness: 4.4,
        satisfaction: 4.3,
        costPerformance: 4.6,
        scoreRange: "80〜89",
        workloadLevel: 2,
        examDifficulty: 2,
        classFormat: "オンデマンド",
        assignmentFrequency: "毎回",
        examCount: "1回",
        academicYear: "2025年度",
        isRetake: false,
        comment:
          "オンデマンドで自分のペースで視聴でき、演習も分かりやすく面白いです。",
        helpfulCount: 10,
      },
    ],
  },
];

/** 授業ごとのレビュー統計を計算する */
export function getCourseStats(course: CourseItem): CourseStats {
  const count = course.reviews.length;
  if (count === 0) {
    return {
      reviewCount: 0,
      avgRating: 0,
      avgEasiness: 0,
      avgSatisfaction: 0,
      avgCostPerformance: 0,
    };
  }

  const totals = course.reviews.reduce(
    (acc, review) => ({
      rating: acc.rating + review.rating,
      easiness: acc.easiness + review.easiness,
      satisfaction: acc.satisfaction + review.satisfaction,
      costPerformance: acc.costPerformance + review.costPerformance,
    }),
    { rating: 0, easiness: 0, satisfaction: 0, costPerformance: 0 },
  );

  return {
    reviewCount: count,
    avgRating: Number((totals.rating / count).toFixed(1)),
    avgEasiness: Number((totals.easiness / count).toFixed(1)),
    avgSatisfaction: Number((totals.satisfaction / count).toFixed(1)),
    avgCostPerformance: Number((totals.costPerformance / count).toFixed(1)),
  };
}

/** 教員ごとの担当授業と全授業を横断した平均評価を取得する */
export function getTeacherProfile(teacherName: string) {
  const courses = MOCK_COURSES.filter((course) => course.teacher === teacherName);
  const allReviews = courses.flatMap((course) => course.reviews);
  const reviewCount = allReviews.length;

  const avgRating =
    reviewCount > 0
      ? Number(
          (
            allReviews.reduce((sum, item) => sum + item.rating, 0) / reviewCount
          ).toFixed(1),
        )
      : 0;
  const avgEasiness =
    reviewCount > 0
      ? Number(
          (
            allReviews.reduce((sum, item) => sum + item.easiness, 0) /
            reviewCount
          ).toFixed(1),
        )
      : 0;
  const avgSatisfaction =
    reviewCount > 0
      ? Number(
          (
            allReviews.reduce((sum, item) => sum + item.satisfaction, 0) /
            reviewCount
          ).toFixed(1),
        )
      : 0;

  return {
    teacherName,
    courses,
    reviewCount,
    avgRating,
    avgEasiness,
    avgSatisfaction,
  };
}

export function getCourseById(id: string): CourseItem | undefined {
  return MOCK_COURSES.find((course) => course.id === id);
}

export function getAllTeachers(): string[] {
  return Array.from(new Set(MOCK_COURSES.map((course) => course.teacher)));
}
