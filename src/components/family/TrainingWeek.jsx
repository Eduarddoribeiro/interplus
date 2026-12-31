import { MapPin } from "lucide-react";

import { scheduleLabel, splitName, trainingWeek } from "../../helpers/familyPortal";

// Semana de treinos de cada filho: os dias dele acesos, com hora e local
export default function TrainingWeek({ students }) {
  const list = students.filter((student) => student.status === "active" && student.schedules?.length);
  if (!list.length) return null;

  return (
    <ul className="mx-5 divide-y divide-line rounded-2xl bg-white px-4">
      {list.map((student) => (
        <li key={student.id} className="py-4">
          <p className="flex items-baseline justify-between gap-3">
            <span className="font-semibold text-ink">{splitName(student.name).first}</span>
            <span className="text-right text-sm font-medium text-ink">{scheduleLabel(null, student.schedules)}</span>
          </p>
          <div aria-hidden="true" className="mt-3 grid grid-cols-7 gap-1.5">
            {trainingWeek(student.schedules).map((day) => (
              <span
                key={day.weekday}
                className={`grid h-9 place-items-center rounded-lg text-[13px] ${day.on ? "bg-inter-red font-semibold text-white" : "bg-canvas text-muted"}`}
              >
                {day.label}
              </span>
            ))}
          </div>
          {student.location ? (
            <p className="mt-3 flex items-center gap-1.5 text-sm text-muted">
              <MapPin size={16} aria-hidden="true" className="shrink-0" />
              {student.location}
            </p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
