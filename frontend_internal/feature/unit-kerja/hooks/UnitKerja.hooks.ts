"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { createApiClient } from "@/lib/api";

const api = createApiClient("/master-data");

const getErrorMessage = (error: any) => {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.response?.data?.detail ||
    error?.message ||
    "Terjadi kesalahan"
  );
};

export interface UnitKerjaItem {
  unit_kerja_id: number;
  nama: string;
  created_at?: string;
  updated_at?: string;
}

export function useUnitKerjaQuery(params: {
  page: number;
  limit: number;
  search?: string;
}) {
  return useQuery({
    queryKey: ["unit-kerja", params],
    queryFn: async () => {
      const { data } = await api.get("/unit-kerja", {
        params,
      });
      return data as {
        data: UnitKerjaItem[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
      };
    },
  });
}

export function useCreateUnitKerja() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { nama: string }) => {
      const { data } = await api.post("/unit-kerja", payload);
      return data;
    },
    onSuccess: (data: any) => {
      toast.success(data?.message || "Unit kerja berhasil ditambahkan");
      queryClient.invalidateQueries({ queryKey: ["unit-kerja"] });
    },
    onError: (error: any) => {
      toast.error(getErrorMessage(error));
    },
  });
}

export function useUpdateUnitKerja() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, nama }: { id: number; nama: string }) => {
      const { data } = await api.put(`/unit-kerja/${id}`, {
        nama,
      });
      return data;
    },
    onSuccess: (data: any) => {
      toast.success(data?.message || "Unit kerja berhasil diperbarui");
      queryClient.invalidateQueries({ queryKey: ["unit-kerja"] });
    },
    onError: (error: any) => {
      toast.error(getErrorMessage(error));
    },
  });
}

export function useDeleteUnitKerja() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const { data } = await api.delete(`/unit-kerja/${id}`);
      return data;
    },
    onSuccess: (data: any) => {
      toast.success(data?.message || "Unit kerja berhasil dihapus");
      queryClient.invalidateQueries({ queryKey: ["unit-kerja"] });
    },
    onError: (error: any) => {
      toast.error(getErrorMessage(error));
    },
  });
}
