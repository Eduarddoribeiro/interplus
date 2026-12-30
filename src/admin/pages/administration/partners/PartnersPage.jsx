import { useEffect, useState } from "react";

import CrudPage from "../components/CrudPage";
import CrudTable from "../components/CrudTable";
import CrudModal from "../components/CrudModal";
import FormField from "../components/FormField";
import StatusBadge from "../components/StatusBadge";
import { toast } from "../../../components/common/Toaster";

import { getPartners, savePartner } from "../../../../services/administration/partners";
import { errorMessage } from "../../../../helpers/errorMessage";
import { BRAND } from "../../../../constants/brand";
import { Button, inputClass } from "../../../ui";

const EMPTY = {
  name: "",
  category: "",
  discount: "",
  description: "",
  address: "",
  city: BRAND.city,
  maps_url: "",
  whatsapp: "",
  instagram: "",
  site: "",
  sort: 0,
  active: true,
};

const FIELDS = [
  { name: "name", label: "Nome" },
  { name: "category", label: "Tipo", placeholder: "Comer, Saúde, Esporte…" },
  { name: "discount", label: "Desconto", placeholder: "10% ou Avaliação grátis" },
  { name: "description", label: "Descrição", textarea: true },
  { name: "address", label: "Endereço" },
  { name: "city", label: "Cidade" },
  { name: "maps_url", label: "Link do Google Maps (opcional)" },
  { name: "whatsapp", label: "WhatsApp" },
  { name: "instagram", label: "Instagram", placeholder: "@loja" },
  { name: "site", label: "Site (opcional)" },
];

export default function PartnersPage() {
  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      setLoading(true);
      setPartners(await getPartners());
    } catch (err) {
      toast(errorMessage(err, "Não foi possível carregar os parceiros."), { type: "error" });
    } finally {
      setLoading(false);
    }
  }

  function openForm(partner = null) {
    setEditing(partner);
    setForm(partner ? Object.fromEntries(Object.keys(EMPTY).map((key) => [key, partner[key] ?? EMPTY[key]])) : EMPTY);
    setOpen(true);
  }

  async function handleSave() {
    if (!form.name.trim()) {
      toast("Preencha o nome do parceiro.", { type: "error" });
      return;
    }

    // Campo vazio vira null, para o portal não mostrar link quebrado
    const row = Object.fromEntries(
      Object.entries(form).map(([key, value]) => [key, typeof value === "string" ? value.trim() || null : value]),
    );

    try {
      await savePartner(editing?.id, row);
      setOpen(false);
      toast(editing ? "Parceiro salvo." : "Parceiro cadastrado.", { type: "success" });
      await load();
    } catch (err) {
      toast(errorMessage(err, "Não foi possível salvar o parceiro."), { type: "error" });
    }
  }

  return (
    <>
      <CrudPage title="Parceiros" createLabel="Novo parceiro" onCreate={() => openForm()}>
        <CrudTable
          columns={["Nome", "Tipo", "Desconto", "Situação", ""]}
          emptyMessage={loading ? "Carregando…" : "Nenhum parceiro cadastrado."}
        >
          {partners.map((partner) => (
            <tr key={partner.id} className="border-t border-line">
              <td className="px-4 py-3">{partner.name}</td>
              <td className="px-4 py-3">{partner.category}</td>
              <td className="px-4 py-3">{partner.discount}</td>
              <td className="px-4 py-3">
                <StatusBadge active={partner.active} />
              </td>
              <td className="px-4 py-2 text-right">
                <Button size="sm" variant="quiet" onClick={() => openForm(partner)}>
                  Editar
                </Button>
              </td>
            </tr>
          ))}
        </CrudTable>
      </CrudPage>

      <CrudModal
        open={open}
        title={editing ? "Editar parceiro" : "Novo parceiro"}
        onClose={() => setOpen(false)}
        onSave={handleSave}
      >
        {FIELDS.map((field) => (
          <FormField key={field.name} label={field.label}>
            {field.textarea ? (
              <textarea
                rows={3}
                value={form[field.name] ?? ""}
                onChange={(e) => setForm({ ...form, [field.name]: e.target.value })}
                className={inputClass}
              />
            ) : (
              <input
                value={form[field.name] ?? ""}
                placeholder={field.placeholder}
                onChange={(e) => setForm({ ...form, [field.name]: e.target.value })}
                className={inputClass}
              />
            )}
          </FormField>
        ))}

        <FormField label="Ordem na lista">
          <input
            type="number"
            value={form.sort}
            onChange={(e) => setForm({ ...form, sort: Number(e.target.value) || 0 })}
            className={inputClass}
          />
        </FormField>

        <label className="flex items-center gap-3">
          <input
            type="checkbox"
            className="h-4 w-4 accent-ink"
            checked={form.active}
            onChange={(e) => setForm({ ...form, active: e.target.checked })}
          />
          <span>Aparece no Portal da Família</span>
        </label>
      </CrudModal>
    </>
  );
}
