const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const path = require('path');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(__dirname));
app.use('/admin', express.static(path.join(__dirname, 'admin')));

app.use(session({
  secret: 'wanchang-secret-2024',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 8 * 60 * 60 * 1000 },
}));

function requireAuth(req, res, next) {
  if (req.session && req.session.adminId) return next();
  res.status(401).json({ error: '請先登入' });
}

// ═══════════════════════════════════════════════════════
// 前台 API
// ═══════════════════════════════════════════════════════
app.get('/api/tours', (req, res) => {
  res.json(db.getTours(true));
});

app.get('/api/company', (req, res) => {
  res.json(db.getCompany());
});

app.post('/api/inquiries', (req, res) => {
  const { name, phone, email, tour, message } = req.body;
  if (!name || !phone || !email) {
    return res.status(400).json({ error: '姓名、電話、Email 為必填欄位' });
  }
  const inq = db.addInquiry({ name, phone, email, tour: tour || '', message: message || '' });
  res.json({ success: true, id: inq.id });
});

// ═══════════════════════════════════════════════════════
// 後台 API（需驗證）
// ═══════════════════════════════════════════════════════
app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body;
  const admin = db.getAdmin(username);
  if (!admin || !bcrypt.compareSync(password, admin.password)) {
    return res.status(401).json({ error: '帳號或密碼錯誤' });
  }
  req.session.adminId = admin.id;
  req.session.adminName = admin.name;
  res.json({ success: true, name: admin.name });
});

app.post('/api/admin/logout', (req, res) => {
  req.session.destroy();
  res.json({ success: true });
});

app.get('/api/admin/me', requireAuth, (req, res) => {
  res.json({ name: req.session.adminName });
});

app.put('/api/admin/password', requireAuth, (req, res) => {
  const { current, newPassword } = req.body;
  const admin = db.getAdminById(req.session.adminId);
  if (!bcrypt.compareSync(current, admin.password)) {
    return res.status(400).json({ error: '目前密碼不正確' });
  }
  if (!newPassword || newPassword.length < 6) {
    return res.status(400).json({ error: '新密碼至少需要 6 個字元' });
  }
  db.updateAdminPassword(req.session.adminId, bcrypt.hashSync(newPassword, 10));
  res.json({ success: true });
});

// 行程
app.get('/api/admin/tours', requireAuth, (req, res) => {
  res.json(db.getTours(false));
});

app.post('/api/admin/tours', requireAuth, (req, res) => {
  const { title, destination, description, price, badge, emoji, bg_color, sort_order, is_active, itinerary } = req.body;
  if (!title) return res.status(400).json({ error: '行程名稱為必填' });
  const t = db.addTour({
    title, destination: destination || '', description: description || '',
    price: price || '', badge: badge || '', emoji: emoji || '✈️',
    bg_color: bg_color || 'linear-gradient(135deg, #e8f4fd, #d0eaff)',
    sort_order: parseInt(sort_order) || 99,
    is_active: parseInt(is_active) !== 0 ? 1 : 0,
    itinerary: Array.isArray(itinerary) ? itinerary : [],
  });
  res.json({ success: true, id: t.id });
});

app.put('/api/admin/tours/:id', requireAuth, (req, res) => {
  const { title, destination, description, price, badge, emoji, bg_color, sort_order, is_active, itinerary } = req.body;
  db.updateTour(parseInt(req.params.id), {
    title, destination, description, price, badge, emoji, bg_color,
    sort_order: parseInt(sort_order) || 1,
    is_active: parseInt(is_active) !== 0 ? 1 : 0,
    itinerary: Array.isArray(itinerary) ? itinerary : [],
  });
  res.json({ success: true });
});

app.delete('/api/admin/tours/:id', requireAuth, (req, res) => {
  db.deleteTour(parseInt(req.params.id));
  res.json({ success: true });
});

// 諮詢
app.get('/api/admin/inquiries', requireAuth, (req, res) => {
  res.json(db.getInquiries(req.query.status || 'all'));
});

app.put('/api/admin/inquiries/:id', requireAuth, (req, res) => {
  db.updateInquiry(parseInt(req.params.id), req.body);
  res.json({ success: true });
});

app.delete('/api/admin/inquiries/:id', requireAuth, (req, res) => {
  db.deleteInquiry(parseInt(req.params.id));
  res.json({ success: true });
});

// 公司資訊
app.get('/api/admin/company', requireAuth, (req, res) => {
  res.json(db.getCompany());
});

app.put('/api/admin/company', requireAuth, (req, res) => {
  db.updateCompany(req.body);
  res.json({ success: true });
});

// 頁面路由
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));
app.get('/admin', (req, res) => res.sendFile(path.join(__dirname, 'admin', 'index.html')));

app.listen(PORT, () => {
  console.log('\n🚀 萬昌旅行社系統啟動');
  console.log(`   前台：http://localhost:${PORT}`);
  console.log(`   後台：http://localhost:${PORT}/admin`);
  console.log(`   預設帳號：admin / admin1234\n`);
});
