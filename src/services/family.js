import { isDemo, supabase } from "../lib/supabase";

/*
 * Portal da Família. O responsável entra com o celular e um código
 * de 6 dígitos que chega no WhatsApp (Supabase Auth, phone OTP).
 * Só lê pelas funções family_* do banco; nenhuma tabela é aberta.
 */

const PHOTO_BUCKET = "student-photos";

// Manda o código. Se o número não está em nenhuma ficha, o envio
// não acontece, mas a resposta é a mesma (não revela quem existe).
// Na demonstração, devolve o código para a tela mostrar.
export async function requestFamilyCode(e164) {
  const { data, error } = await supabase.auth.signInWithOtp({
    phone: e164,
    options: { channel: "sms" },
  });

  if (error) throw error;

  return data?.demo_code ?? null;
}

export async function verifyFamilyCode(e164, code) {
  const { data, error } = await supabase.auth.verifyOtp({
    phone: e164,
    token: code,
    type: "sms",
  });

  if (error) throw error;

  return data.session;
}

export async function signOutFamily() {
  await supabase.auth.signOut();
}

async function signedPhotoUrls(students) {
  const paths = students.map((s) => s.card_photo_path).filter(Boolean);
  if (!paths.length || isDemo) return new Map();

  const { data, error } = await supabase.storage
    .from(PHOTO_BUCKET)
    .createSignedUrls(paths, 60 * 60);

  if (error) return new Map();

  return new Map(data.filter((item) => item.signedUrl).map((item) => [item.path, item.signedUrl]));
}

export async function getFamilyHome() {
  const { data, error } = await supabase.rpc("family_home");
  if (error) throw error;

  const students = data?.students ?? [];
  const urls = await signedPhotoUrls(students);

  return {
    guardianName: data?.guardian_name ?? "",
    students: students.map((student) => ({
      ...student,
      // Na demonstração a foto fica guardada como data URL
      photo: isDemo ? student.card_photo_path : urls.get(student.card_photo_path) ?? null,
    })),
  };
}

export async function getActivePartners() {
  const { data, error } = await supabase
    .from("partners")
    .select("*")
    .eq("active", true)
    .order("sort")
    .order("name");

  if (error) throw error;

  return data ?? [];
}

// Reduz a foto no navegador (lado maior 640px, JPEG): sobe rápido no
// 4G e cabe folgado no limite do bucket
export function shrinkPhoto(file, maxSide = 640) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("Não foi possível ler a foto."))),
        "image/jpeg",
        0.85,
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Esse arquivo não é uma foto."));
    };

    img.src = url;
  });
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Não foi possível ler a foto."));
    reader.readAsDataURL(blob);
  });
}

export async function uploadCardPhoto(studentId, file) {
  const blob = await shrinkPhoto(file);

  if (isDemo) {
    const dataUrl = await blobToDataUrl(blob);
    const { error } = await supabase.rpc("family_set_photo", { p_student_id: studentId, p_path: dataUrl });
    if (error) throw error;
    return;
  }

  // Nome novo a cada envio: a URL assinada antiga não mostra a foto velha do cache
  const path = `${studentId}/${Date.now()}.jpg`;

  const { error: uploadError } = await supabase.storage
    .from(PHOTO_BUCKET)
    .upload(path, blob, { contentType: "image/jpeg" });

  if (uploadError) throw uploadError;

  const { error } = await supabase.rpc("family_set_photo", { p_student_id: studentId, p_path: path });
  if (error) throw error;
}
