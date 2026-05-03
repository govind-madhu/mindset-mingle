import React, { useEffect, useMemo, useRef, useState } from "react";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";

const pad = (n) => String(n).padStart(2, "0");

const toYmd = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

const fromYmd = (ymd) => {
  if (!ymd) return null;
  const [year, month, day] = ymd.split("-").map(Number);
  return new Date(year, month - 1, day);
};

const startOfDay = (date) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
};

const isSameDay = (a, b) => a && b && toYmd(a) === toYmd(b);

const isBeforeDay = (a, b) => startOfDay(a).getTime() < startOfDay(b).getTime();

const isInRange = (date, from, to) => {
  if (!from || !to) return false;
  const time = startOfDay(date).getTime();
  return time > startOfDay(from).getTime() && time < startOfDay(to).getTime();
};

const monthLabel = (date) =>
  date.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

const shortDate = (ymd) => {
  if (!ymd) return "";
  const date = fromYmd(ymd);
  if (!date) return "";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
};

const buildMonthMatrix = (baseDate) => {
  const year = baseDate.getFullYear();
  const month = baseDate.getMonth();
  const firstOfMonth = new Date(year, month, 1);
  const firstWeekday = firstOfMonth.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];

  for (let i = 0; i < firstWeekday; i += 1) {
    cells.push(null);
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(new Date(year, month, day));
  }

  while (cells.length % 7 !== 0) {
    cells.push(null);
  }

  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7));
  }

  return weeks;
};

