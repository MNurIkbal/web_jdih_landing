import { createApiClient } from "@/lib/api";
import { PaginationParams, SpringPage } from "@/types/GlobalType";
import { DokumenHukum, DokumenHukumRequest } from "../types/DokumenHukum.type";



const api = createApiClient("/master-data");
const externalApi = createApiClient("");

export const fetchDokumenHukum = async (
  params: PaginationParams
): Promise<SpringPage<DokumenHukum>> => {
  const res = await externalApi.get("/dokumen-external", { params });
  return res.data;
};

export const fetchByIdDokumenHukum = async (
  id: number
): Promise<DokumenHukum> => {
  const res = await api.get(`/dokumen-hukum/${id}`);
  return res.data.data;
};

export const createDokumenHukum = async (
  data: DokumenHukumRequest
): Promise<DokumenHukumRequest> => {
  const res = await api.post("/dokumen-hukum", data);
  return res.data.data;
};

export const useupdateDokumenHukum = async (
  id: number,
  data: DokumenHukumRequest
): Promise<DokumenHukumRequest> => {
  const res = await api.put(`/dokumen-hukum/${id}`, data);
  return res.data.data;
};

export const deleteDokumenHukum = async (
  id: number
): Promise<void> => {
  await api.delete(`/dokumen-hukum/${id}`);
};