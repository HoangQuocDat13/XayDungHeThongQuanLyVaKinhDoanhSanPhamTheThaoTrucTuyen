import axios from "axios";

const duongDanBackend: string =
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

// Khởi tạo đối tượng axiosClient dùng chung cho toàn bộ dự án
export const axiosClient = axios.create({
    baseURL: duongDanBackend,
    headers: {
        "Content-Type": "application/json",
    },
    timeout: 15000,
});

// 1. Tự động đính kèm JWT token vào Header Authorization trước khi gửi Request
axiosClient.interceptors.request.use(
    function (config) {
        if (typeof window !== "undefined") {
            const tokenLuuTru: string | null = localStorage.getItem(
                "sportzone_access_token"
            );
            if (tokenLuuTru !== null && tokenLuuTru !== "") {
                config.headers.Authorization = "Bearer " + tokenLuuTru;
            }
        }
        return config;
    },
    function (error) {
        return Promise.reject(error);
    }
);

// 2. Tự động xử lý khi Backend trả về lỗi 401 (Token hết hạn sau 2h hoặc không hợp lệ)
axiosClient.interceptors.response.use(
    function (response) {
        return response;
    },
    function (error) {
        if (
            typeof window !== "undefined" &&
            error &&
            error.response &&
            error.response.status === 401
        ) {
            // Không tự động chuyển trang nếu đang ở ngay trang login hoặc register
            const duongDanHienTai: string = window.location.pathname;
            if (
                duongDanHienTai !== "/login" &&
                duongDanHienTai !== "/register"
            ) {
                localStorage.removeItem("sportzone_access_token");
                localStorage.removeItem("sportzone-auth");
                localStorage.removeItem("sportzone-cart");
                window.location.href = "/login";
            }
        }
        return Promise.reject(error);
    }
);

// Hàm hỗ trợ lấy câu thông báo lỗi từ backend trả về
export function layThongBaoLoiTuBackend(error: unknown): string {
    if (
        typeof error === "object" &&
        error !== null &&
        "response" in error
    ) {
        const phanHoi = (
            error as { response?: { data?: { message?: string | string[] } } }
        ).response;
        const duLieuLoi = phanHoi?.data;
        if (duLieuLoi) {
            if (Array.isArray(duLieuLoi.message) && duLieuLoi.message.length > 0) {
                return duLieuLoi.message[0];
            }
            if (typeof duLieuLoi.message === "string" && duLieuLoi.message !== "") {
                return duLieuLoi.message;
            }
        }
    }
    return "Đã có lỗi xảy ra khi kết nối tới máy chủ";
}