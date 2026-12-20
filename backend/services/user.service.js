const bcrypt = require("bcrypt");

const userRepository = require("../repositories/user.repository");


// ============================================================
// GET ALL
// ============================================================


const getAll = async ({
    search = "",
    page = 1,
    size = 10,
} = {}) => {
    page = Number(page);
    size = Number(size);

    if (
        !Number.isInteger(page) ||
        page < 1
    ) {
        page = 1;
    }

    if (
        !Number.isInteger(size) ||
        size < 1
    ) {
        size = 10;
    }

    if (size > 100) {
        size = 100;
    }

    const result =
        await userRepository.findAll({
            search,
            page,
            size,
        });

    const backendUrl =
        process.env.APP_BACKEND_URL ||
        "https://jdih-be.asiasistem.com";

    const imageBaseUrl =
        `${backendUrl.replace(/\/$/, "")}/uploads/users`;

    const data = result.data.map(
        (item) => ({
            ...item,

            foto: item.foto
                ? `${imageBaseUrl}/${item.foto}`
                : null,
        })
    );

    const totalPages = Math.ceil(
        result.total / size
    );

    return {
        data,

        pagination: {
            page,
            size,
            total: result.total,
            totalPages,
        },
    };
};


// ============================================================
// GET BY ID
// ============================================================

const getById = async (id) => {

    const user = await userRepository.findById(id);

    if (!user) {
        throw new Error("User tidak ditemukan");
    }

    return user;
};


const create = async ({
    nama,
    email,
    password,
    role = "USER",
    unit_kerja = null,
    foto = null,
}) => {

    if (!nama) {
        throw new Error("Nama wajib diisi");
    }

    if (!email) {
        throw new Error("Email wajib diisi");
    }

    if (!password) {
        throw new Error("Password wajib diisi");
    }

    if (role === "pengguna" && (!unit_kerja || !String(unit_kerja).trim())) {
        throw new Error("Unit kerja wajib dipilih");
    }

    const normalizedEmail = String(email).trim().toLowerCase();

    const existingUser =
        await userRepository.findByEmail(normalizedEmail);

    if (existingUser) {
        throw new Error("Email sudah terdaftar. Silakan gunakan email lain.");
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(
        password,
        12
    );

    return await userRepository.create({
        nama: String(nama).trim(),
        email: normalizedEmail,
        password: hashedPassword,
        role,
        unit_kerja: role === "pengguna" ? unit_kerja : null,
        foto,
    });
};



const update = async (
    id,
    {
        nama,
        email,
        role,
        unit_kerja,
        foto,
    }
) => {
    const existingUser =
        await userRepository.findById(id);

    if (!existingUser) {
        throw new Error(
            "User tidak ditemukan"
        );
    }

    if (!nama || !nama.trim()) {
        throw new Error(
            "Nama wajib diisi"
        );
    }

    if (!email || !email.trim()) {
        throw new Error(
            "Email wajib diisi"
        );
    }

    const normalizedEmail = String(email).trim().toLowerCase();

    const emailUser =
        await userRepository.findByEmail(
            normalizedEmail
        );

    if (
        emailUser &&
        Number(emailUser.id) !== Number(id)
    ) {
        throw new Error(
            "Email sudah terdaftar. Silakan gunakan email lain."
        );
    }

    const nextRole = role ? String(role).trim().toLowerCase() : existingUser.role;
    const nextUnitKerja = nextRole === "pengguna"
        ? (unit_kerja !== undefined ? unit_kerja : existingUser.unit_kerja)
        : null;

    if (nextRole === "pengguna" && (!nextUnitKerja || !String(nextUnitKerja).trim())) {
        throw new Error("Unit kerja wajib dipilih");
    }

    return await userRepository.update(
        id,
        {
            nama: nama.trim(),
            email: normalizedEmail,
            role: nextRole,
            unit_kerja: nextUnitKerja,
            foto:
                foto ||
                existingUser.foto,
        }
    );
};


const remove = async (id) => {

    const user =
        await userRepository.findById(id);

    if (!user) {
        throw new Error("User tidak ditemukan");
    }

    await userRepository.softDelete(id);

    return {
        message: "User berhasil dihapus",
    };
};

const updatePassword = async (id, password) => {
  if (!id) {
    throw new Error("ID user wajib diisi");
  }

  if (!password || password.trim() === "") {
    throw new Error("Password wajib diisi");
  }

  if (password.length < 6) {
    throw new Error("Password minimal 6 karakter");
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  return await userRepository.updatePassword(
    id,
    hashedPassword
  );
};


module.exports = {
    getAll,
    getById,
    create,
    update,
    remove,
    updatePassword
};