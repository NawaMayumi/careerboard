// prisma/seed.js
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function main() {
  // 管理者ユーザー作成
  const adminHashed = await bcrypt.hash('admin123', 10);
  await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      email: 'admin@example.com',
      password: adminHashed,
      isAdmin: true,
    },
  });

  // テストユーザー作成
  const userHashed = await bcrypt.hash('user123', 10);
  await prisma.user.upsert({
    where: { email: 'test@example.com' },
    update: {},
    create: {
      email: 'test@example.com',
      password: userHashed,
      isAdmin: false,
    },
  });

  // 求人サンプル
  await prisma.job.createMany({
    data: [
      {
        title: 'フロントエンドエンジニア',
        company: 'Kamiyama Tech Inc.',
        place: '徳島・神山町',
        period: '2026-01-01 ~ 2026-03-31',
        salary: 250000,
        description: 'React を用いたフロントエンド開発を担当していただきます。',
        deadline: new Date('2026-01-31'),
      },
      {
        title: 'バックエンドエンジニア',
        company: 'FRC Robotics Corp.',
        place: '東京・リモート可',
        period: '2026-02-01 ~ 2026-04-30',
        salary: 300000,
        description: 'Node.js / Express / PostgreSQL を用いた API 開発。',
        deadline: new Date('2026-02-28'),
      },
      {
        title: 'インターン（データ分析）',
        company: 'Kawasaki Data Lab',
        place: '神奈川・川崎市',
        period: '随時募集',
        salary: 100000,
        description: 'オープンデータを用いたデータ分析・レポーティングを行います。',
        deadline: new Date('2026-12-31'),
      },
      {
        title: 'Webデザイナー',
        company: 'Creative Studio',
        place: '大阪・リモート可',
        period: '2026-03-01 ~ 2026-05-31',
        salary: 280000,
        description: 'WebサイトのデザインとUI/UX設計を担当していただきます。',
        deadline: new Date('2026-03-31'),
      },
      {
        title: 'マーケティングインターン',
        company: 'Digital Marketing Co.',
        place: '福岡',
        period: '2026-04-01 ~ 2026-06-30',
        salary: 120000,
        description: 'SNS運用とコンテンツマーケティングを担当していただきます。',
        deadline: new Date('2026-04-30'),
      },
    ],
  });

  console.log('Seed completed');
}

main()
  .catch(e => console.error(e))
  .finally(async () => {
    await prisma.$disconnect();
  });