"use client";

import { useState } from "react";
import { CheckCircle2, MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "react-toastify";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { GhnAddressSelector } from "@/features/order/components/ghn-address-selector";
import type { AuthUser } from "@/features/auth/store/auth-store";
import {
    capNhatDiaChiApi,
    datDiaChiMacDinhApi,
    themDiaChiMoiApi,
    xoaDiaChiApi,
} from "@/features/user/services/users.service";
import { layThongBaoLoiTuBackend } from "@/lib/axios-client";
import { formatDiaChi } from "@/lib/utils";
import type { DiaChi } from "@/types";

interface ProfileAddressesTabProps {
    user: AuthUser;
    addresses: DiaChi[];
    onAddressesChange: (nextAddresses: DiaChi[]) => void;
}

const INITIAL_ADDRESS_FORM = {
    tenNguoiNhan: "",
    soDienThoai: "",
    duong: "",
    phuong: "",
    quan: "",
    thanhPho: "",
    maTinhGhn: null as number | null,
    maQuanGhn: null as number | null,
    maPhuongGhn: null as string | null,
    macDinh: false,
};

export function ProfileAddressesTab({
    user,
    addresses,
    onAddressesChange,
}: ProfileAddressesTabProps) {
    const [addrModalOpen, setAddrModalOpen] = useState<boolean>(false);
    const [editingAddrId, setEditingAddrId] = useState<string | null>(null);
    const [deleteAddrId, setDeleteAddrId] = useState<string | null>(null);
    const [dangXuLy, setDangXuLy] = useState<boolean>(false);
    const [form, setForm] = useState(INITIAL_ADDRESS_FORM);

    function openAddAddressModal() {
        setEditingAddrId(null);
        setForm({
            ...INITIAL_ADDRESS_FORM,
            tenNguoiNhan: user.hoTen ?? "",
            soDienThoai: user.nguoiDung?.soDienThoai ?? "",
        });
        setAddrModalOpen(true);
    }

    function openEditAddressModal(address: DiaChi) {
        setEditingAddrId(address.id);
        setForm({
            tenNguoiNhan: address.tenNguoiNhan,
            soDienThoai: address.soDienThoai,
            duong: address.duong,
            phuong: address.phuong,
            quan: address.quan,
            thanhPho: address.thanhPho,
            maTinhGhn: address.maTinhGhn ?? null,
            maQuanGhn: address.maQuanGhn ?? null,
            maPhuongGhn: address.maPhuongGhn ?? null,
            macDinh: address.macDinh,
        });
        setAddrModalOpen(true);
    }

    async function handleAddAddress(e: React.FormEvent) {
        e.preventDefault();
        const payload = {
            tenNguoiNhan: form.tenNguoiNhan.trim(),
            soDienThoai: form.soDienThoai.trim(),
            duong: form.duong.trim(),
            phuong: form.phuong.trim(),
            quan: form.quan.trim(),
            thanhPho: form.thanhPho.trim(),
            maTinhGhn: form.maTinhGhn,
            maQuanGhn: form.maQuanGhn,
            maPhuongGhn: form.maPhuongGhn,
            macDinh: form.macDinh,
        };

        if (
            !payload.tenNguoiNhan ||
            !payload.soDienThoai ||
            !payload.duong ||
            !payload.phuong ||
            !payload.quan ||
            !payload.thanhPho ||
            !payload.maQuanGhn ||
            !payload.maPhuongGhn
        ) {
            toast.error(
                "Vui lòng điền đầy đủ thông tin và chọn đủ Tỉnh/Thành, Quận/Huyện, Phường/Xã."
            );
            return;
        }

        setDangXuLy(true);
        try {
            const ketQua = editingAddrId
                ? await capNhatDiaChiApi(editingAddrId, payload)
                : await themDiaChiMoiApi(payload);
            onAddressesChange(ketQua.danhSachDiaChi);
            setAddrModalOpen(false);
            setEditingAddrId(null);
            toast.success(ketQua.thongBao);
        } catch (error) {
            toast.error(layThongBaoLoiTuBackend(error));
        } finally {
            setDangXuLy(false);
        }
    }

    async function handleSetDefaultAddress(id: string) {
        setDangXuLy(true);
        try {
            const ketQua = await datDiaChiMacDinhApi(id);
            onAddressesChange(ketQua.danhSachDiaChi);
            toast.success(ketQua.thongBao);
        } catch (error) {
            toast.error(layThongBaoLoiTuBackend(error));
        } finally {
            setDangXuLy(false);
        }
    }

    async function handleDeleteAddress() {
        if (!deleteAddrId) return;

        setDangXuLy(true);
        try {
            const ketQua = await xoaDiaChiApi(deleteAddrId);
            onAddressesChange(ketQua.danhSachDiaChi);
            setDeleteAddrId(null);
            toast.info(ketQua.thongBao);
        } catch (error) {
            toast.error(layThongBaoLoiTuBackend(error));
        } finally {
            setDangXuLy(false);
        }
    }

    return (
        <div>
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h2 className="text-lg font-bold text-slate-900">
                        Sổ địa chỉ nhận hàng ({addresses.length})
                    </h2>
                    <p className="mt-1 text-sm text-slate-600">
                        Quản lý các địa chỉ giao hàng để thanh toán nhanh chóng hơn.
                    </p>
                </div>
                <Button leftIcon={<Plus size={16} />} onClick={openAddAddressModal}>
                    Thêm địa chỉ mới
                </Button>
            </div>

            {addresses.length > 0 ? (
                <div className="mt-6 space-y-4">
                    {addresses.map((address) => (
                        <article
                            key={address.id}
                            className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-slate-200 p-4 sm:p-6"
                        >
                            <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <p className="text-sm font-bold text-slate-900">
                                        {address.tenNguoiNhan}
                                    </p>
                                    <span className="text-slate-300">|</span>
                                    <p className="text-sm text-slate-700">
                                        {address.soDienThoai}
                                    </p>
                                    {address.macDinh && (
                                        <Badge size="sm" variant="primary">
                                            Mặc định
                                        </Badge>
                                    )}
                                </div>
                                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                                    {formatDiaChi(
                                        address.duong,
                                        address.phuong,
                                        address.quan,
                                        address.thanhPho
                                    )}
                                </p>
                            </div>

                            <div className="flex items-center gap-2">
                                {!address.macDinh && (
                                    <Button
                                        variant="outline"
                                        size="xs"
                                        disabled={dangXuLy}
                                        leftIcon={<CheckCircle2 size={14} />}
                                        onClick={() => handleSetDefaultAddress(address.id)}
                                    >
                                        Đặt mặc định
                                    </Button>
                                )}
                                <Button
                                    variant="secondary"
                                    size="xs"
                                    disabled={dangXuLy}
                                    leftIcon={<Pencil size={14} />}
                                    onClick={() => openEditAddressModal(address)}
                                >
                                    Sửa
                                </Button>
                                <button
                                    type="button"
                                    disabled={dangXuLy}
                                    onClick={() => setDeleteAddrId(address.id)}
                                    aria-label={`Xóa địa chỉ của ${address.tenNguoiNhan}`}
                                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-red-50 hover:text-danger transition-colors"
                                >
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        </article>
                    ))}
                </div>
            ) : (
                <div className="mt-6">
                    <EmptyState
                        icon={MapPin}
                        title="Chưa có địa chỉ nhận hàng nào"
                        description="Thêm địa chỉ giao hàng mặc định để tiết kiệm thời gian khi đặt đơn."
                    />
                </div>
            )}

            <Modal
                open={addrModalOpen}
                onClose={() => {
                    setAddrModalOpen(false);
                    setEditingAddrId(null);
                }}
                title={
                    editingAddrId
                        ? "Cập nhật địa chỉ nhận hàng"
                        : "Thêm địa chỉ nhận hàng mới"
                }
                description="Điền đầy đủ thông tin người nhận để giao hàng chính xác."
            >
                <form onSubmit={handleAddAddress} className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Input
                            label="Họ và tên người nhận"
                            required
                            value={form.tenNguoiNhan}
                            onChange={(e) =>
                                setForm({ ...form, tenNguoiNhan: e.target.value })
                            }
                        />
                        <Input
                            label="Số điện thoại"
                            type="tel"
                            required
                            value={form.soDienThoai}
                            onChange={(e) =>
                                setForm({ ...form, soDienThoai: e.target.value })
                            }
                        />
                    </div>
                    <Input
                        label="Số nhà, tên đường"
                        required
                        value={form.duong}
                        onChange={(e) => setForm({ ...form, duong: e.target.value })}
                        placeholder="Ví dụ: 180 Cao Lỗ"
                    />
                    <GhnAddressSelector
                        value={{
                            thanhPho: form.thanhPho,
                            quan: form.quan,
                            phuong: form.phuong,
                            maTinhGhn: form.maTinhGhn,
                            maQuanGhn: form.maQuanGhn,
                            maPhuongGhn: form.maPhuongGhn,
                        }}
                        onChange={(ghnVal) =>
                            setForm({
                                ...form,
                                thanhPho: ghnVal.thanhPho,
                                quan: ghnVal.quan,
                                phuong: ghnVal.phuong,
                                maTinhGhn: ghnVal.maTinhGhn,
                                maQuanGhn: ghnVal.maQuanGhn,
                                maPhuongGhn: ghnVal.maPhuongGhn,
                            })
                        }
                    />
                    <Checkbox
                        label="Đặt làm địa chỉ nhận hàng mặc định"
                        checked={form.macDinh}
                        onChange={(e) => setForm({ ...form, macDinh: e.target.checked })}
                    />
                    <div className="flex justify-end gap-2 pt-2">
                        <Button
                            type="button"
                            variant="secondary"
                            onClick={() => setAddrModalOpen(false)}
                        >
                            Hủy
                        </Button>
                        <Button type="submit" loading={dangXuLy}>
                            Lưu địa chỉ
                        </Button>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                open={Boolean(deleteAddrId)}
                onClose={() => setDeleteAddrId(null)}
                onConfirm={handleDeleteAddress}
                title="Xóa địa chỉ nhận hàng?"
                description="Địa chỉ này sẽ bị xóa khỏi sổ địa chỉ của bạn."
            />
        </div>
    );
}