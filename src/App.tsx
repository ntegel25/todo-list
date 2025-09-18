import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, ChevronDown, ChevronRight, Search, Trash2 } from "lucide-react";

// small outside-click hook for dropdowns
function useOutsideClose(ref: React.RefObject<HTMLElement | null>, onClose: () => void) {
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (!ref.current) return;
      if (!ref.current.contains(e.target as Node)) onClose();
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [ref, onClose]);
}

// ---------- Storage + Seed ----------
const STORAGE_KEY = "todo-lite.tasks.v1";

export type Task = {
  id: string;
  title: string;
  priority: "Done Now" | "Medium Priority" | "When Have Time" | "Low Priority";
  notes: string;
  when: string; // Today | Tomorrow | Mon/Tue/... | Next Monday | ""
  created_at: string; // ISO
  completed: boolean;
};

const SEED: Task[] = [
  {
    id: "1",
    title: "Follow up on supplier quote",
    priority: "Done Now",
    notes: "Sent email 9/10, waiting on reply.",
    when: "Today",
    created_at: "2025-09-05T10:00:00Z",
    completed: false,
  },
  {
    id: "2",
    title: "Prep blanket PO draft",
    priority: "Medium Priority",
    notes: "Draft v1 ready.",
    when: "Tomorrow",
    created_at: "2025-09-06T13:00:00Z",
    completed: false,
  },
  {
    id: "3",
    title: "Tariff check: 420C vs 17-4",
    priority: "When Have Time",
    notes: "Collect HS codes.",
    when: "",
    created_at: "2025-09-04T09:00:00Z",
    completed: false,
  },
];


const WHEN_ORDER: string[] = [
  "Today",
  "Tomorrow",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Next Monday",
  "No Date",
];

function buildWhenOptions(now = new Date()): string[] {
  const weekday = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ];
  const opts: string[] = [""];
  opts.push("Today");
  const t = new Date(now);
  t.setDate(now.getDate() + 1);
  if (t.getDay() >= 1 && t.getDay() <= 5) opts.push("Tomorrow");
  for (let i = now.getDay() + 1; i <= 5; i++) opts.push(weekday[i]);
  opts.push("Next Monday");
  return opts;
}

