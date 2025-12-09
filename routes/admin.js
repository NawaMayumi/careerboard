// routes/admin.js
var express = require("express");
var router = express.Router();
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

// 管理者認証ミドルウェア
function requireAdmin(req, res, next) {
  if (!req.session.user) {
    return res.redirect("/login");
  }
  if (!req.session.user.isAdmin) {
    return res.status(403).send("管理者権限が必要です");
  }
  next();
}

/* ------------------------------------------------------
 * ① 管理画面表示
 * ------------------------------------------------------ */
router.get("/", requireAdmin, async function (req, res, next) {
  try {
    const jobs = await prisma.job.findMany({
      orderBy: { createdAt: "desc" },
    });

    res.render("admin", { jobs, error: null });
  } catch (err) {
    console.error(err);
    next(err);
  }
});

/* ------------------------------------------------------
 * ② 求人作成処理
 * ------------------------------------------------------ */
router.post("/create", requireAdmin, async function (req, res, next) {
  try {
    const { company, place, period, title, salary, description, deadline } =
      req.body;

    if (!company || !place || !period || !title) {
      const jobs = await prisma.job.findMany({
        orderBy: { createdAt: "desc" },
      });
      return res.render("admin", {
        jobs,
        error: "会社名、勤務地、期間、職種は必須項目です",
      });
    }

    // ★ 追加：給与の文字列 → 数値変換（空欄なら null）
    let salaryValue = null;
    if (salary && salary.trim() !== "") {
      const parsed = parseInt(salary.trim(), 10);
      if (isNaN(parsed) || parsed < 0) {
        const jobs = await prisma.job.findMany({
          orderBy: { createdAt: "desc" },
        });
        return res.render("admin", {
          jobs,
          error: "給与は0以上の数値で入力してください（例: 250000）",
        });
      }
      salaryValue = parsed;
    }

    await prisma.job.create({
      data: {
        company: company.trim(),
        place: place.trim(),
        period: period.trim(),
        title: title.trim(),
        salary: salaryValue, // ← Int? を渡す
        description: description ? description.trim() : null,
        deadline: deadline ? new Date(deadline) : null,
      },
    });

    res.redirect("/admin");
  } catch (err) {
    console.error(err);
    const jobs = await prisma.job.findMany({
      orderBy: { createdAt: "desc" },
    });
    res.render("admin", { jobs, error: "求人の作成に失敗しました" });
  }
});

/* ------------------------------------------------------
 * ③ 求人編集ページ表示
 * ------------------------------------------------------ */
router.get("/edit/:id", requireAdmin, async function (req, res, next) {
  try {
    const jobId = parseInt(req.params.id);
    const job = await prisma.job.findUnique({
      where: { id: jobId },
    });

    if (!job) {
      return res.status(404).send("求人が見つかりません");
    }

    res.render("admin-edit", { job, error: null });
  } catch (err) {
    console.error(err);
    next(err);
  }
});

/* ------------------------------------------------------
 * ④ 求人更新処理
 * ------------------------------------------------------ */
router.post("/update/:id", requireAdmin, async function (req, res, next) {
  try {
    const jobId = parseInt(req.params.id);
    const { company, place, period, title, salary, description, deadline } =
      req.body;

    if (!company || !place || !period || !title) {
      const job = await prisma.job.findUnique({
        where: { id: jobId },
      });
      return res.render("admin-edit", {
        job,
        error: "会社名、勤務地、期間、職種は必須項目です",
      });
    }

    // ★ 追加：更新時も給与を数値に変換
    let salaryValue = null;
    if (salary && salary.trim() !== "") {
      const parsed = parseInt(salary.trim(), 10);
      if (isNaN(parsed) || parsed < 0) {
        const job = await prisma.job.findUnique({
          where: { id: jobId },
        });
        return res.render("admin-edit", {
          job,
          error: "給与は0以上の数値で入力してください（例: 250000）",
        });
      }
      salaryValue = parsed;
    }

    await prisma.job.update({
      where: { id: jobId },
      data: {
        company: company.trim(),
        place: place.trim(),
        period: period.trim(),
        title: title.trim(),
        salary: salaryValue, // ← Int? を渡す
        description: description ? description.trim() : null,
        deadline: deadline ? new Date(deadline) : null,
      },
    });

    res.redirect("/admin");
  } catch (err) {
    console.error(err);
    const job = await prisma.job.findUnique({
      where: { id: parseInt(req.params.id) },
    });
    res.render("admin-edit", { job, error: "求人の更新に失敗しました" });
  }
});

/* ------------------------------------------------------
 * ⑤ 求人削除処理
 * ------------------------------------------------------ */
router.post("/delete/:id", requireAdmin, async function (req, res, next) {
  try {
    const jobId = parseInt(req.params.id);

    // この求人に応募しているユーザーのappidをnullに設定
    await prisma.user.updateMany({
      where: { appid: jobId },
      data: { appid: null },
    });

    // 求人を削除
    await prisma.job.delete({
      where: { id: jobId },
    });

    res.redirect("/admin");
  } catch (err) {
    console.error(err);
    next(err);
  }
});

module.exports = router;