/*
 * Cliente de demonstração: imita o pedaço do supabase-js que o
 * painel usa (from/select/filtros/insert/update/delete, rpc e auth)
 * sobre tabelas guardadas na memória do navegador.
 *
 * Nada aqui fala com a internet. Os dados vêm de seed.js e as
 * alterações ficam na sessionStorage da aba (somem ao fechar).
 */

import { buildSeed } from "./seed";
import { STUDENT_TASKS } from "../constants/studentTasks";
import { toLocalISO } from "../helpers/dashboardSummary";
import { nextDevStatus } from "../helpers/myBoard";
import { phoneKey } from "../helpers/conversations";
import { nextDueDate } from "../helpers/taskBoard";
import { normalizeBrPhone } from "../helpers/familyPortal";

// v2: alunos, responsáveis, matrículas e eventos
const STORAGE_KEY = "demo-db-v15";
const AUTH_KEY = "demo-signed-out";
const FAMILY_KEY = "demo-family-phone";
const OTP_KEY = "demo-family-otp";

/* =========================================================
 * BANCO EM MEMÓRIA
 * =======================================================*/

function loadDb() {
  try {
    const saved = sessionStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch {
    // sem storage: segue com os dados iniciais
  }

  // Grava já os dados iniciais: os ids são sorteados, e sem isso
  // recarregar a página (F5 ou link direto) não acha mais o aluno
  const seed = buildSeed();
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
  } catch {
    // sem storage: segue só na memória
  }
  return seed;
}

// Carregado só quando o cliente de demonstração é criado, para o
// site real não levar os dados fictícios junto
let db = null;

function persist() {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // sem storage: as mudanças valem só até recarregar a página
  }
}

export function resetDemoData() {
  db = buildSeed();
  persist();
}

function table(name) {
  if (!db) db = loadDb();
  if (!db[name]) db[name] = [];
  return db[name];
}

// Colunas conhecidas de uma tabela (união das chaves das linhas)
function columnsOf(name) {
  const columns = new Set();
  table(name).forEach((row) => Object.keys(row).forEach((key) => columns.add(key)));
  return columns;
}

const UUID_TABLES = new Set([
  "contacts",
  "experimental_sessions",
  "students",
  "guardians",
  "enrollments",
  "enrollment_tasks",
  "events",
  "enrollment_invites",
  "enrollment_consents",
  "staff_tasks",
  "staff_board_cards",
  "whatsapp_links",
  "whatsapp_chats",
  "whatsapp_messages",
  "parent_survey_responses",
]);

function nextId(name) {
  if (UUID_TABLES.has(name)) return crypto.randomUUID();

  return table(name).reduce((max, row) => Math.max(max, Number(row.id) || 0), 0) + 1;
}

const now = () => new Date().toISOString();

/* =========================================================
 * SELECT: "*, alias:tabela!fk(col, sub:tabela(...))"
 * =======================================================*/

function splitTopLevel(text) {
  const parts = [];
  let depth = 0;
  let current = "";

  for (const char of text) {
    if (char === "(") depth += 1;
    if (char === ")") depth -= 1;

    if (char === "," && depth === 0) {
      parts.push(current);
      current = "";
    } else {
      current += char;
    }
  }

  parts.push(current);

  return parts.map((part) => part.trim()).filter(Boolean);
}

function parseSelect(text = "*") {
  return splitTopLevel(text.replace(/\s+/g, " ")).map((item) => {
    const open = item.indexOf("(");

    if (open === -1) return { kind: "column", name: item };

    const head = item.slice(0, open).trim();
    const inner = item.slice(open + 1, item.lastIndexOf(")"));
    const [aliasPart, rest] = head.includes(":") ? head.split(":") : [null, head];
    const [target, hint] = rest.split("!");

    return {
      kind: "relation",
      alias: (aliasPart ?? target).trim(),
      table: target.trim(),
      hint: hint?.trim(),
      children: inner.trim() === "count" ? "count" : parseSelect(inner),
    };
  });
}

function singular(name) {
  if (name.endsWith("ies")) return `${name.slice(0, -3)}y`;
  if (name.endsWith("ches")) return name.slice(0, -2);
  if (name.endsWith("s")) return name.slice(0, -1);
  return name;
}

// Ligações que não seguem o nome padrão da coluna
const RELATION_OVERRIDES = {
  "experimental_sessions>training_group_schedules": { type: "one", column: "training_group_schedule_id" },
  "training_group_schedules>training_group_schedule_coaches": { type: "many", column: "schedule_id" },
};

function resolveRelation(from, relation) {
  const override = RELATION_OVERRIDES[`${from}>${relation.table}`];
  if (override) return override;

  if (relation.hint) {
    // ex.: contacts_interest_category_id_fkey -> interest_category_id
    const column = relation.hint.replace(/_fkey$/, "").replace(/^[a-z]+_/, "");
    return { type: "one", column };
  }

  const columns = columnsOf(from);

  if (columns.has(`${relation.alias}_id`)) return { type: "one", column: `${relation.alias}_id` };
  if (columns.has(`${singular(relation.table)}_id`)) {
    return { type: "one", column: `${singular(relation.table)}_id` };
  }

  return { type: "many", column: `${singular(from)}_id` };
}

