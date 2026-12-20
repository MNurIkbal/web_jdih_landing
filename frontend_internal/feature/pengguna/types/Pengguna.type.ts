export type Pengguna = {
  id: number;
  nama: string;
  email: string;
  role: string;
  unit_kerja?: string | null;
  foto: string | null;
};

export type PenggunaRequest = {
  nama: string;
  email: string;
  password?: string;
  role: string;
  unit_kerja?: string | null;
  foto?: string | File | null;
};