export default function App() {
  const [query, setQuery] = useState("");
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [tasks, setTasks] = useState<Task[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Task[]) : SEED;
    } catch {
      return SEED;
    }
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }, [tasks]);

  const addTask = () => {
    const now = new Date().toISOString();
    const t: Task = {
      id: Math.random().toString(36).slice(2),
      title: "New task",
      priority: "Done Now",
      notes: "",
      when: "Today",
      created_at: now,
      completed: false,
    };
    setTasks((prev) => [t, ...prev]);
  };

  const updateTask = (id: string, patch: Partial<Task>) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  };

  const removeTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return !q
      ? tasks
      : tasks.filter(
          (t) =>
            t.title.toLowerCase().includes(q) ||
            (t.notes || "").toLowerCase().includes(q)
        );
  }, [tasks, query]);

  const groupsByWhen = useMemo(() => {
    const by: Record<string, Task[]> = Object.fromEntries(
      WHEN_ORDER.map((w) => [w, [] as Task[]])
    ) as Record<string, Task[]>;

    filtered.forEach((t) => {
      const key = t.when && WHEN_ORDER.includes(t.when) ? t.when : (t.when ? t.when : "No Date");
      if (!by[key]) by[key] = [];
      by[key].push(t);
    });

    Object.keys(by).forEach((k) => {
      by[k].sort(
        (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );
    });

    return by;
  }, [filtered]);

  const todayActive = useMemo(
    () =>
      filtered
        .filter(
          (t) => (t.when === "Today" || (t.priority === "Done Now" && !t.when)) && !t.completed
        )
        .sort(
          (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        ),
    [filtered]
  );

  const todayDone = useMemo(
    () =>
      filtered
        .filter(
          (t) => (t.when === "Today" || (t.priority === "Done Now" && !t.when)) && t.completed
        )
        .sort(
          (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        ),
    [filtered]
  );

  return (
    <div style={{ minHeight: "100%", background: "#f7f7f7", color: "#0f0f0f", fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial" }}>
      {/* Header */}
      <header style={{ position: "sticky", top: 0, zIndex: 20, backdropFilter: "saturate(180%) blur(8px)", background: "rgba(255,255,255,.9)", borderBottom: "1px solid #e8e8e8" }}>
        <div style={{ maxWidth: 1040, margin: "0 auto", padding: "12px 20px", display: "flex", alignItems: "center", gap: 12, justifyContent: "space-between" }}>
          <div style={{ position: "relative", flex: 1, maxWidth: 760 }}>
            <Search style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", width: 16, height: 16, color: "#9ca3af" }} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tasks…"
              style={{ width: "100%", height: 42, padding: "0 14px 0 38px", borderRadius: 999, border: "1px solid #e8e8e8", background: "#fff", outline: "none" }}
            />
          </div>
          <button onClick={addTask} style={{ borderRadius: 999, padding: "10px 14px", fontWeight: 600, background: "#111", color: "#fff", boxShadow: "0 1px 3px rgba(0,0,0,.08)", flex: "none", position: "relative" }}>+ Add Task</button>
        </div>
      </header>

      {/* Main */}
      <main style={{ maxWidth: 1040, margin: "0 auto", padding: "28px 20px 56px" }}>
        {/* Today */}
        <section className="section">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
            <h2 style={{ fontSize: 28, fontWeight: 800, margin: 0 }}>Stuff To Do Today</h2>
            <span style={{ fontSize: 12, color: "#6b7280" }}>Oldest at top</span>
          </div>
          <TaskList items={todayActive} onChange={updateTask} onDelete={removeTask} />

          {todayDone.length > 0 && (
            <div style={{ marginTop: 16 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", margin: "12px 0 8px", paddingTop: 8, borderTop: "1px solid #ededed" }}>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "#374151" }}>Completed Today</h3>
                <span style={{ fontSize: 12, color: "#6b7280" }}>{todayDone.length}</span>
              </div>
              <TaskList items={todayDone} onChange={updateTask} onDelete={removeTask} />
            </div>
          )}
        </section>

        {/* All Tasks */}
        <section className="section">
          <h2 style={{ fontSize: 28, fontWeight: 800, margin: "28px 0 0" }}>All Tasks</h2>
          {WHEN_ORDER.map((label) => (
            groupsByWhen[label] && groupsByWhen[label].length > 0 ? (
              <PriorityCard
                key={label}
                title={label}
                items={groupsByWhen[label]}
                collapsed={!!collapsed[label]}
                onToggle={() => setCollapsed((c) => ({ ...c, [label]: !c[label] }))}
                onChange={updateTask}
                onDelete={removeTask}
              />
            ) : null
          ))}
        </section>

        <footer style={{ textAlign: "center", color: "#6b7280", fontSize: 14, padding: "24px 0 48px" }}>
          <p>Data saved to this device</p>
        </footer>
      </main>
    </div>
  );
}

// ---------- UI Blocks ----------
function PriorityCard({
  title,
  items,
  collapsed,
  onToggle,
  onChange,
  onDelete,
}: {
  title: string;
  items: Task[];
  collapsed: boolean;
  onToggle: () => void;
  onChange: (id: string, patch: Partial<Task>) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <div style={{ borderRadius: 24, background: "#fff", border: "0", boxShadow: "0 1px 3px rgba(0,0,0,.06), 0 8px 24px rgba(0,0,0,.05)", marginTop: 16, overflow: "hidden" }}>
      <button style={{ width: "100%", display: "flex", alignItems: "center", gap: 8, padding: "12px 20px", textAlign: "left", color: "#374151", background: "transparent", border: 0, outline: "none" }} onClick={onToggle}>
        {collapsed ? (
          <ChevronRight style={{ width: 16, height: 16, color: '#9ca3af' }} />
        ) : (
          <ChevronDown style={{ width: 16, height: 16, color: '#9ca3af' }} />
        )}
        <span style={{ fontWeight: 600 }}>{title}</span>
        <span style={{ marginLeft: 6, fontSize: 12, color: "#6b7280" }}>({items.length})</span>
      </button>
      <AnimatePresence initial={false}>
        {!collapsed && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: "easeInOut" }}
          >
            <div style={{ padding: "0 12px 18px" }}>
              <TaskList items={items} compact onChange={onChange} onDelete={onDelete} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function TaskList({
  items,
  compact = false,
  onChange,
  onDelete,
}: {
  items: Task[];
  compact?: boolean;
  onChange: (id: string, patch: Partial<Task>) => void;
  onDelete: (id: string) => void;
}) {
  if (!items.length) return null;
  return (
    <ul style={{ listStyle: "none", display: "grid", gap: 16, padding: 0, margin: 0 }}>
      {items.map((t) => (
        <motion.li key={t.id} initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.25 }}>
          <TaskCard task={t} onChange={onChange} onDelete={onDelete} compact={compact} />
        </motion.li>
      ))}
    </ul>
  );
}

function TaskCard({ task, onChange, onDelete, compact }: { task: Task; onChange: (id: string, patch: Partial<Task>) => void; onDelete: (id: string) => void; compact?: boolean }) {
  const isDone = task.completed;
  return (
    <article style={{ borderRadius: 18, background: "#fff", border: "1px solid #ededed", padding: "16px 18px", boxShadow: "0 1px 2px rgba(0,0,0,.06), 0 8px 20px rgba(0,0,0,.05)", opacity: isDone ? 0.7 : 1, position: "relative" }}>
      <button
        title="Delete"
        onClick={() => onDelete(task.id)}
        style={{ position: "absolute", top: 10, right: 12, width: 28, height: 28, borderRadius: 8, border: "1px solid #e5e7eb", background: "#fff", display: "grid", placeItems: "center", opacity: 0.8 }}
      >
        <Trash2 style={{ width: 16, height: 16, color: "#9ca3af" }} />
      </button>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
        <button
          title="Complete"
          onClick={() => onChange(task.id, { completed: !task.completed })}
          style={{ width: 24, height: 24, border: "1px solid #d1d5db", borderRadius: "50%", display: "grid", placeItems: "center", background: "#fff", outline: "none", boxShadow: "none" }}
        >
          <Check style={{ width: 14, height: 14, color: task.completed ? "#111" : "#9ca3af" }} />
        </button>

        <div style={{ fontSize: 18, fontWeight: 700, letterSpacing: "-0.01em", maxWidth: "90%", textDecoration: isDone ? "line-through" : "none", color: isDone ? "#6b7280" : undefined }}>
          <EditableText value={task.title} onSave={(val) => onChange(task.id, { title: val })} />
        </div>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, margin: "6px 0 4px" }}>
        <SelectChip
          variant="solid"
          value={task.priority}
          options={["Done Now","Medium Priority","When Have Time","Low Priority"]}
          onSelect={(val) => onChange(task.id, { priority: val as Task["priority"] })}
        />
        <SelectChip
          variant="light"
          value={task.when || ""}
          options={buildWhenOptions()}
          placeholder="Set when"
          onSelect={(val) => onChange(task.id, { when: val })}
        />
      </div>

      {isDone && (
        <div style={{ marginTop: 6 }}>
          <span style={{ display: "inline-flex", alignItems: "center", borderRadius: 999, padding: "6px 10px", fontSize: 12, fontWeight: 600, background: "#eef2ff", color: "#4338ca", border: "1px solid #e5e7eb" }}>
            Completed
          </span>
        </div>
      )}

      {(!compact || task.notes) && (
        <div style={{ marginTop: 4 }}>
          <EditableText
            value={task.notes}
            onSave={(val) => onChange(task.id, { notes: val })}
            multiline
            placeholder="Add notes…"
          />
        </div>
      )}
    </article>
  );
}

// ---------- Primitives ----------
function SelectChip({
  variant,
  value,
  options,
  onSelect,
  placeholder,
}: {
  variant: "solid" | "light";
  value: string;
  options: string[];
  onSelect: (val: string) => void;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  useOutsideClose(ref, () => setOpen(false));

  const label = value || placeholder || "(none)";

  const baseStyle: React.CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    borderRadius: 999,
    padding: "8px 14px",
    fontSize: 15,
    fontWeight: 600,
    cursor: "pointer",
    position: "relative",
    userSelect: "none",
  };

  const style =
    variant === "solid"
      ? { ...baseStyle, background: "#111", color: "#fff" }
      : { ...baseStyle, background: "#f3f4f6", color: "#374151", border: "1px solid #e8e8e8" };

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        style={{ ...style, border: 0 }}
        title="Click to change"
      >
        {label}
      </button>
      {open && (
        <div
          style={{
            position: "absolute",
            top: "calc(100% + 6px)",
            left: 0,
            background: "#fff",
            border: "1px solid #e5e7eb",
            borderRadius: 12,
            boxShadow: "0 8px 24px rgba(0,0,0,.08)",
            minWidth: 180,
            zIndex: 30,
            padding: 6,
          }}
        >
          {options.map((opt) => (
            <button
              key={opt || "(none)"}
              onClick={() => {
                onSelect(opt);
                setOpen(false);
              }}
              style={{
                display: "block",
                width: "100%",
                textAlign: "left",
                background: "transparent",
                border: 0,
                borderRadius: 8,
                padding: "8px 10px",
                fontSize: 14,
                color: "#111827",
              }}
            >
              {opt || "(none)"}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}


function EditableText({
  value,
  onSave,
  placeholder = "",
  multiline = false,
}: {
  value: string;
  onSave: (val: string) => void;
  placeholder?: string;
  multiline?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(value);
  const ref = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);

  useEffect(() => setVal(value), [value]);

  const commit = () => {
    setEditing(false);
    const v = val.trim();
    if (v !== value) onSave(v);
  };

  if (!editing) {
    return (
      <button onClick={() => setEditing(true)} title="Click to edit" style={{ textAlign: "left", display: "inline-block", background: "transparent", border: 0, padding: 0, color: "inherit", cursor: "text" }}>
        {value || <span style={{ color: "#9ca3af" }}>{placeholder || "Click to edit"}</span>}
      </button>
    );
  }

  return multiline ? (
    <textarea
      ref={ref as any}
      autoFocus
      value={val}
      onChange={(e) => setVal(e.target.value)}
      onBlur={commit}
      rows={3}
      style={{ width: "100%", borderRadius: 12, border: "1px solid #e8e8e8", padding: "8px 10px", background: "#fff", outline: "none", minHeight: 72, resize: "vertical" }}
    />
  ) : (
    <input
      ref={ref as any}
      autoFocus
      value={val}
      onChange={(e) => setVal(e.target.value)}
      onBlur={commit}
      style={{ width: "100%", borderRadius: 12, border: "1px solid #e8e8e8", padding: "8px 10px", background: "#fff", outline: "none" }}
    />
  );
}