function sameValue(a, b) {
  if (a == null || b == null) return a == null && b == null;
  return String(a) === String(b);
}

function project(row, fields, from) {
  const result = {};

  fields.forEach((field) => {
    if (field.kind === "column") {
      if (field.name === "*") Object.assign(result, row);
      else result[field.name] = row[field.name] ?? null;
      return;
    }

    const link = resolveRelation(from, field);

    if (link.type === "one") {
      const target = table(field.table).find((other) => sameValue(other.id, row[link.column]));
      result[field.alias] = target ? project(target, field.children, field.table) : null;
      return;
    }

    const children = table(field.table).filter((other) => sameValue(other[link.column], row.id));

    result[field.alias] =
      field.children === "count"
        ? [{ count: children.length }]
        : children.map((child) => project(child, field.children, field.table));
  });

  return result;
}

/* =========================================================
 * CONSULTA
 * =======================================================*/

function compare(a, b) {
  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;
  if (typeof a === "number" && typeof b === "number") return a - b;
  return String(a).localeCompare(String(b), "pt-BR");
}

class Query {
  constructor(tableName) {
    this.tableName = tableName;
    this.operation = "select";
    this.fields = "*";
    this.returning = null;
    this.filters = [];
    this.orders = [];
    this.limitCount = null;
    this.mode = null;
    this.countOnly = false;
  }

  select(fields = "*", options = {}) {
    if (this.operation === "select") {
      this.fields = fields;
      this.countOnly = Boolean(options.head);
    } else {
      this.returning = fields;
    }

    return this;
  }

  insert(values) {
    this.operation = "insert";
    this.values = Array.isArray(values) ? values : [values];
    return this;
  }

  update(values) {
    this.operation = "update";
    this.values = values;
    return this;
  }

  delete() {
    this.operation = "delete";
    return this;
  }

  eq(column, value) {
    this.filters.push((row) => sameValue(row[column], value));
    return this;
  }

  neq(column, value) {
    this.filters.push((row) => !sameValue(row[column], value));
    return this;
  }

  in(column, values) {
    this.filters.push((row) => values.some((value) => sameValue(row[column], value)));
    return this;
  }

  is(column, value) {
    this.filters.push((row) => (value === null ? row[column] == null : row[column] === value));
    return this;
  }

  not(column, operator, value) {
    if (operator === "is" && value === null) this.filters.push((row) => row[column] != null);
    return this;
  }

  gte(column, value) {
    this.filters.push((row) => row[column] != null && compare(row[column], value) >= 0);
    return this;
  }

  lte(column, value) {
    this.filters.push((row) => row[column] != null && compare(row[column], value) <= 0);
    return this;
  }

  order(column, { ascending = true, nullsFirst } = {}) {
    this.orders.push({ column, ascending, nullsFirst });
    return this;
  }

  limit(count) {
    this.limitCount = count;
    return this;
  }

  single() {
    this.mode = "single";
    return this;
  }

  maybeSingle() {
    this.mode = "maybe";
    return this;
  }

  matching() {
    return table(this.tableName).filter((row) => this.filters.every((test) => test(row)));
  }

  run() {
    const name = this.tableName;
    let rows;

    if (this.operation === "insert") {
      rows = this.values.map((values) => ({
        id: nextId(name),
        created_at: now(),
        updated_at: now(),
        ...(name === "coach_links" ? { token: crypto.randomUUID().replace(/-/g, "") } : {}),
        ...(name === "enrollment_invites"
          ? { expires_at: new Date(Date.now() + 7 * 86400000).toISOString(), used_at: null, revoked_at: null, reviewed_at: null }
          : {}),
        ...(name === "staff_tasks"
          ? { status: "todo", repeat: "none", next_created: false, done_at: null, created_by: DEMO_USER.id }
          : {}),
        ...(name === "staff_board_cards" ? newBoardCard() : {}),
        ...values,
      }));
      if (name === "staff_board_cards") rows.forEach(stampBoardCard);
      table(name).push(...rows);
      persist();
    } else if (this.operation === "update") {
      rows = this.matching();
      rows.forEach((row) =>
        name === "staff_tasks"
          ? updateStaffTask(row, this.values)
          : name === "staff_board_cards"
            ? updateBoardCard(row, this.values)
            : Object.assign(row, this.values),
      );
      if (name === "staff_board_cards") rows.forEach(stampBoardCard);
      persist();
    } else if (this.operation === "delete") {
      rows = this.matching();
      const kept = table(name).filter((row) => !rows.includes(row));
      db[name] = kept;
      persist();
    } else {
      rows = this.matching();
    }

    if (this.operation === "select") {
      if (this.countOnly) return { data: null, count: rows.length, error: null };

      rows = [...rows].sort((a, b) => {
        for (const { column, ascending, nullsFirst } of this.orders) {
          if (a[column] == null || b[column] == null) {
            if (a[column] == null && b[column] == null) continue;
            const nullFirst = nullsFirst ?? !ascending;
            return (a[column] == null) === nullFirst ? -1 : 1;
          }
          const result = compare(a[column], b[column]);
          if (result) return ascending ? result : -result;
        }
        return 0;
      });

      if (this.limitCount != null) rows = rows.slice(0, this.limitCount);
    }

    const fields = this.operation === "select" ? this.fields : this.returning;

    if (this.operation !== "select" && fields == null) return { data: null, error: null };

    const parsed = parseSelect(fields ?? "*");
    const data = rows.map((row) => project(row, parsed, name));

    if (this.mode === "single") {
      if (data.length !== 1) {
        return { data: null, error: { code: "PGRST116", message: "Registro não encontrado." } };
      }
      return { data: data[0], error: null };
    }

    if (this.mode === "maybe") return { data: data[0] ?? null, error: null };

    return { data, error: null };
  }

