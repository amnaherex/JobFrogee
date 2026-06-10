import React from "react";

export const StatusCard = ({ title, value, colorClass }) => {
  return (
    <div
      className={`flex-1 min-w-[200px] p-6 bg-white rounded-xl border-l-4 shadow-sm ${colorClass}`}
    >
      <p className="text-sm font-medium text-slate-500 uppercase tracking-wider">
        {title}
      </p>
      <div className="mt-2 flex items-baseline gap-2">
        <h3 className="text-3xl font-bold text-slate-900">{value}</h3>
        <span className="text-xs text-slate-400 font-normal">Jobs</span>
      </div>
    </div>
  );
};
