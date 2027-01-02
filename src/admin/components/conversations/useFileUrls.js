import { useEffect, useRef, useState } from "react";

import { getFileUrls } from "../../../services/conversations";

const RENEW_MS = 50 * 60_000; // o link vale 1 hora

// Endereço de cada arquivo já trazido: { caminho: link }
export default function useFileUrls(messages) {
  const [urls, setUrls] = useState({});
  const known = useRef(new Map());

  useEffect(() => {
    const now = Date.now();
    const missing = (messages ?? []).map((message) => message.file_path).filter((path) => path && !(known.current.get(path) > now - RENEW_MS));
    if (!missing.length) return;

    missing.forEach((path) => known.current.set(path, now));
    getFileUrls(missing)
      .then((found) => setUrls((current) => ({ ...current, ...Object.fromEntries(found) })))
      .catch((err) => {
        // Libera para tentar na próxima leitura
        missing.forEach((path) => known.current.delete(path));
        console.error("Erro ao abrir arquivos:", err);
      });
  }, [messages]);

  return urls;
}