  then(resolve, reject) {
    try {
      return Promise.resolve(this.run()).then(resolve, reject);
    } catch (err) {
      return Promise.resolve({ data: null, error: { message: err.message } }).then(resolve, reject);
    }
  }
}

/* =========================================================
 * FUNÇÕES (rpc) — mesmas regras das funções do banco real
 * =======================================================*/

function todayISO() {
  const date = new Date();
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

function addDays(iso, days) {
  const date = new Date(`${iso}T12:00:00`);
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function isoWeekday(iso) {
  const day = new Date(`${iso}T12:00:00`).getDay();
  return day === 0 ? 7 : day;
}

function byId(name, id) {
  return table(name).find((row) => sameValue(row.id, id));
}

function trialOptions({ p_category_id: categoryId, p_unit_id: unitId }) {
  const today = todayISO();
  const nowTime = new Date().toTimeString().slice(0, 8);

  const groupIds = new Set(
    table("training_group_categories")
      .filter((link) => sameValue(link.category_id, categoryId))
      .map((link) => String(link.training_group_id)),
  );

  return table("training_group_schedules")
    .filter((schedule) => schedule.active && schedule.allow_trial && groupIds.has(String(schedule.training_group_id)))
    .map((schedule) => {
      const group = byId("training_groups", schedule.training_group_id);
      if (!group || group.status !== "open") return null;

      const location = byId("locations", group.location_id);
      const unit = location && byId("units", location.unit_id);
      if (!location || !unit || (unitId && !sameValue(unit.id, unitId))) return null;

      const modality = byId("modalities", group.modality_id);
      let nextDate = addDays(today, (schedule.weekday - isoWeekday(today) + 7) % 7);
      if (nextDate === today && schedule.start_time <= nowTime) nextDate = addDays(nextDate, 7);

      const taken = table("experimental_sessions").filter(
        (session) =>
          sameValue(session.training_group_schedule_id, schedule.id) &&
          session.experimental_date === nextDate &&
          ["pending_confirmation", "confirmed"].includes(session.status),
      ).length;

      const coachNames = table("training_group_schedule_coaches")
        .filter((link) => sameValue(link.schedule_id, schedule.id))
        .map((link) => byId("coaches", link.coach_id)?.name)
        .filter(Boolean)
        .sort();

      return {
        schedule_id: schedule.id,
        training_group_id: group.id,
        group_name: group.name,
        featured: group.featured,
        modality_id: modality?.id ?? null,
        modality_name: modality?.name ?? null,
        location_id: location.id,
        location_name: location.name,
        location_address: location.address,
        unit_id: unit.id,
        unit_name: unit.name,
        weekday: schedule.weekday,
        start_time: schedule.start_time,
        end_time: schedule.end_time,
        next_date: nextDate,
        spots_left: schedule.experimental_limit ? Math.max(schedule.experimental_limit - taken, 0) : null,
        coach_names: coachNames.length ? coachNames : null,
      };
    })
    .filter(Boolean)
    .sort(
      (a, b) =>
        Number(b.featured) - Number(a.featured) ||
        compare(a.location_name, b.location_name) ||
        a.weekday - b.weekday ||
        compare(a.start_time, b.start_time),
    );
}

function categoryLocations({ p_category_id: categoryId }) {
  const seen = new Map();

  table("training_group_categories")
    .filter((link) => sameValue(link.category_id, categoryId))
    .forEach((link) => {
      const group = byId("training_groups", link.training_group_id);
      if (!group || !["open", "closed"].includes(group.status)) return;

      const location = byId("locations", group.location_id);
      if (location && location.active !== false) {
        seen.set(location.id, { id: location.id, name: location.name, unit_id: location.unit_id });
      }
    });

  return [...seen.values()].sort((a, b) => compare(a.name, b.name));
}

function publicRegister({ p }) {
  if (!p.consent) throw new Error("É preciso autorizar o contato pelo WhatsApp para concluir.");

  const base = {
    id: nextId("contacts"),
    child_name: p.child_name,
    birth_date: p.birth_date,
    responsible_name: p.responsible_name,
    phone: p.phone,
    email: p.email || null,
    neighborhood: p.neighborhood || null,
    entry_channel: "public_form",
    source: p.source || null,
    first_contact_at: now(),
    created_at: now(),
    updated_at: now(),
    archived_at: null,
  };

  if (p.waiting_list_reason) {
    table("contacts").push({
      ...base,
      status: "waiting_list",
      waiting_list_reason: p.waiting_list_reason,
      waiting_list_at: now(),
      interest_category_id: p.category_id ?? null,
      location_id: p.location_id ?? null,
      preferred_shift: p.preferred_shift || "any",
    });
    persist();
    return { type: "waiting_list" };
  }

  const schedule = byId("training_group_schedules", p.training_group_schedule_id);
  if (!schedule) throw new Error("Horário indisponível para aula experimental.");

  const group = byId("training_groups", schedule.training_group_id);

  table("contacts").push({
    ...base,
    status: "pending_confirmation",
    category_id: p.category_id,
    location_id: group?.location_id ?? null,
    training_group_id: group?.id ?? null,
    experimental_date: p.experimental_date,
    experimental_time: schedule.start_time,
    trained_elsewhere: Boolean(p.trained_elsewhere),
    previous_club: p.previous_club || null,
  });

  table("experimental_sessions").push({
    id: nextId("experimental_sessions"),
    contact_id: base.id,
    category_id: p.category_id,
    training_group_schedule_id: schedule.id,
    experimental_date: p.experimental_date,
    experimental_time: schedule.start_time,
    status: "pending_confirmation",
    notes: null,
    coach_notes: p.coach_notes || null,
    created_at: now(),
    updated_at: now(),
  });

  persist();
  return { type: "scheduled" };
}

// Mesmos campos e regras de coach_session_list no banco real
function coachSessionList({ p_token: token }) {
  const link = table("coach_links").find((row) => row.token === token);
  const today = todayISO();

  if (!link || today > addDays(link.session_date, 1)) {
    throw new Error("Link inválido ou expirado.");
  }

  const ageOn = (birth, date) => {
    if (!birth) return null;
    const [by, bm, bd] = birth.split("-").map(Number);
    const [y, m, d] = date.split("-").map(Number);
    return y - by - (m < bm || (m === bm && d < bd) ? 1 : 0);
  };

  return table("experimental_sessions")
    .filter(
      (session) =>
        session.experimental_date === link.session_date &&
        ["pending_confirmation", "confirmed", "attended", "no_show"].includes(session.status),
    )
    .map((session) => {
      const contact = byId("contacts", session.contact_id) ?? {};
      const schedule = byId("training_group_schedules", session.training_group_schedule_id);
      const group = schedule && byId("training_groups", schedule.training_group_id);
      const location = group && byId("locations", group.location_id);

      return {
        contact,
        location,
        row: {
          session_id: session.id,
          session_date: session.experimental_date,
          experimental_time: session.experimental_time ?? schedule?.start_time ?? null,
          child_label: (contact.child_name ?? "").trim().replace(/\s+/g, " "),
          age: ageOn(contact.birth_date, session.experimental_date),
          category_name: byId("categories", session.category_id)?.name ?? null,
          group_name: group?.name ?? null,
          location_name: location?.name ?? null,
          coach_notes: session.coach_notes ?? null,
          status: session.status,
          coach_feedback: session.coach_feedback ?? null,
          can_mark: today >= session.experimental_date,
        },
      };
    })
    .filter(({ contact, location }) =>
      !contact.archived_at && (!link.location_id || sameValue(location?.id, link.location_id)),
    )
    .map(({ row }) => row)
    .sort((a, b) => compare(a.experimental_time, b.experimental_time) || compare(a.child_label, b.child_label));
}

function coachMarkAttendance({ p_session_id: sessionId, p_attended: attended, p_feedback: feedback }) {
  const session = byId("experimental_sessions", sessionId);
  if (!session) throw new Error("Aula não encontrada.");

  if (attended !== null) session.status = attended ? "attended" : "no_show";
  if (feedback != null) session.coach_feedback = feedback;
  session.updated_at = now();
  persist();

  return { status: session.status };
}

// Mesmas regras de create_student_enrollment no banco real
function createStudentEnrollment({ p }) {
  const name = p?.student?.name?.trim();
  if (!name) throw new Error("Informe o nome do aluno.");

  if (p.contact_id && table("students").some((row) => sameValue(row.contact_id, p.contact_id))) {
    throw new Error("Este contato já tem ficha de aluno.");
  }

  const start = p.enrollment?.start_date || todayISO();
  const studentId = nextId("students");

  table("students").push({
    status: "active",
    left_at: null,
    left_reason: null,
    ...p.student,
    id: studentId,
    name,
    contact_id: p.contact_id ?? null,
    created_at: now(),
    updated_at: now(),
  });

  (p.guardians ?? [])
    .filter((guardian) => guardian.name?.trim())
    .forEach(({ relationship = null, ...guardian }, index) => {
      const guardianId = nextId("guardians");
      table("guardians").push({ ...guardian, id: guardianId, created_at: now(), updated_at: now() });
      table("student_guardians").push({ student_id: studentId, guardian_id: guardianId, position: index + 1, relationship });
    });

  const enrollmentId = nextId("enrollments");
  table("enrollments").push({
    ...p.enrollment,
    id: enrollmentId,
    student_id: studentId,
    season: p.enrollment?.season ?? Number(start.slice(0, 4)),
    start_date: start,
    created_at: now(),
    updated_at: now(),
  });

  STUDENT_TASKS.forEach(({ kind, days }) => {
    const status = p.tasks?.[kind] ?? "pending";
    table("enrollment_tasks").push({
      id: nextId("enrollment_tasks"),
      enrollment_id: enrollmentId,
      kind,
      status,
      due_date: addDays(start, days),
      done_at: status === "done" ? now() : null,
      updated_at: now(),
    });
  });

  if (p.health && Object.keys(p.health).length) {
    table("student_health").push({ ...p.health, student_id: studentId, updated_at: now() });
  }

  (p.events ?? []).forEach((item) => {
    table("event_participants").push({
      event_id: item.event_id,
      student_id: studentId,
      status: item.status ?? "confirmed",
      notes: null,
      updated_at: now(),
    });
  });

  persist();
  return studentId;
}

/* Formulário de matrícula: mesmas regras de public_enrollment_form
 * e public_enrollment_submit no banco real */
async function findInvite(token) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token ?? ""));
  const hash = [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  return table("enrollment_invites").find((row) => row.token_hash === hash) ?? null;
}

