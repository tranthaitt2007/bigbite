/* =====================================================================
   auth.js - Tài khoản thành viên BigBite
   Dữ liệu lưu trong localStorage của trình duyệt (web bài tập, chưa có máy chủ).
   ===================================================================== */
const AUTH_SESSION_KEY = "bigbite_current_user";
const USERS_KEY = "bigbite_users";

/* ---------- Hàm dùng chung cho các trang ---------- */

// Đọc JSON từ localStorage, dữ liệu trống hoặc hỏng thì trả về giá trị mặc định
function docLuuTru(key, macDinh) {
    try {
        return JSON.parse(localStorage.getItem(key)) ?? macDinh;
    } catch {
        return macDinh;
    }
}

// Đổi ký tự đặc biệt để chữ người dùng nhập không bị hiểu thành mã HTML
function escapeHtml(text) {
    return String(text ?? "").replace(/[&<>"']/g, (kyTu) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[kyTu]);
}

/* ---------- Tài khoản đang đăng nhập ---------- */

function layDanhSachTaiKhoan() {
    const ds = docLuuTru(USERS_KEY, []);
    return Array.isArray(ds) ? ds : [];
}

// Trả về thông tin người đang đăng nhập (không kèm mật khẩu), chưa đăng nhập thì trả về null
function layUserHienTai() {
    const phien = docLuuTru(AUTH_SESSION_KEY, null);
    if (!phien || !phien.username) return null;
    const tk = layDanhSachTaiKhoan().find(u => u.username === phien.username);
    if (!tk) return null;
    return { username: tk.username, name: tk.name, phone: tk.phone, address: tk.address };
}

function daDangNhap() {
    return layUserHienTai() !== null;
}

function dangXuat() {
    localStorage.removeItem(AUTH_SESSION_KEY);
    location.reload();
}

/* ---------- Đăng ký / Đăng nhập ---------- */

function dangKyTaiKhoan({ username, password, name, phone, address }) {
    const cleanUser = (username || "").trim();
    const users = layDanhSachTaiKhoan();
    if (!cleanUser || !password || !(name || "").trim() || !(phone || "").trim() || !(address || "").trim()) {
        return { ok: false, message: "Vui lòng nhập đầy đủ họ tên, SĐT, địa chỉ, tên đăng nhập và mật khẩu." };
    }
    if (users.some(u => u.username.toLowerCase() === cleanUser.toLowerCase())) {
        return { ok: false, message: "Tên đăng nhập đã tồn tại." };
    }
    const salt = taoSalt();
    users.push({
        username: cleanUser,
        salt,
        passwordHash: bamMatKhau(password, salt),
        name: name.trim(),
        phone: phone.trim(),
        address: address.trim()
    });
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify({ username: cleanUser }));
    return { ok: true, user: layUserHienTai() };
}

function dangNhapTaiKhoan(username, password) {
    const cleanUser = (username || "").trim().toLowerCase();
    const found = layDanhSachTaiKhoan().find(u => u.username.toLowerCase() === cleanUser);
    if (!found || found.passwordHash !== bamMatKhau(password, found.salt)) {
        return { ok: false, message: "Sai tên đăng nhập hoặc mật khẩu." };
    }
    localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify({ username: found.username }));
    return { ok: true, user: layUserHienTai() };
}

/* ---------- Bắt buộc đăng nhập ---------- */

// Đã đăng nhập: trả về true.
// Chưa đăng nhập: báo cho khách, chuyển tới form đăng nhập, đăng nhập xong sẽ quay lại trangDich.
function yeuCauDangNhap(trangDich = "muahang.html") {
    if (daDangNhap()) return true;
    alert("Bạn cần đăng nhập tài khoản BigBite trước khi đặt hàng.");
    window.location.href = `trangchu.html?redirect=${encodeURIComponent(trangDich)}#auth-section`;
    return false;
}

