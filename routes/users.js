// routes/users.js
// ===========================
// ユーザー関連のルーティング処理
// ===========================

var express = require("express");
var router = express.Router();
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

// 認証ミドルウェア
function requireAuth(req, res, next) {
  if (!req.session.user) {
    return res.redirect("/login");
  }
  next();
}

/* ------------------------------------------------------
 * ① マイページ表示
 * ------------------------------------------------------
 * URL: GET "/users/mypage"
 */
router.get("/mypage", requireAuth, async function (req, res, next) {
  try {
    const userId = req.session.user.id;

    // ユーザー情報を取得
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    let appliedJob = null;
    if (user.appid) {
      // 応募中の求人情報を取得
      appliedJob = await prisma.job.findUnique({
        where: { id: user.appid },
      });
    }

    res.render("mypage", { user, appliedJob });
  } catch (err) {
    console.error(err);
    next(err);
  }
});

/* ------------------------------------------------------
 * ② 応募取り消し処理
 * ------------------------------------------------------
 * URL: POST "/users/cancel"
 */
router.post("/cancel", requireAuth, async function (req, res, next) {
  try {
    const userId = req.session.user.id;

    // 応募を取り消す（appidをnullに設定）
    await prisma.user.update({
      where: { id: userId },
      data: { appid: null },
    });

    // セッション情報を更新
    req.session.user.appid = null;

    res.redirect("/users/mypage");
  } catch (err) {
    console.error(err);
    next(err);
  }
});

module.exports = router;