function inviteProblem(invite) {
  if (!invite) return "invalid";
  if (invite.revoked_at) return "replaced";
  if (invite.used_at) return "used";
  if (invite.expires_at < now()) return "expired";
  return null;
}

const guardiansOfStudent = (studentId) =>
  table("student_guardians")
    .filter((link) => sameValue(link.student_id, studentId))
    .sort((a, b) => a.position - b.position)
    .map((link) => ({ link, guardian: table("guardians").find((row) => sameValue(row.id, link.guardian_id)) }));

const latestEnrollment = (studentId) =>
  table("enrollments")
    .filter((row) => sameValue(row.student_id, studentId))
    .sort((a, b) => b.season - a.season)[0];

const keep = (values) =>
  Object.fromEntries(
    Object.entries(values)
      .map(([key, value]) => [key, typeof value === "string" ? value.trim() : value])
      .filter(([, value]) => value !== "" && value != null),
  );

async function publicEnrollmentForm({ p_token: token }) {
  const invite = await findInvite(token);
  const problem = inviteProblem(invite);
  if (problem) return { status: problem };

  const student = table("students").find((row) => sameValue(row.id, invite.student_id));
  if (student?.status !== "active") return { status: "invalid" };

  const guardians = guardiansOfStudent(student.id).map(({ guardian }) => guardian ?? {});
  const enrollment = latestEnrollment(student.id);

  return {
    status: "ok",
    expires_at: invite.expires_at,
    category: table("categories").find((row) => sameValue(row.id, enrollment?.category_id))?.name ?? null,
    student: { name: student.name, birth_date: student.birth_date },
    guardians: [0, 1].map((index) => ({
      name: guardians[index]?.name ?? null,
      phone: guardians[index]?.phone ?? null,
      email: guardians[index]?.email ?? null,
    })),
  };
}

