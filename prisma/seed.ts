import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  // 1. テスト用ユーザーを作成
  const user = await prisma.user.upsert({
    where: { email: 'test@example.ac.jp' },
    update: {},
    create: {
      email: 'test@example.ac.jp',
      name: 'テスト学生',
      isVerified: true,
    },
  })

  // 2. テスト用授業データを作成
  const courses = [
    {
      id: 'CS101',
      name: 'プログラミング基礎',
      teacher: '山田 太郎',
      credits: 2,
      requirement: '必修',
      grade: 1,
      semester: '前期',
      schedule: '月曜2限',
      courseFormat: '対面',
      syllabusUrl: 'https://example.ac.jp/syllabus/CS101',
      gradingPolicy: '期末テスト60% / 課題40%',
    },
    {
      id: 'CS201',
      name: 'データ構造とアルゴリズム',
      teacher: '佐藤 花子',
      credits: 2,
      requirement: '必修',
      grade: 2,
      semester: '前期',
      schedule: '水曜3限',
      courseFormat: 'ハイブリッド',
      syllabusUrl: 'https://example.ac.jp/syllabus/CS201',
      gradingPolicy: '中間・期末テスト70% / 小テスト30%',
    },
    {
      id: 'LIB105',
      name: '現代社会とAI',
      teacher: '鈴木 一郎',
      credits: 2,
      requirement: '選択',
      grade: 1,
      semester: '後期',
      schedule: '金曜1限',
      courseFormat: 'オンデマンド',
      syllabusUrl: 'https://example.ac.jp/syllabus/LIB105',
      gradingPolicy: 'レポート100%',
    },
  ]

  for (const course of courses) {
    await prisma.course.upsert({
      where: { id: course.id },
      update: {},
      create: course,
    })
  }

  // 3. テスト用口コミデータを作成（重複防止のため既存件数が0のときだけ投入）
  const existingReviews = await prisma.review.count()
  if (existingReviews === 0) {
    await prisma.review.createMany({
      data: [
        {
          userId: user.id,
          courseId: 'CS101',
          rating: 5,
          easiness: 4,
          satisfaction: 5,
          costPerf: 5,
          homeworkAmount: 2,
          examDifficulty: 2,
          courseFormat: '対面',
          scoreRange: '80〜90',
          academicYear: '2025年度',
          isRetake: false,
          comment: '初心者にも丁寧な解説でとても分かりやすかったです。毎回の演習をこなせばテストも余裕でした。',
          helpfulCount: 12,
        },
        {
          userId: user.id,
          courseId: 'CS201',
          rating: 3,
          easiness: 2,
          satisfaction: 4,
          costPerf: 3,
          homeworkAmount: 4,
          examDifficulty: 4,
          courseFormat: 'ハイブリッド',
          scoreRange: '60〜70',
          academicYear: '2025年度',
          isRetake: false,
          comment: '内容はかなり重要ですが、課題とテストは難しめです。過去問や演習問題の復習が必須。',
          helpfulCount: 8,
        },
        {
          userId: user.id,
          courseId: 'LIB105',
          rating: 4,
          easiness: 5,
          satisfaction: 4,
          costPerf: 5,
          homeworkAmount: 1,
          examDifficulty: 1,
          courseFormat: 'オンデマンド',
          scoreRange: '90〜100',
          academicYear: '2025年度',
          isRetake: false,
          comment: 'オンデマンドで自分のペースで視聴でき、レポートもしっかり書けば高評価がもらえます。',
          helpfulCount: 20,
        },
      ],
    })
  }

  console.log('Seed data inserted successfully!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
