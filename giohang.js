/* =====================================================================
   giohang.js - Giỏ hàng dùng chung cho sanpham.html và muahang.html
   Mỗi món trong giỏ có dạng: { name, price, img, soluong }
   Cần nạp auth.js trước file này (dùng hàm docLuuTru).
   ===================================================================== */
const CART_KEY = "bigbite_cart";

// Đưa một món về đúng dạng chung (đọc được cả giỏ hàng lưu từ bản cũ: ten, gia, anh)
function chuanHoaMon(item) {
    return {
        name: String(item?.name ?? item?.ten ?? "Món BigBite"),
        price: Math.max(0, Number(item?.price ?? item?.gia) || 0),
        img: item?.img ?? item?.anh ?? "",
        soluong: Math.max(1, parseInt(item?.soluong, 10) || 1)
    };
}

// Lấy giỏ hàng, các dòng trùng tên món được gộp thành một dòng
function layGioHang() {
    const raw = docLuuTru(CART_KEY, []);
    if (!Array.isArray(raw)) return [];
    const cart = [];
    raw.map(chuanHoaMon).forEach(mon => {
        const daCo = cart.find(sp => sp.name === mon.name);
        if (daCo) daCo.soluong += mon.soluong;
        else cart.push(mon);
    });
    return cart;
}

function luuGioHang(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

function xoaGioHang() {
    localStorage.removeItem(CART_KEY);
}

// Thêm 1 phần của món vào giỏ
function themMonVaoGio(sanPham) {
    const cart = layGioHang();
    const daCo = cart.find(sp => sp.name === sanPham.name);
    if (daCo) daCo.soluong += 1;
    else cart.push(chuanHoaMon(sanPham));
    luuGioHang(cart);
}

function tinhTongTien(cart) {
    return cart.reduce((tong, sp) => tong + sp.price * sp.soluong, 0);
}

function tinhTongSoLuong(cart) {
    return cart.reduce((tong, sp) => tong + sp.soluong, 0);
}
