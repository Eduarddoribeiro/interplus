const VIEWS = [
  { value: "conversa", label: "Conversa" },
  { value: "funil", label: "Funil" },
];

export default function ViewSwitch({ view, onChange }) {
  return (
    <div role="group" aria-label="Visualização" className="flex shrink-0 rounded-lg bg-neutral-100 p-1">
      {VIEWS.map((item) => (
        <button
          key={item.value}
          type="button"
          aria-pressed={view === item.value}
          onClick={() => onChange(item.value)}
          className={`h-8 flex-1 rounded-md px-3.5 text-sm transition-colors touch:h-11 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink ${
            view === item.value ? "bg-white font-semibold text-ink shadow-sm" : "text-muted hover:text-ink"
          }`}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
