// routes/search.js
var express = require("express");
var router = express.Router();
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

function requireAuth(req, res, next) {
  if (!req.session.user) return res.redirect("/login");
  next();
}

router.get("/", requireAuth, async function (req, res, next) {
  try {
    const { title = "", place = "", salaryMin = "" } = req.query;
    const appliedFilters = [];

    // -------------------------------
    // 1. DBフィルタ条件（タイトル・勤務地・給与）
    // -------------------------------
    const where = {};

    // 職種
    if (title.trim() !== "") {
      where.title = { contains: title.trim(), mode: "insensitive" };
      appliedFilters.push({ label: "職種", value: title.trim() });
    }

    // 勤務地
    if (place.trim() !== "") {
      where.place = { contains: place.trim(), mode: "insensitive" };
      appliedFilters.push({ label: "勤務地", value: place.trim() });
    }

    // 月給（円）下限
    if (salaryMin.trim() !== "") {
      const min = parseInt(salaryMin.trim(), 10);

      if (!isNaN(min) && min > 0) {
        // Prisma の where で範囲フィルタ
        where.salary = { gte: min };

        appliedFilters.push({
          label: "月給",
          value: `${min.toLocaleString("ja-JP")}円以上`,
        });

        console.log(`[検索] salaryMin >= ${min}`);
      }
    }

    // -------------------------------
    // 2. DBから求人を取得
    // -------------------------------
    const jobs = await prisma.job.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });

    // -------------------------------
    // 3. ユーザー取得
    // -------------------------------
    const user = await prisma.user.findUnique({
      where: { id: req.session.user.id },
    });

    // -------------------------------
    // 4. 表示
    // -------------------------------
    res.render("search", {
      jobs,
      user,
      searchParams: { title, place, salaryMin },
      appliedFilters,
    });
  } catch (err) {
    console.error(err);
    next(err);
  }
});

module.exports = router;