function MonthView({ monthDate, today, from, to, onSelectDate, allowPastSelection = false }) {
  const weeks = useMemo(() => buildMonthMatrix(monthDate), [monthDate]);

  return (
    <div className="min-w-0">
      <div className="grid grid-cols-7 gap-0.5 text-center text-[8px] font-semibold uppercase tracking-wide text-gray-400">
        {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((day) => (
          <div key={day} className="py-0.5">
            {day}
          </div>
        ))}
      </div>
      <div className="mt-1 space-y-0.5">
        {weeks.map((week, weekIndex) => (
          <div key={weekIndex} className="grid grid-cols-7 gap-0.5">
            {week.map((date, index) => {
              if (!date) {
                return <div key={index} className="h-7 rounded-full" />;
              }

              const isToday = isSameDay(date, today);
              const isPast = isBeforeDay(date, today);
              const selectedFrom = isSameDay(date, from);
              const selectedTo = isSameDay(date, to);
              const inRange = isInRange(date, from, to);
              const disabled = isPast && !allowPastSelection;

              return (
                <button
                  key={index}
                  type="button"
                  disabled={disabled}
                  onClick={() => onSelectDate(date)}
                  className={[
                    "h-7 rounded-full text-[12px] font-semibold transition-all",
                    disabled
                      ? "cursor-not-allowed text-gray-300"
                      : "text-[#13294B] hover:bg-[#13294B]/8",
                    inRange ? "rounded-none bg-[#E8EEF7] text-[#13294B]" : "",
                    selectedFrom || selectedTo
                      ? "bg-[#1F3A68] text-white shadow-sm hover:bg-[#1F3A68]"
                      : "",
                    isToday && !selectedFrom && !selectedTo ? "ring-1 ring-[#13294B]/20" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  {date.getDate()}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function DateRangePicker({
  valueFrom,
  valueTo,
  onApply,
  onOpenChange = undefined,
  buttonClassName = "",
  panelClassName = "",
  labelClassName = "",
  inlinePanel = true,
  panelAlign = "left",
  emptyLabel = "Pick your date",
  helperText = "Find experiences by date",
}) {
  const today = useMemo(() => startOfDay(new Date()), []);
  const [open, setOpen] = useState(false);
  const [draftFrom, setDraftFrom] = useState(valueFrom);
  const [draftTo, setDraftTo] = useState(valueTo);
  const [monthOffset, setMonthOffset] = useState(0);
  const [activeField, setActiveField] = useState("from");
  const rootRef = useRef(null);

  useEffect(() => {
    if (typeof onOpenChange === "function") {
      onOpenChange(open);
    }
  }, [open, onOpenChange]);

  useEffect(() => {
    if (open) {
      setDraftFrom(valueFrom);
      setDraftTo(valueTo);
      setActiveField(valueFrom && !valueTo ? "to" : "from");
      const focusDate = fromYmd(valueFrom) || fromYmd(valueTo) || new Date();
      const base = new Date(focusDate.getFullYear(), focusDate.getMonth(), 1);
      const todayBase = new Date(today.getFullYear(), today.getMonth(), 1);
      const offset = Math.max(
        0,
        (base.getFullYear() - todayBase.getFullYear()) * 12 + (base.getMonth() - todayBase.getMonth())
      );
      setMonthOffset(offset);
    }
  }, [open, valueFrom, valueTo, today]);

  useEffect(() => {
    const handlePointerDown = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
    };
  }, []);

  const leftMonth = useMemo(
    () => new Date(today.getFullYear(), today.getMonth() + monthOffset, 1),
    [today, monthOffset]
  );

  const handleDateSelect = (date) => {
    const ymd = toYmd(date);
    if (activeField === "from") {
      setDraftFrom(ymd);
      if (draftTo && ymd > draftTo) {
        setDraftTo("");
      }
      setActiveField("to");
      return;
    }

    if (!draftFrom || ymd < draftFrom) {
      setDraftFrom(ymd);
      setDraftTo("");
      setActiveField("to");
      return;
    }

    setDraftTo(ymd);
  };

  const displayLabel = valueFrom && valueTo
    ? `${shortDate(valueFrom)} - ${shortDate(valueTo)}`
    : valueFrom
      ? `${shortDate(valueFrom)} - End`
      : valueTo
        ? `${shortDate(valueTo)} - End`
        : emptyLabel;

  const overlayPositionClass = panelAlign === "right"
    ? "sm:absolute sm:right-0 sm:top-full sm:z-[999] sm:w-[min(90vw,380px)]"
    : "sm:absolute sm:left-0 sm:top-full sm:z-[999] sm:w-[min(90vw,380px)]";

  return (
    <div ref={rootRef} className={`relative w-full ${labelClassName}`}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`flex w-full max-w-full items-center justify-between gap-2 rounded-2xl bg-[#F3F4F6] px-4 py-2.5 text-left text-sm font-bold text-[#13294B] shadow-sm transition-colors hover:bg-gray-200 sm:w-auto sm:px-5 ${buttonClassName}`}
      >
        <span className="flex min-w-0 items-center gap-2">
          <Calendar size={18} className="shrink-0 text-[#334155]" />
          <span className="truncate">{displayLabel}</span>
        </span>
        <ChevronRight size={16} className={`text-[#334155] transition-transform ${open ? "rotate-[270deg]" : "rotate-90"}`} />
      </button>

      {open && (
        <div
          className={`mt-2 w-full max-w-[380px] overflow-y-auto rounded-[1rem] border border-gray-200 bg-white p-2 shadow-2xl sm:p-2.5 ${
            inlinePanel ? "" : overlayPositionClass
          } ${panelClassName}`}
        >
          <div className="border-b border-gray-100 pb-2">
            <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#327d81]">Calendar</div>
            <div className="mt-1.5 grid grid-cols-2 border-b border-gray-200">
              <button
                type="button"
                onClick={() => setActiveField("from")}
                className={`pb-1.5 text-[12px] font-semibold transition ${
                  activeField === "from"
                    ? "border-b-2 border-[#327d81] text-[#13294B]"
                    : "text-gray-400"
                }`}
              >
                {draftFrom ? `Start: ${shortDate(draftFrom)}` : "Start Date"}
              </button>
              <button
                type="button"
                onClick={() => setActiveField("to")}
                className={`pb-1.5 text-[12px] font-semibold transition ${
                  activeField === "to"
                    ? "border-b-2 border-[#327d81] text-[#13294B]"
                    : "text-gray-400"
                }`}
              >
                {draftTo ? `End: ${shortDate(draftTo)}` : "End Date"}
              </button>
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setMonthOffset((prev) => Math.max(0, prev - 1))}
                disabled={monthOffset === 0}
                className="rounded-full border border-gray-200 p-1 text-[#13294B] transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:text-gray-300"
                aria-label="Previous month"
              >
                <ChevronLeft size={12} />
              </button>
              <div className="text-center text-[13px] font-semibold text-[#13294B]">
                {monthLabel(leftMonth)}
              </div>
              <button
                type="button"
                onClick={() => setMonthOffset((prev) => prev + 1)}
                className="rounded-full border border-gray-200 p-1 text-[#13294B] transition hover:bg-gray-50"
                aria-label="Next month"
              >
                <ChevronRight size={12} />
              </button>
            </div>
          </div>

          <div className="mt-2">
            <MonthView
              monthDate={leftMonth}
              today={today}
              from={fromYmd(draftFrom)}
              to={fromYmd(draftTo)}
              onSelectDate={handleDateSelect}
            />
          </div>

          <div className="mt-2.5 flex w-full items-center gap-1.5 border-t border-gray-100 pt-2 sm:justify-end">
            <div className="flex w-full items-center gap-1.5 sm:w-auto">
              <button
                type="button"
                onClick={() => {
                  setDraftFrom(valueFrom);
                  setDraftTo(valueTo);
                  setOpen(false);
                }}
                className="flex-1 rounded-full border border-gray-300 px-2.5 py-1.5 text-[11px] font-medium text-gray-700 transition hover:bg-gray-50 sm:flex-none"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraftFrom("");
                  setDraftTo("");
                  setOpen(false);
                  onApply("", "");
                }}
                className="flex-1 rounded-full border border-gray-300 px-2.5 py-1.5 text-[11px] font-medium text-gray-700 transition hover:bg-gray-50 sm:flex-none"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => {
                  onApply(draftFrom, draftTo);
                  setOpen(false);
                }}
                disabled={!draftFrom || !draftTo}
                className="flex-1 rounded-full bg-[#327d81] px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#2a6a6d] disabled:cursor-not-allowed disabled:bg-[#327d81]/45 sm:flex-none"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
