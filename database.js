const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const DATA_DIR = path.join(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);

// ── 通用讀寫工具 ────────────────────────────────────────
function readJson(file) {
  const p = path.join(DATA_DIR, file);
  if (!fs.existsSync(p)) return null;
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function writeJson(file, data) {
  fs.writeFileSync(path.join(DATA_DIR, file), JSON.stringify(data, null, 2), 'utf8');
}

function nextId(collection) {
  return collection.length === 0 ? 1 : Math.max(...collection.map(r => r.id)) + 1;
}

function now() {
  return new Date().toLocaleString('zh-TW', { timeZone: 'Asia/Taipei', hour12: false });
}

// ── 初始化管理員 ────────────────────────────────────────
let admins = readJson('admins.json');
if (!admins) {
  admins = [{
    id: 1,
    username: 'admin',
    password: bcrypt.hashSync('admin1234', 10),
    name: '系統管理員',
  }];
  writeJson('admins.json', admins);
  console.log('✅ 預設管理員已建立 — 帳號: admin / 密碼: admin1234');
}

// ── 初始化行程 ──────────────────────────────────────────
let tours = readJson('tours.json');
if (!tours) {
  tours = [
    { id:1, title:'日本精選 — 東京・京都・大阪', destination:'日本', description:'走訪神社古道、品嚐道地料理、體驗四季風情，感受日本獨特的傳統與現代魅力。', price:'NT$ 39,800', badge:'熱賣', emoji:'🗾', bg_color:'linear-gradient(135deg, #ffe4e1, #ffcdd2)', sort_order:1, is_active:1, created_at:now(), updated_at:now() },
    { id:2, title:'韓國首爾・釜山深度遊', destination:'韓國', description:'從明洞潮流購物、景福宮古蹟，到釜山海雲台的海岸美景，一次盡覽韓式文化精華。', price:'NT$ 25,800', badge:'新品', emoji:'🇰🇷', bg_color:'linear-gradient(135deg, #e8f4fd, #d0eaff)', sort_order:2, is_active:1, created_at:now(), updated_at:now() },
    { id:3, title:'歐洲經典 — 英法義瑞十二日', destination:'歐洲', description:'從倫敦的大笨鐘、巴黎鐵塔、羅馬競技場到瑞士雪山，跨越多國感受歐洲文化底蘊。', price:'NT$ 98,000', badge:'精選', emoji:'🏰', bg_color:'linear-gradient(135deg, #fef3e2, #fde68a)', sort_order:3, is_active:1, created_at:now(), updated_at:now() },
    { id:4, title:'東南亞 — 泰國・峇里島・越南', destination:'東南亞', description:'熱帶海灘、佛寺文化、異國美食，享受陽光與悠閒的東南亞慵懶假期，超高 CP 值首選。', price:'NT$ 18,800', badge:'超值', emoji:'🌴', bg_color:'linear-gradient(135deg, #e0f7f0, #b2f0d8)', sort_order:4, is_active:1, created_at:now(), updated_at:now() },
    { id:5, title:'台灣深度國旅 — 花東・阿里山', destination:'台灣', description:'在地嚮導帶路，探索太魯閣峽谷、七星潭海岸、阿里山雲海，重新發現台灣之美。', price:'NT$ 8,800', badge:'國旅', emoji:'🏔️', bg_color:'linear-gradient(135deg, #eef2ff, #dbeafe)', sort_order:5, is_active:1, created_at:now(), updated_at:now() },
    { id:6, title:'客製包團 — 專屬行程規劃', destination:'客製', description:'企業員工旅遊、家族包團、婚紗蜜月，由專屬顧問為您量身規劃，打造獨一無二的旅程。', price:'依需求客製報價', badge:'客製', emoji:'🎒', bg_color:'linear-gradient(135deg, #f5f0ff, #ede9fe)', sort_order:6, is_active:1, created_at:now(), updated_at:now() },
  ];
  writeJson('tours.json', tours);
  console.log('✅ 預設行程資料已建立');
}

// ── 初始化諮詢 ──────────────────────────────────────────
let inquiries = readJson('inquiries.json');
if (!inquiries) {
  inquiries = [];
  writeJson('inquiries.json', inquiries);
}

// ── 初始化公司資訊 ──────────────────────────────────────
let company = readJson('company.json');
if (!company) {
  company = {
    company_name: '萬昌旅行社',
    address: '台北市中山區○○路○○號○樓',
    phone: '(02) 2XXX-XXXX',
    phone_free: '0800-XXX-XXX',
    email: 'service@wanchang-travel.com.tw',
    line_id: '@wanchang',
    hours_weekday: '09:00 – 18:00',
    hours_saturday: '09:00 – 13:00',
    license: '（執照字號示意）',
  };
  writeJson('company.json', company);
  console.log('✅ 預設公司資訊已建立');
}

// ── 資料庫操作 API ──────────────────────────────────────
const db = {
  // 管理員
  getAdmin: (username) => {
    const list = readJson('admins.json') || [];
    return list.find(a => a.username === username) || null;
  },
  getAdminById: (id) => {
    const list = readJson('admins.json') || [];
    return list.find(a => a.id === id) || null;
  },
  updateAdminPassword: (id, hash) => {
    const list = readJson('admins.json') || [];
    const idx = list.findIndex(a => a.id === id);
    if (idx >= 0) { list[idx].password = hash; writeJson('admins.json', list); }
  },

  // 行程
  getTours: (activeOnly = false) => {
    const list = readJson('tours.json') || [];
    return (activeOnly ? list.filter(t => t.is_active) : list)
      .sort((a, b) => a.sort_order - b.sort_order);
  },
  addTour: (data) => {
    const list = readJson('tours.json') || [];
    const tour = { id: nextId(list), ...data, created_at: now(), updated_at: now() };
    list.push(tour);
    writeJson('tours.json', list);
    return tour;
  },
  updateTour: (id, data) => {
    const list = readJson('tours.json') || [];
    const idx = list.findIndex(t => t.id === id);
    if (idx >= 0) {
      list[idx] = { ...list[idx], ...data, updated_at: now() };
      if (data.itinerary !== undefined) list[idx].itinerary = data.itinerary;
      writeJson('tours.json', list);
    }
  },
  deleteTour: (id) => {
    const list = readJson('tours.json') || [];
    writeJson('tours.json', list.filter(t => t.id !== id));
  },

  // 諮詢
  getInquiries: (statusFilter = 'all') => {
    const list = (readJson('inquiries.json') || []).sort((a, b) => b.id - a.id);
    const filtered = statusFilter === 'all' ? list : list.filter(i => i.status === statusFilter);
    const all = readJson('inquiries.json') || [];
    const counts = {
      total: all.length,
      unread: all.filter(i => i.status === 'unread').length,
      read: all.filter(i => i.status === 'read').length,
      replied: all.filter(i => i.status === 'replied').length,
    };
    return { data: filtered, counts };
  },
  addInquiry: (data) => {
    const list = readJson('inquiries.json') || [];
    const inq = { id: nextId(list), ...data, status: 'unread', note: '', created_at: now() };
    list.push(inq);
    writeJson('inquiries.json', list);
    return inq;
  },
  updateInquiry: (id, data) => {
    const list = readJson('inquiries.json') || [];
    const idx = list.findIndex(i => i.id === id);
    if (idx >= 0) { list[idx] = { ...list[idx], ...data }; writeJson('inquiries.json', list); }
  },
  deleteInquiry: (id) => {
    const list = readJson('inquiries.json') || [];
    writeJson('inquiries.json', list.filter(i => i.id !== id));
  },

  // 公司資訊
  getCompany: () => readJson('company.json') || {},
  updateCompany: (data) => {
    const current = readJson('company.json') || {};
    writeJson('company.json', { ...current, ...data });
  },
};

module.exports = db;