// Chỉ cho quay lại các trang .html của chính web này (chặn link lạ và mã "javascript:")
function layTrangQuayLai() {
    const trang = new URLSearchParams(window.location.search).get("redirect") || "";
    return /^[a-z0-9_-]+\.html(#[a-z0-9_-]+)?$/i.test(trang) ? trang : "";
}

/* ---------- Đơn hàng của tài khoản đang đăng nhập ---------- */

function layDonHangCuaUser() {
    const user = layUserHienTai();
    if (!user) return [];
    const ds = docLuuTru(`bigbite_orders_${user.username}`, []);
    return Array.isArray(ds) ? ds : [];
}

function luuDonHangCuaUser(ds) {
    const user = layUserHienTai();
    if (!user) return;
    localStorage.setItem(`bigbite_orders_${user.username}`, JSON.stringify(ds));
}

/* ---------- Thanh tài khoản ở đầu trang ---------- */

function renderThanhTaiKhoan() {
    const box = document.getElementById("global-auth-bar");
    if (!box) return;
    const user = layUserHienTai();

    if (user) {
        box.innerHTML = `
            <span>Xin chào, <strong>${escapeHtml(user.name || user.username)}</strong></span>
            <a href="muahang.html#order-tracking-section">Đơn của tôi</a>
            <button type="button" onclick="dangXuat()">Đăng xuất</button>
        `;
    } else {
        box.innerHTML = `
            <span>Bạn chưa đăng nhập</span>
            <a href="trangchu.html#auth-section">Đăng nhập / Đăng ký</a>
        `;
    }
}

/* ---------- Mã hoá mật khẩu ----------
   Không lưu mật khẩu thật, chỉ lưu chuỗi băm SHA-256 kèm "salt" ngẫu nhiên của từng tài khoản. */

function taoSalt() {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    return Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
}

function bamMatKhau(matKhau, salt) {
    let ketQua = sha256(salt + ":" + matKhau);
    for (let i = 0; i < 2000; i++) ketQua = sha256(salt + ":" + ketQua);
    return ketQua;
}

// Thuật toán SHA-256 chuẩn, viết bằng JavaScript để chạy được cả khi mở file trực tiếp
const SHA256_K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
];

function sha256(chuoi) {
    const duLieu = new TextEncoder().encode(chuoi);
    const doDai = duLieu.length;
    const khoi = new Uint8Array(((doDai + 8) >> 6) * 64 + 64);
    khoi.set(duLieu);
    khoi[doDai] = 0x80;
    const view = new DataView(khoi.buffer);
    view.setUint32(khoi.length - 8, Math.floor(doDai / 0x20000000));
    view.setUint32(khoi.length - 4, (doDai << 3) >>> 0);

    const xoay = (x, n) => (x >>> n) | (x << (32 - n));
    const h = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const w = new Int32Array(64);

    for (let p = 0; p < khoi.length; p += 64) {
        for (let i = 0; i < 16; i++) w[i] = view.getInt32(p + i * 4);
        for (let i = 16; i < 64; i++) {
            const s0 = xoay(w[i - 15], 7) ^ xoay(w[i - 15], 18) ^ (w[i - 15] >>> 3);
            const s1 = xoay(w[i - 2], 17) ^ xoay(w[i - 2], 19) ^ (w[i - 2] >>> 10);
            w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
        }
        let [a, b, c, d, e, f, g, k] = h;
        for (let i = 0; i < 64; i++) {
            const s1 = xoay(e, 6) ^ xoay(e, 11) ^ xoay(e, 25);
            const t1 = (k + s1 + ((e & f) ^ (~e & g)) + SHA256_K[i] + w[i]) | 0;
            const s0 = xoay(a, 2) ^ xoay(a, 13) ^ xoay(a, 22);
            const t2 = (s0 + ((a & b) ^ (a & c) ^ (b & c))) | 0;
            k = g; g = f; f = e; e = (d + t1) | 0;
            d = c; c = b; b = a; a = (t1 + t2) | 0;
        }
        [a, b, c, d, e, f, g, k].forEach((giaTri, i) => { h[i] = (h[i] + giaTri) | 0; });
    }
    return h.map(x => (x >>> 0).toString(16).padStart(8, "0")).join("");
}

/* ---------- Chạy khi mở trang ---------- */

// Tài khoản tạo từ bản cũ còn lưu mật khẩu dạng chữ thường: đổi sang dạng đã băm
(function chuyenDoiTaiKhoanCu() {
    const users = layDanhSachTaiKhoan();
    if (users.some(u => u.password !== undefined)) {
        users.forEach(u => {
            if (u.password === undefined) return;
            u.salt = taoSalt();
            u.passwordHash = bamMatKhau(u.password, u.salt);
            delete u.password;
        });
        localStorage.setItem(USERS_KEY, JSON.stringify(users));
    }
    const phien = docLuuTru(AUTH_SESSION_KEY, null);
    if (phien && phien.password !== undefined) {
        localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify({ username: phien.username }));
    }
})();

document.addEventListener("DOMContentLoaded", renderThanhTaiKhoan);
window.addEventListener("pageshow", renderThanhTaiKhoan);