async function publicEnrollmentSubmit({ p_token: token, p }) {
  const invite = await findInvite(token);
  const problem = inviteProblem(invite);
  if (problem === "used") throw new Error("Este formulário já foi enviado.");
  if (problem === "expired") throw new Error("Este link venceu. Peça um novo à escola.");
  if (problem) throw new Error("Este link não vale mais. Peça um novo à escola.");

  const consent = p?.consent ?? {};
  if (consent.accepted !== true || !consent.version || !consent.purpose_text || !consent.accepted_by?.trim()) {
    throw new Error("Confirme a autorização para enviar.");
  }
  if (!p.student?.name?.trim()) throw new Error("Informe o nome do aluno.");

  const student = table("students").find((row) => sameValue(row.id, invite.student_id));
  Object.assign(student, keep(p.student), { updated_at: now() });

  const existing = guardiansOfStudent(student.id);
  (p.guardians ?? []).slice(0, 2).forEach((values, index) => {
    if (!values?.name?.trim()) return;
    const position = index + 1;
    let guardian = existing.find(({ link }) => link.position === position)?.guardian;

    if (!guardian) {
      guardian = { id: nextId("guardians"), created_at: now() };
      table("guardians").push(guardian);
      table("student_guardians").push({ student_id: student.id, guardian_id: guardian.id, position, relationship: null });
    }

    Object.assign(guardian, keep(values), { updated_at: now() });
  });

  const enrollment = latestEnrollment(student.id);
  if (enrollment) {
    Object.assign(enrollment, keep(p.enrollment ?? {}), {
      next_action: enrollment.next_action ?? "Conferir o formulário preenchido pela família",
      updated_at: now(),
    });
  }

  if (consent.health === true) {
    const values = keep(p.health ?? {});
    const health = table("student_health").find((row) => sameValue(row.student_id, student.id));
    if (health) Object.assign(health, values, { updated_at: now() });
    else table("student_health").push({ ...values, student_id: student.id, updated_at: now() });
  }

  table("enrollment_consents").push({
    id: nextId("enrollment_consents"),
    student_id: student.id,
    invite_id: invite.id,
    version: consent.version,
    purpose_text: consent.purpose_text,
    health_consent: consent.health === true,
    health_text: consent.health === true ? consent.health_text : null,
    accepted_by: consent.accepted_by.trim(),
    accepted_at: now(),
  });

  invite.used_at = now();
  persist();
  return null;
}

/* =========================================================
 * TAREFAS DA EQUIPE: o mesmo que o gatilho staff_tasks_before_update
 * =======================================================*/
