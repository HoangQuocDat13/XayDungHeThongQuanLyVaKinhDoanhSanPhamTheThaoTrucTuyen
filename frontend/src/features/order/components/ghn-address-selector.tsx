"use client";

import { useEffect, useState } from "react";
import { Select } from "@/components/ui/select";
import {
    layDanhSachPhuongGhnApi,
    layDanhSachQuanGhnApi,
    layDanhSachTinhGhnApi,
    type GhnDistrict,
    type GhnProvince,
    type GhnWard,
} from "@/features/order/services/orders.service";
import { layThongBaoLoiTuBackend } from "@/lib/axios-client";

export interface GhnAddressSelectionValue {
    thanhPho: string;
    quan: string;
    phuong: string;
    maTinhGhn: number | null;
    maQuanGhn: number | null;
    maPhuongGhn: string | null;
}

interface GhnAddressSelectorProps {
    value: GhnAddressSelectionValue;
    onChange: (next: GhnAddressSelectionValue) => void;
}

export function GhnAddressSelector({
    value,
    onChange,
}: GhnAddressSelectorProps) {
    const [provinces, setProvinces] = useState<GhnProvince[]>([]);
    const [districts, setDistricts] = useState<GhnDistrict[]>([]);
    const [wards, setWards] = useState<GhnWard[]>([]);

    const [loadingProvinces, setLoadingProvinces] = useState<boolean>(false);
    const [loadingDistricts, setLoadingDistricts] = useState<boolean>(false);
    const [loadingWards, setLoadingWards] = useState<boolean>(false);
    const [ghnError, setGhnError] = useState<string | null>(null);

    // 1. Tải danh sách Tỉnh / Thành từ GHN Sandbox
    useEffect(() => {
        let cancelled = false;
        async function loadProvinces() {
            setLoadingProvinces(true);
            setGhnError(null);
            try {
                const ds = await layDanhSachTinhGhnApi();
                if (!cancelled) setProvinces(ds);
            } catch (error) {
                if (!cancelled) setGhnError(layThongBaoLoiTuBackend(error));
            } finally {
                if (!cancelled) setLoadingProvinces(false);
            }
        }
        loadProvinces();
        return () => {
            cancelled = true;
        };
    }, []);

    // 2. Tải danh sách Quận / Huyện khi chọn Tỉnh
    useEffect(() => {
        if (!value.maTinhGhn) {
            setDistricts([]);
            return;
        }
        let cancelled = false;
        async function loadDistricts() {
            setLoadingDistricts(true);
            setGhnError(null);
            try {
                const ds = await layDanhSachQuanGhnApi(value.maTinhGhn!);
                if (!cancelled) setDistricts(ds);
            } catch (error) {
                if (!cancelled) setGhnError(layThongBaoLoiTuBackend(error));
            } finally {
                if (!cancelled) setLoadingDistricts(false);
            }
        }
        loadDistricts();
        return () => {
            cancelled = true;
        };
    }, [value.maTinhGhn]);

    // 3. Tải danh sách Phường / Xã khi chọn Quận
    useEffect(() => {
        if (!value.maQuanGhn) {
            setWards([]);
            return;
        }
        let cancelled = false;
        async function loadWards() {
            setLoadingWards(true);
            setGhnError(null);
            try {
                const ds = await layDanhSachPhuongGhnApi(value.maQuanGhn!);
                if (!cancelled) setWards(ds);
            } catch (error) {
                if (!cancelled) setGhnError(layThongBaoLoiTuBackend(error));
            } finally {
                if (!cancelled) setLoadingWards(false);
            }
        }
        loadWards();
        return () => {
            cancelled = true;
        };
    }, [value.maQuanGhn]);

    function handleProvinceChange(provinceIdStr: string) {
        const provinceId = provinceIdStr ? Number(provinceIdStr) : null;
        const found = provinces.find((p) => p.ProvinceID === provinceId);
        onChange({
            thanhPho: found?.ProvinceName ?? "",
            quan: "",
            phuong: "",
            maTinhGhn: provinceId,
            maQuanGhn: null,
            maPhuongGhn: null,
        });
    }

    function handleDistrictChange(districtIdStr: string) {
        const districtId = districtIdStr ? Number(districtIdStr) : null;
        const found = districts.find((d) => d.DistrictID === districtId);
        onChange({
            ...value,
            quan: found?.DistrictName ?? "",
            phuong: "",
            maQuanGhn: districtId,
            maPhuongGhn: null,
        });
    }

    function handleWardChange(wardCode: string) {
        const found = wards.find((w) => w.WardCode === wardCode);
        onChange({
            ...value,
            phuong: found?.WardName ?? "",
            maPhuongGhn: wardCode || null,
        });
    }

    return (
        <div className="space-y-3 sm:col-span-2">
            <div className="grid gap-4 sm:grid-cols-3">
                <Select
                    label="Tỉnh / Thành phố"
                    required
                    disabled={loadingProvinces}
                    value={value.maTinhGhn ? String(value.maTinhGhn) : ""}
                    onChange={(e) => handleProvinceChange(e.target.value)}
                    options={[
                        {
                            value: "",
                            label: loadingProvinces
                                ? "Đang tải..."
                                : "-- Chọn Tỉnh / Thành --",
                        },
                        ...provinces.map((p) => ({
                            value: String(p.ProvinceID),
                            label: p.ProvinceName,
                        })),
                    ]}
                />

                <Select
                    label="Quận / Huyện"
                    required
                    disabled={!value.maTinhGhn || loadingDistricts}
                    value={value.maQuanGhn ? String(value.maQuanGhn) : ""}
                    onChange={(e) => handleDistrictChange(e.target.value)}
                    options={[
                        {
                            value: "",
                            label: loadingDistricts
                                ? "Đang tải..."
                                : "-- Chọn Quận / Huyện --",
                        },
                        ...districts.map((d) => ({
                            value: String(d.DistrictID),
                            label: d.DistrictName,
                        })),
                    ]}
                />

                <Select
                    label="Phường / Xã"
                    required
                    disabled={!value.maQuanGhn || loadingWards}
                    value={value.maPhuongGhn ?? ""}
                    onChange={(e) => handleWardChange(e.target.value)}
                    options={[
                        {
                            value: "",
                            label: loadingWards
                                ? "Đang tải..."
                                : "-- Chọn Phường / Xã --",
                        },
                        ...wards.map((w) => ({
                            value: w.WardCode,
                            label: w.WardName,
                        })),
                    ]}
                />
            </div>

            {ghnError && (
                <p
                    role="alert"
                    className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900"
                >
                    {ghnError}
                </p>
            )}
        </div>
    );
}
