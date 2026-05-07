import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Calendar, ChevronRight } from "lucide-react";
import DatePicker from "react-datepicker";

const panelVariants = {
  hidden: { opacity: 0, y: -8, scale: 0.98 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.2, ease: [0.22, 1, 0.36, 1] },
  },
  exit: { opacity: 0, y: -6, scale: 0.98, transition: { duration: 0.15 } },
};

const formatDateLabel = (ymd) => {
  if (!ymd) return "Select Date";
  const [year, month, day] = ymd.split("-");
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

const parseYmd = (ymd) => {
  if (!ymd) return null;
  const [year, month, day] = ymd.split("-").map(Number);
  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day);
};

const toYmd = (date) => {
  if (!date) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const isBetweenDates = (current, start, end) => {
  if (!current || !start || !end) return false;
  const currentValue = new Date(current.getFullYear(), current.getMonth(), current.getDate()).getTime();
  const startValue = new Date(start.getFullYear(), start.getMonth(), start.getDate()).getTime();
  const endValue = new Date(end.getFullYear(), end.getMonth(), end.getDate()).getTime();
  const min = Math.min(startValue, endValue);
  const max = Math.max(startValue, endValue);
  return currentValue >= min && currentValue <= max;
};

const today = new Date();
today.setHours(0, 0, 0, 0);

export default function DateRangeSelector({ fromDate, toDate, onApply, onClear }) {
  const [tempStartDate, setTempStartDate] = useState(parseYmd(fromDate));
  const [tempEndDate, setTempEndDate] = useState(parseYmd(toDate));
  const [hoverDate, setHoverDate] = useState(null);
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    setTempStartDate(parseYmd(fromDate));
    setTempEndDate(parseYmd(toDate));
    setHoverDate(null);
  }, [fromDate, toDate]);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  const label = useMemo(() => {
    if (!fromDate && !toDate) return "Select Date";
    return `From: ${formatDateLabel(fromDate)}  To: ${formatDateLabel(toDate)}`;
  }, [fromDate, toDate]);

  const handleApply = () => {
    onApply?.({ fromDate: toYmd(tempStartDate), toDate: toYmd(tempEndDate) });
    setIsOpen(false);
  };

  const handleClear = () => {
    setTempStartDate(null);
    setTempEndDate(null);
    setHoverDate(null);
    onClear?.();
    setIsOpen(false);
  };

  const pendingEndDate = tempStartDate && !tempEndDate ? hoverDate : null;

  const getDayClassName = (date) => {
    const isPast = date < today;

    if (isPast) return "event-range-day event-range-day--past";

    if (isBetweenDates(date, tempStartDate, pendingEndDate)) {
      return "event-range-day event-range-day--preview";
    }

    if (isBetweenDates(date, tempStartDate, tempEndDate)) {
      return "event-range-day event-range-day--selected";
    }

    return "event-range-day";
  };

  return (
    <div className="relative" ref={rootRef}>
      <motion.button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex items-center gap-2 px-4 py-2.5 bg-[#F3F4F6] rounded-2xl text-sm text-[#13294B] font-bold shadow-sm hover:bg-gray-200 transition-colors"
      >
        <Calendar size={16} className="text-[#334155]" />
        {label}
        <motion.span
          animate={{ rotate: isOpen ? -90 : 90 }}
          transition={{ duration: 0.2 }}
          className="inline-flex"
        >
          <ChevronRight size={14} className="text-[#334155]" />
        </motion.span>
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            variants={panelVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            style={{ transformOrigin: "top left" }}
            className="absolute top-[calc(100%+8px)] left-0 z-20 w-[360px] origin-top-left rounded-2xl bg-white p-4 shadow-[0_12px_32px_rgba(15,23,42,0.18)]"
          >
            <div className="mb-3 flex items-center justify-between text-xs font-semibold text-gray-500">
              <span>From: {tempStartDate ? formatDateLabel(toYmd(tempStartDate)) : "Select Date"}</span>
              <span>To: {tempEndDate ? formatDateLabel(toYmd(tempEndDate)) : "Select Date"}</span>
            </div>

            <div className="event-range-calendar">
              <DatePicker
                inline
                selectsRange
                startDate={tempStartDate}
                endDate={tempEndDate}
                minDate={today}
                onChange={(dates) => {
                  const [start, end] = dates;
                  setTempStartDate(start);
                  setTempEndDate(end);
                }}
                onDayMouseEnter={(date) => setHoverDate(date)}
                dayClassName={getDayClassName}
                calendarClassName="event-range-datepicker"
              />
            </div>

            <div className="mt-4 flex items-center gap-2">
              <button
                type="button"
                onClick={handleClear}
                className="w-1/2 rounded-xl border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={handleApply}
                className="w-1/2 rounded-xl bg-[#13294B] px-3 py-2 text-sm font-semibold text-white hover:bg-[#0f223e]"
              >
                Apply
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