function updateStaffTask(row, values) {
  const before = { ...row };
  Object.assign(row, values, { updated_at: now() });

  if (row.status === "done" && before.status !== "done") {
    row.done_at = row.done_at ?? now();

    if (row.repeat !== "none" && !before.next_created) {
      table("staff_tasks").push({
        id: nextId("staff_tasks"),
        title: row.title,
        notes: row.notes,
        area: row.area,
        status: "todo",
        due_date: nextDueDate(row.due_date, row.repeat, toLocalISO()),
        assigned_to: row.assigned_to,
        repeat: row.repeat,
        next_created: false,
        done_at: null,
        created_by: DEMO_USER.id,
        created_at: now(),
        updated_at: now(),
      });
      row.next_created = true;
    }
  } else if (row.status !== "done") {
    row.done_at = null;
  }
}

/* Meu quadro: o mesmo que os gatilhos de staff_board_cards */
function newBoardCard() {
  const last = table("staff_board_cards").reduce((max, row) => Math.max(max, row.number), 0);
  return { owner_id: DEMO_USER.id, number: last + 1, is_dev: false, dev_status: null, dev_note: null, dev_link: null };
}

function updateBoardCard(row, values) {
  const before = { ...row };
  Object.assign(row, values);
  Object.assign(row, nextDevStatus(before, row));
}

// Esteira: na demonstração a chave é de mentira e ninguém a usa
let demoPipeline = { created_at: now(), last_used_at: null, full_board: false };
const pipelineKeyCreate = () => {
  demoPipeline = { created_at: now(), last_used_at: null, full_board: false };
  return "chave-de-demonstracao";
};
const pipelineKeyRevoke = () => {
  demoPipeline = null;
  return null;
};

function stampBoardCard(row) {
  row.done_on = row.board_column === "done" ? row.done_on ?? toLocalISO() : null;
}

/* ---------- Conversas ---------- */

// Na demonstração a ponte está sempre ligada, e a família responde uma vez
let demoBridge = true;
const answeredChats = new Set();

function pushMessage(chat, values) {
  const row = { id: crypto.randomUUID(), chat_id: chat.id, author: null, kind: "text", reply_wa_id: null, sent_at: now(), ...values };
  row.wa_id = row.id;
  table("whatsapp_messages").push(row);
  Object.assign(chat, { last_body: row.body, last_kind: row.kind, last_from_me: row.from_me, last_status: row.status, last_message_at: row.sent_at });
  return row;
}

function whatsappSend({ p_chat, p_body, p_reply_wa_id }) {
  const chat = table("whatsapp_chats").find((row) => row.id === p_chat);
  const message = pushMessage(chat, { from_me: true, body: p_body.trim(), reply_wa_id: p_reply_wa_id, status: "queued" });
  chat.unread = 0;
  const later = (ms, action) => setTimeout(() => { action(); persist(); }, ms);

  ["sent", "delivered", "read"].forEach((status, step) =>
    later(800 + step * 1500, () => {
      message.status = status;
      if (chat.last_message_at === message.sent_at) chat.last_status = status;
    }),
  );
  if (!answeredChats.has(chat.id) && !chat.is_group) {
    answeredChats.add(chat.id);
    later(6000, () => {
      pushMessage(chat, { from_me: false, body: "Que bom, obrigada pelo retorno! 😊", status: "received" });
      chat.unread += 1;
    });
  }
  return message.id;
}

function whatsappStart({ p_link, p_phone, p_name }) {
  const key = phoneKey(p_phone);
  if (!/^55\d{10}$/.test(key)) throw new Error("Informe o telefone com DDD.");

  let chat = table("whatsapp_chats").find((row) => row.link_id === p_link && phoneKey(row.address) === key);
  if (!chat) {
    const digits = p_phone.replace(/\D/g, "");
    chat = {
      id: crypto.randomUUID(), link_id: p_link, address: digits.length > 11 ? digits : `55${digits}`, name: p_name?.trim() || null, is_group: false, unread: 0,
      pinned: false, archived: false, note: null, last_body: null, last_kind: null, last_from_me: null, last_status: null, last_message_at: null, created_at: now(),
    };
    table("whatsapp_chats").push(chat);
  }
  chat.archived = false;
  return chat.id;
}

// O "arquivo" da demonstração já está em public/exemplo/conversas
function whatsappFileRequest({ p_message }) {
  const message = table("whatsapp_messages").find((row) => row.id === p_message);
  if (!message?.file || message.file_status === "ready" || message.file_status === "fetching") return null;
  message.file_status = "fetching";
  setTimeout(() => {
    message.file_status = message.file.demo ? "ready" : "failed";
    message.file_path = message.file.demo ?? null;
    persist();
  }, 1200);
  return null;
}

const DEMO_STAFF = [
  { user_id: "demo-user", name: "Visitante" },
  { user_id: "demo-secretaria", name: "Camila" },
];

/* Pesquisa anônima dos pais: mesmas regras de public_survey_submit */
const SURVEY_CODES = {
  ratings: ["improve", "good", "great"],
  parts: ["training", "coaches", "communication", "schedule", "structure"],
  stay: ["yes", "maybe", "no"],
  category: ["sub09", "sub11", "other"],
};

