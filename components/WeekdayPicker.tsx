"use client";
import React from 'react';

const labels = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

export default function WeekdayPicker({ value, onChange }: { value: number[] | undefined; onChange: (v: number[]) => void; }) {
  const set = new Set(value || []);
  function toggle(idx: number) {
    const next = new Set(set);
    if (next.has(idx)) next.delete(idx); else next.add(idx);
    onChange(Array.from(next).sort());
  }
  return (
    <div className="grid grid-cols-7 gap-1">
      {labels.map((lb, i) => {
        const active = set.has(i);
        return (
          <button key={i} type="button" onClick={() => toggle(i)} className={`h-9 rounded-full text-xs font-medium ${active ? 'bg-brand-600 text-white' : 'bg-gray-100 text-gray-700'} tap-active`}>{lb}</button>
        );
      })}
    </div>
  );
}

