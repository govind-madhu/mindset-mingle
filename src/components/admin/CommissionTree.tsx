'use client';

import React from 'react';

type NodeTone = 'root' | 'host' | 'lp' | 'ch' | 'admin' | 'calc' | 'note';

const toneClasses: Record<NodeTone, string> = {
    root: 'bg-gray-900 text-white border-gray-800',
    host: 'bg-green-50 text-green-900 border-green-200',
    lp: 'bg-blue-50 text-blue-900 border-blue-200',
    ch: 'bg-orange-50 text-orange-900 border-orange-200',
    admin: 'bg-red-50 text-red-900 border-red-200',
    calc: 'bg-indigo-50 text-indigo-900 border-indigo-200',
    note: 'bg-gray-50 text-gray-700 border-gray-200',
};

function FlowNode({
    title,
    subtitle,
    tone = 'note',
}: {
    title: string;
    subtitle?: string;
    tone?: NodeTone;
}) {
    return (
        <div className={`border rounded-xl shadow-sm px-4 py-3 w-[260px] ${toneClasses[tone]}`}>
            <div className="text-sm font-bold leading-5">{title}</div>
            {subtitle && <div className="text-xs mt-1 leading-4 opacity-90">{subtitle}</div>}
        </div>
    );
}

function ArrowDown({ label }: { label?: string }) {
    return (
        <div className="flex flex-col items-center">
            {label && (
                <div className="text-[11px] text-gray-600 font-semibold bg-white border border-gray-200 rounded-full px-2 py-0.5 shadow-sm mb-2">
                    {label}
                </div>
            )}
            <div className="w-px h-6 bg-gray-300" />
            <div className="w-2.5 h-2.5 rotate-45 border-r-2 border-b-2 border-gray-300 -mt-1" />
        </div>
    );
}

function SplitArrows({
    leftLabel,
    midLabel,
    rightLabel,
}: {
    leftLabel: string;
    midLabel: string;
    rightLabel: string;
}) {
    return (
        <div className="w-full flex flex-col items-center">
            <div className="w-px h-5 bg-gray-300" />
            <div className="w-full max-w-[980px] flex items-center justify-between px-8">
                <div className="flex flex-col items-center">
                    <div className="w-24 h-px bg-gray-300" />
                    <div className="w-px h-5 bg-gray-300" />
                    <div className="text-[11px] text-gray-600 font-semibold bg-white border border-gray-200 rounded-full px-2 py-0.5 shadow-sm -mt-1 mb-2">
                        {leftLabel}
                    </div>
                </div>
                <div className="flex flex-col items-center">
                    <div className="w-24 h-px bg-gray-300" />
                    <div className="w-px h-5 bg-gray-300" />
                    <div className="text-[11px] text-gray-600 font-semibold bg-white border border-gray-200 rounded-full px-2 py-0.5 shadow-sm -mt-1 mb-2">
                        {midLabel}
                    </div>
                </div>
                <div className="flex flex-col items-center">
                    <div className="w-24 h-px bg-gray-300" />
                    <div className="w-px h-5 bg-gray-300" />
                    <div className="text-[11px] text-gray-600 font-semibold bg-white border border-gray-200 rounded-full px-2 py-0.5 shadow-sm -mt-1 mb-2">
                        {rightLabel}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function CommissionTree() {
    return (
        <div className="bg-white shadow sm:rounded-lg overflow-hidden border border-gray-200">
            <div className="p-6 border-b border-gray-100">
                <div className="text-lg font-bold text-gray-900">Commission Flowchart</div>
                <div className="text-sm text-gray-600 mt-1">
                    Geo-based cascade (child-driven percentages): Host → Location Partner → Country Head → Admin.
                </div>
            </div>

            <div className="bg-slate-50 p-6 overflow-x-auto">
                <div className="min-w-[1060px] flex flex-col items-center gap-6">
                    <FlowNode
                        tone="root"
                        title="Booking Confirmed"
                        subtitle="A booking is confirmed (after payment verification)."
                    />

                    <ArrowDown label="Start commission calculation" />

                    <FlowNode
                        tone="calc"
                        title="Host share & upline pot"
                        subtitle="Host = Total × (Host% ÷ 100). Upline pot = Total − Host (split below)."
                    />

                    <ArrowDown label="Allocate upline pot to the first configured tier" />

                    <div className="w-full flex justify-between gap-6 max-w-[980px]">
                        <FlowNode
                            tone="lp"
                            title="Location Partner (if present)"
                            subtitle="Resolved from Location.locationHeadId"
                        />
                        <FlowNode
                            tone="ch"
                            title="Country Head (fallback)"
                            subtitle="Resolved from Country.countryHeadId"
                        />
                        <FlowNode
                            tone="admin"
                            title="Admin (fallback)"
                            subtitle='First user where role.name = "ADMIN"'
                        />
                    </div>

                    <SplitArrows
                        leftLabel="If Location Partner exists → they receive the upline pot"
                        midLabel="Else if Country Head exists → they receive the upline pot"
                        rightLabel="Else → Admin receives the upline pot"
                    />

                    <div className="w-full flex justify-between gap-6 max-w-[980px]">
                        <div className="flex flex-col items-center gap-4">
                            <FlowNode
                                tone="lp"
                                title="Location Partner keeps net"
                                subtitle="LP net = pot − (pot × LP% / 100)"
                            />
                            <ArrowDown label="LP% moves upward" />
                            <FlowNode
                                tone="ch"
                                title="Country Head receives from LP (if present)"
                                subtitle="CH gross = pot × (LP% / 100)"
                            />
                        </div>

                        <div className="flex flex-col items-center gap-4">
                            <FlowNode
                                tone="ch"
                                title="Country Head keeps net"
                                subtitle="CH net = pot − (pot × CH% / 100)"
                            />
                            <ArrowDown label="CH% moves upward" />
                            <FlowNode
                                tone="admin"
                                title="Admin receives from Country Head"
                                subtitle="Admin = pot × (CH% / 100)"
                            />
                        </div>

                        <div className="flex flex-col items-center gap-4">
                            <FlowNode
                                tone="admin"
                                title="Admin receives (no LP / no CH)"
                                subtitle="Admin = full upline pot"
                            />
                            <div className="h-6" />
                            <FlowNode
                                tone="note"
                                title="Ledger entries"
                                subtitle="A Commission row is created per recipient with netAmount > 0."
                            />
                        </div>
                    </div>

                    <div className="w-full max-w-[980px]">
                        <div className="mt-2 border border-gray-200 bg-white rounded-xl p-4">
                            <div className="text-sm font-semibold text-gray-900">Connections & percentages</div>
                            <ul className="mt-2 text-sm text-gray-700 list-disc pl-5 space-y-1">
                                <li>
                                    <b>Host %</b> is the host’s share of gross booking; the rest is the upline pot for Location Partner / Country Head / Admin.
                                </li>
                                <li>
                                    <b>Location Partner %</b> decides what portion of the Location Partner’s earned amount moves upward to Country Head (or Admin if Country Head is missing).
                                </li>
                                <li>
                                    <b>Country Head %</b> decides what portion of the Country Head’s earned amount moves upward to Admin.
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
