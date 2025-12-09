// routes/index.js
// ===========================
// ルーティング処理（URLごとの動作）をまとめたファイル
// ===========================

var express = require("express");
var router = express.Router();
var createError = require("http-errors");
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
const bcrypt = require("bcryptjs");

// 認証ミドルウェア
function requireAuth(req, res, next) {
  if (!req.session.user) {
    return res.redirect("/login");
  }
  next();
}

/* ------------------------------------------------------
 * ① ログインページ表示
 * ------------------------------------------------------
 * URL: GET "/login"
 */
router.get("/login", function (req, res, next) {
  if (req.session.user) {
    return res.redirect("/");
  }
  res.render("login", { error: null });
});

/* ------------------------------------------------------
 * ② ログイン処理
 * ------------------------------------------------------
 * URL: POST "/login"
 */
router.post("/login", async function (req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.render("login", { error: "メールアドレスとパスワードを入力してください" });
    }

    const user = await prisma.user.findUnique({
      where: { email: email.trim() },
    });

    if (!user) {
      return res.render("login", { error: "メールアドレスまたはパスワードが正しくありません" });
    }

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.render("login", { error: "メールアドレスまたはパスワードが正しくありません" });
    }

    // セッションにユーザー情報を保存
    req.session.user = {
      id: user.id,
      email: user.email,
      isAdmin: user.isAdmin,
      appid: user.appid,
    };

    res.redirect("/");
  } catch (err) {
    console.error(err);
    res.render("login", { error: "ログインに失敗しました" });
  }
});

/* ------------------------------------------------------
 * ③ 新規登録ページ表示
 * ------------------------------------------------------
 * URL: GET "/register"
 */
router.get("/register", function (req, res, next) {
  if (req.session.user) {
    return res.redirect("/");
  }
  res.render("register", { error: null });
});

/* ------------------------------------------------------
 * ④ 新規登録処理
 * ------------------------------------------------------
 * URL: POST "/register"
 */
router.post("/register", async function (req, res, next) {
  try {
    const { email, password, confirmPassword } = req.body;

    if (!email || !password || !confirmPassword) {
      return res.render("register", { error: "すべての項目を入力してください" });
    }

    if (password !== confirmPassword) {
      return res.render("register", { error: "パスワードが一致しません" });
    }

    if (password.length < 6) {
      return res.render("register", { error: "パスワードは6文字以上にしてください" });
    }

    // メールアドレスの重複チェック
    const existingUser = await prisma.user.findUnique({
      where: { email: email.trim() },
    });

    if (existingUser) {
      return res.render("register", { error: "このメールアドレスは既に登録されています" });
    }

    // パスワードをハッシュ化
    const hashedPassword = await bcrypt.hash(password, 10);

    // ユーザーを作成
    const user = await prisma.user.create({
      data: {
        email: email.trim(),
        password: hashedPassword,
        isAdmin: false,
      },
    });

    // セッションにユーザー情報を保存
    req.session.user = {
      id: user.id,
      email: user.email,
      isAdmin: user.isAdmin,
      appid: user.appid,
    };

    res.redirect("/");
  } catch (err) {
    console.error(err);
    res.render("register", { error: "登録に失敗しました" });
  }
});

/* ------------------------------------------------------
 * ⑤ ログアウト処理
 * ------------------------------------------------------
 * URL: GET "/logout"
 */
router.get("/logout", function (req, res, next) {
  req.session.destroy(function (err) {
    if (err) {
      console.error(err);
    }
    res.redirect("/login");
  });
});

/* ------------------------------------------------------
 * ⑥ 求人一覧表示（ログイン後のトップページ）
 * ------------------------------------------------------
 * URL: GET "/"
 */
router.get("/", requireAuth, async function (req, res, next) {
  try {
    // ユーザー情報を最新化
    const user = await prisma.user.findUnique({
      where: { id: req.session.user.id },
    });

    if (user) {
      req.session.user.appid = user.appid;
    }

    // データベースから全求人情報を取得
    const jobs = await prisma.job.findMany({
      orderBy: { createdAt: "desc" },
    });

    res.render("index", { jobs, user: req.session.user });
  } catch (err) {
    console.error(err);
    next(err);
  }
});

/* ------------------------------------------------------
 * ⑦ 応募処理
 * ------------------------------------------------------
 * URL: POST "/apply"
 */
router.post("/apply", requireAuth, async function (req, res, next) {
  try {
    const userId = req.session.user.id;
    const jobId = parseInt(req.body.jobId);

    if (!jobId) {
      return res.status(400).send("求人IDが指定されていません");
    }

    // ユーザー情報を取得
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    // 既に応募済みの場合はエラー
    if (user.appid !== null) {
      return res.status(400).send("既に応募済みです。1つの求人にのみ応募できます。");
    }

    // 求人が存在するか確認
    const job = await prisma.job.findUnique({
      where: { id: jobId },
    });

    if (!job) {
      return res.status(404).send("求人が見つかりません");
    }

    // 応募処理（appidを更新）
    await prisma.user.update({
      where: { id: userId },
      data: { appid: jobId },
    });

    // セッション情報を更新
    req.session.user.appid = jobId;

    res.redirect("/");
  } catch (err) {
    console.error(err);
    next(err);
  }
});

/* ------------------------------------------------------
 * ⑧ 求人詳細表示
 * ------------------------------------------------------
 * URL: GET "/job/:id"
 */
router.get("/job/:id", requireAuth, async function (req, res, next) {
  try {
    const jobId = parseInt(req.params.id);
    const job = await prisma.job.findUnique({
      where: { id: jobId },
    });

    if (!job) {
      return next(createError(404, "求人が見つかりません"));
    }

    // ユーザー情報を取得
    const user = await prisma.user.findUnique({
      where: { id: req.session.user.id },
    });

    res.render("job-detail", { job, user });
  } catch (err) {
    console.error(err);
    next(err);
  }
});

module.exports = router;