function publicSurveySubmit({ p }) {
  const rating = Number(p?.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new Error("Escolha uma nota de 1 a 5.");

  const text = (value) => (typeof value === "string" && value.trim() ? value.trim().slice(0, 2000) : null);
  const pick = (value, list) => (list.includes(value) ? value : null);
  const ratings = Object.fromEntries(
    Object.entries(p.ratings ?? {}).filter(
      ([part, value]) => SURVEY_CODES.parts.includes(part) && SURVEY_CODES.ratings.includes(value),
    ),
  );

  let contactName = null;
  let contactPhone = null;
  if (p.contact && typeof p.contact === "object") {
    contactName = text(p.contact.name)?.slice(0, 120) ?? null;
    contactPhone = String(p.contact.phone ?? "").replace(/\D/g, "");
    if (!contactName || contactName.length < 2 || !/^\d{10,11}$/.test(contactPhone)) {
      throw new Error("Confira o nome e o WhatsApp com DDD.");
    }
  }

  table("parent_survey_responses").push({
    id: nextId("parent_survey_responses"),
    season: Number(p.season) || new Date().getFullYear(),
    answered_on: now().slice(0, 10),
    rating,
    ratings,
    best: text(p.best),
    improve: text(p.improve),
    suggestion: text(p.suggestion),
    stay: pick(p.stay, SURVEY_CODES.stay),
    category: pick(p.category, SURVEY_CODES.category),
    contact_name: contactName,
    contact_phone: contactPhone,
  });
  persist();
  return null;
}

/* -------------------- portal da família -------------------- */

function familyGuardians(phone) {
  if (!phone) return [];
  return table("guardians").filter((guardian) => normalizeBrPhone(guardian.phone) === phone);
}

function familyStudentIds(phone) {
  const ids = new Set(familyGuardians(phone).map((guardian) => String(guardian.id)));
  return table("student_guardians")
    .filter((link) => ids.has(String(link.guardian_id)))
    .map((link) => String(link.student_id));
}

function familyHome() {
  const phone = familyPhone();
  const guardians = familyGuardians(phone);
  const ids = new Set(familyStudentIds(phone));

  const students = table("students")
    .filter((student) => ids.has(String(student.id)))
    .map((student) => {
      const enrollment = table("enrollments")
        .filter((row) => sameValue(row.student_id, student.id))
        .sort((a, b) => b.season - a.season)[0];
      const category = enrollment ? byId("categories", enrollment.category_id) : null;
      const group = enrollment?.training_group_id ? byId("training_groups", enrollment.training_group_id) : null;
      const schedules = group
        ? table("training_group_schedules")
            .filter((row) => sameValue(row.training_group_id, group.id) && row.active)
            .map((row) => ({ weekday: row.weekday, start_time: row.start_time }))
        : [];
      const principal = table("student_guardians")
        .filter((link) => sameValue(link.student_id, student.id))
        .sort((a, b) => (a.position ?? 1) - (b.position ?? 1))[0];

      return {
        id: student.id,
        name: student.name,
        birth_date: student.birth_date,
        shirt_number: student.shirt_number,
        goalkeeper: student.goalkeeper,
        status: student.status,
        card_photo_path: student.card_photo_path ?? null,
        category: category?.name ?? null,
        season: enrollment?.season ?? null,
        entry_year: table("enrollments")
          .filter((row) => sameValue(row.student_id, student.id) && row.start_date)
          .map((row) => Number(String(row.start_date).slice(0, 4)))
          .sort((a, b) => a - b)[0] ?? null,
        modality: group ? byId("modalities", group.modality_id)?.name ?? null : null,
        location: group ? byId("locations", group.location_id)?.name ?? null : null,
        schedules,
        guardian: principal ? byId("guardians", principal.guardian_id)?.name ?? null : null,
      };
    })
    .sort((a, b) => a.status.localeCompare(b.status) || String(a.birth_date).localeCompare(String(b.birth_date)));

  return { guardian_name: guardians[0]?.name ?? null, students };
}

function familySetPhoto({ p_student_id: studentId, p_path: path }) {
  if (!familyStudentIds(familyPhone()).includes(String(studentId))) throw new Error("Aluno não encontrado.");

  const student = byId("students", studentId);
  student.card_photo_path = path;
  student.updated_at = new Date().toISOString();
  persist();
}

// Só na demonstração: um número de família com dois filhos, para testar
function demoFamilyPhone() {
  const counts = new Map();
  table("student_guardians").forEach((link) => {
    const student = byId("students", link.student_id);
    if (student?.status === "active") counts.set(String(link.guardian_id), (counts.get(String(link.guardian_id)) ?? 0) + 1);
  });

  const best = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
  return best ? byId("guardians", best[0])?.phone ?? null : null;
}

const RPC = {
  family_home: familyHome,
  family_set_photo: familySetPhoto,
  demo_family_phone: demoFamilyPhone,
  staff_members: () => DEMO_STAFF,
  staff_board_key_status: () => (demoPipeline ? [demoPipeline] : []),
  staff_board_key_create: pipelineKeyCreate,
  staff_board_key_revoke: pipelineKeyRevoke,
  staff_board_key_set_full: ({ p_full }) => {
    if (demoPipeline) demoPipeline.full_board = Boolean(p_full);
    return null;
  },
  whatsapp_status: () => (demoBridge ? { online: true, numbers: table("whatsapp_links") } : null),
  whatsapp_number_save: ({ p_name, p_id }) => {
    const numbers = table("whatsapp_links");
    if (numbers.some((row) => row.name === p_name && row.id !== p_id)) throw new Error("Já existe um número com este nome.");
    const number = numbers.find((row) => row.id === p_id) ?? numbers[numbers.push({ id: crypto.randomUUID(), qr: null }) - 1];
    Object.assign(number, { name: p_name, active: true, state: "open" });
    return number.id;
  },
  whatsapp_number_off: ({ p_id }) => {
    Object.assign(table("whatsapp_links").find((row) => row.id === p_id), { active: false, state: "off" });
    return null;
  },
  whatsapp_key_create: () => {
    demoBridge = true;
    return "chave-de-demonstracao";
  },
  whatsapp_key_revoke: () => {
    demoBridge = false;
    return null;
  },
  whatsapp_send: whatsappSend,
  whatsapp_start: whatsappStart,
  whatsapp_file_request: whatsappFileRequest,
  whatsapp_files_forget: () => null,
  my_staff_access: () => [{ can_view_health: true }],
  create_student_enrollment: createStudentEnrollment,
  public_enrollment_form: publicEnrollmentForm,
  public_enrollment_submit: publicEnrollmentSubmit,
  public_survey_submit: publicSurveySubmit,
  public_trial_options: trialOptions,
  public_category_locations: categoryLocations,
  public_register: publicRegister,
  coach_session_list: coachSessionList,
  coach_mark_attendance: coachMarkAttendance,
};

/* =========================================================
 * LOGIN DE DEMONSTRAÇÃO (sem senha)
 * =======================================================*/

const DEMO_USER = { id: "demo-user", email: "demonstracao@exemplo.com" };
const listeners = new Set();

function isSignedOut() {
  try {
    return sessionStorage.getItem(AUTH_KEY) === "1";
  } catch {
    return false;
  }
}

function readKey(key) {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeKey(key, value) {
  try {
    if (value == null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, value);
  } catch {
    // sem storage: vale só até recarregar
  }
}

function familyPhone() {
  return readKey(FAMILY_KEY);
}

// Responsável logado pelo celular tem prioridade sobre a equipe
function currentSession() {
  const phone = familyPhone();
  if (phone) return { user: { id: `demo-family-${phone}`, phone }, access_token: "demo-family" };

  return isSignedOut() ? null : { user: DEMO_USER, access_token: "demo" };
}

function notify(event) {
  const session = currentSession();
  listeners.forEach((listener) => listener(event, session));
}

function setSignedOut(value) {
  try {
    if (value) sessionStorage.setItem(AUTH_KEY, "1");
    else sessionStorage.removeItem(AUTH_KEY);
  } catch {
    // sem storage: fica sempre logado
  }

  const session = currentSession();
  listeners.forEach((listener) => listener(value ? "SIGNED_OUT" : "SIGNED_IN", session));
}

const auth = {
  async getSession() {
    return { data: { session: currentSession() }, error: null };
  },
  async getUser() {
    return { data: { user: currentSession()?.user ?? null }, error: null };
  },
  // Código do WhatsApp: na demonstração ele volta na resposta, para a
  // tela mostrar. Número fora das fichas não recebe código, como no real.
  async signInWithOtp({ phone }) {
    const e164 = normalizeBrPhone(phone);
    const known = familyGuardians(e164).length > 0;
    const code = known ? String(Math.floor(100000 + Math.random() * 900000)) : null;
    writeKey(OTP_KEY, code ? JSON.stringify({ phone: e164, code, at: Date.now() }) : null);
    return { data: { user: null, session: null, demo_code: code }, error: null };
  },
  async verifyOtp({ phone, token }) {
    let pending = null;
    try {
      pending = JSON.parse(readKey(OTP_KEY) ?? "null");
    } catch {
      pending = null;
    }

    const e164 = normalizeBrPhone(phone);
    const valid = pending && pending.phone === e164 && pending.code === token && Date.now() - pending.at < 5 * 60_000;
    if (!valid) return { data: { session: null, user: null }, error: { message: "Token has expired or is invalid", status: 403 } };

    writeKey(OTP_KEY, null);
    writeKey(FAMILY_KEY, e164);
    notify("SIGNED_IN");
    return { data: { session: currentSession(), user: currentSession().user }, error: null };
  },
  async signInWithPassword() {
    writeKey(FAMILY_KEY, null);
    setSignedOut(false);
    return { data: { session: currentSession(), user: DEMO_USER }, error: null };
  },
  async signOut() {
    if (familyPhone()) {
      writeKey(FAMILY_KEY, null);
      notify("SIGNED_OUT");
      return { error: null };
    }
    setSignedOut(true);
    return { error: null };
  },
  onAuthStateChange(listener) {
    listeners.add(listener);
    return { data: { subscription: { unsubscribe: () => listeners.delete(listener) } } };
  },
};

export function createDemoClient() {
  return {
    from: (name) => new Query(name),
    async rpc(name, params = {}) {
      try {
        const handler = RPC[name];
        if (!handler) return { data: null, error: { message: `Função ${name} indisponível na demonstração.` } };
        return { data: await handler(params), error: null };
      } catch (err) {
        return { data: null, error: { message: err.message, code: "P0001" } };
      }
    },
    auth,
    storage: {
      from: () => ({
        createSignedUrls: async (paths) => ({ data: paths.map((path) => ({ path, signedUrl: path })), error: null }),
        remove: async () => ({ data: [], error: null }),
      }),
    },
  };
}
