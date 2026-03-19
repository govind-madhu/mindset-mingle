'use client';

import React, { useState, useEffect } from 'react';
import { RefreshCw } from 'lucide-react';

interface HierarchyUser {
    id: string;
    firstName: string;
    lastName: string | null;
    email: string;
    profilePicture: string | null;
    commissionPercentage: number;
    createdById: string | null;
    role: { name: string };
    children?: HierarchyUser[];
}

const RoleColors: Record<string, string> = {
    SUPER_ADMIN: 'bg-purple-100 text-purple-800 border-purple-200',
    ADMIN: 'bg-red-100 text-red-800 border-red-200',
    COUNTRY_HEAD: 'bg-orange-100 text-orange-800 border-orange-200',
    SUBLOCATION_PARTNER: 'bg-blue-100 text-blue-800 border-blue-200',
    HOST: 'bg-green-100 text-green-800 border-green-200',
    CUSTOMER: 'bg-yellow-100 text-yellow-800 border-yellow-200',
};

const TreeNode = ({ node }: { node: HierarchyUser }) => {
    const hasChildren = node.children && node.children.length > 0;

    return (
        <li>
            {node.commissionPercentage > 0 && (
                <div className="absolute top-[10px] left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-20">
                    <span className="bg-white border border-indigo-300 text-indigo-700 text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm whitespace-nowrap">
                        {node.commissionPercentage}% Cut
                    </span>
                </div>
            )}
            <div className="flex flex-col items-center">
                <div className="flex flex-col items-center justify-center bg-white border border-gray-200 shadow-sm rounded-xl p-4 w-48 hover:border-indigo-400 hover:shadow-md transition-all relative z-10">
                    <div className="h-12 w-12 rounded-full mb-2 bg-gray-100 border border-gray-200 flex items-center justify-center overflow-hidden">
                        {node.profilePicture ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={node.profilePicture} alt="" className="h-full w-full object-cover" />
                        ) : (
                            <span className="text-gray-500 font-bold text-lg">
                                {node.firstName?.charAt(0) || 'U'}
                            </span>
                        )}
                    </div>
                    <div className="text-center w-full min-w-0">
                        <h3 className="text-sm font-bold text-gray-900 truncate">
                            {node.firstName} {node.lastName || ''}
                        </h3>
                        <p className="text-[11px] text-gray-500 truncate mb-1">{node.email}</p>
                        <span className={`inline-flex text-[10px] leading-4 font-bold rounded-full px-2 py-0.5 border uppercase tracking-wide ${RoleColors[node.role.name] || 'bg-gray-100 text-gray-800 border-gray-200'}`}>
                            {node.role.name.replace('_', ' ')}
                        </span>
                    </div>
                </div>
            </div>

            {hasChildren && (
                <ul>
                    {node.children!.map((child) => (
                        <TreeNode key={child.id} node={child} />
                    ))}
                </ul>
            )}
        </li>
    );
};

export default function CommissionTree() {
    const [loading, setLoading] = useState(true);
    const [users, setUsers] = useState<HierarchyUser[]>([]);
    const [tree, setTree] = useState<HierarchyUser[]>([]);

    const fetchHierarchy = async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/admin/hierarchy');
            const data = await res.json();
            setUsers(data);

            // Build Tree
            const userMap = new Map<string, HierarchyUser>();
            data.forEach((u: HierarchyUser) => {
                userMap.set(u.id, { ...u, children: [] });
            });

            const roots: HierarchyUser[] = [];
            data.forEach((u: HierarchyUser) => {
                const node = userMap.get(u.id)!;
                if (u.createdById && userMap.has(u.createdById)) {
                    userMap.get(u.createdById)!.children!.push(node);
                } else {
                    roots.push(node);
                }
            });

            // Sort roots (Admins first)
            roots.sort((a, b) => a.role.name === 'ADMIN' ? -1 : 1);

            setTree(roots);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchHierarchy();
    }, []);

    return (
        <div className="bg-white shadow sm:rounded-lg overflow-hidden border border-gray-200">
            <style>{`
        .org-chart {
           display: flex;
           justify-content: center;
           overflow-x: auto;
           padding: 2rem 0;
           background-color: #f8fafc;
           min-height: 500px;
        }
        .org-chart ul {
          padding-top: 20px;
          position: relative;
          display: flex;
          justify-content: center;
          margin: 0;
          padding-left: 0;
        }
        .org-chart li {
          text-align: center;
          list-style-type: none;
          position: relative;
          padding: 20px 10px 0 10px;
        }
        .org-chart li::before, .org-chart li::after {
          content: '';
          position: absolute;
          top: 0;
          right: 50%;
          border-top: 2px solid #cbd5e1;
          width: 50%;
          height: 20px;
          z-index: 0;
        }
        .org-chart li::after {
          right: auto;
          left: 50%;
          border-left: 2px solid #cbd5e1;
          transform: translateX(-1px);
        }
        .org-chart li:first-child::before {
          border: 0 none;
        }
        .org-chart li:last-child::after {
          border: 0 none;
        }
        .org-chart li:last-child::before {
           border-right: 2px solid #cbd5e1;
           border-radius: 0 6px 0 0;
           transform: translateX(1px);
        }
        .org-chart li:first-child::after {
           border-radius: 6px 0 0 0;
        }
        .org-chart li:only-child::before {
           display: none;
        }
        .org-chart li:only-child::after {
           border-top: 0 none;
           border-radius: 0;
           width: 0;
           border-left: 2px solid #cbd5e1;
        }
        
        .org-chart ul ul::before {
           content: '';
           position: absolute;
           top: 0;
           left: 50%;
           border-left: 2px solid #cbd5e1;
           width: 0;
           height: 20px;
           transform: translateX(-1px);
           z-index: 0;
        }
        /* Top node has no lines above it */
        .org-chart > ul {
           padding-top: 0;
        }
        .org-chart > ul > li::before, .org-chart > ul > li::after {
           display: none;
        }
      `}</style>

            {loading ? (
                <div className="flex flex-col items-center justify-center py-20 text-gray-400 bg-gray-50 min-h-[500px]">
                    <RefreshCw className="w-8 h-8 animate-spin mb-4 text-indigo-500" />
                    <p>Loading hierarchy data...</p>
                </div>
            ) : tree.length === 0 ? (
                <div className="text-center py-20 text-gray-500 bg-gray-50 rounded-lg min-h-[500px] flex items-center justify-center">
                    No hierarchy data found.
                </div>
            ) : (
                <div className="org-chart">
                    <ul>
                        <li>
                            <div className="flex flex-col items-center">
                                <div className="flex flex-col items-center justify-center bg-gray-900 border border-gray-800 shadow-md rounded-xl p-4 w-48 relative z-10 transition-transform hover:scale-[1.02]">
                                    <div className="h-12 w-12 rounded-full mb-2 bg-white flex items-center justify-center font-bold text-indigo-600 text-xl shadow-inner leading-none">
                                        MM
                                    </div>
                                    <div className="text-center min-w-0">
                                        <h3 className="text-sm font-bold text-white tracking-wide truncate">Mindset Mingle</h3>
                                        <span className="text-[10px] text-gray-400 uppercase font-medium mt-1 inline-block border border-gray-700 rounded-full px-2 py-0.5">Platform Root</span>
                                    </div>
                                </div>
                            </div>

                            {/* Children of Mindset Mingle */}
                            {tree.length > 0 && (
                                <ul>
                                    {tree.map(node => <TreeNode key={node.id} node={node} />)}
                                </ul>
                            )}
                        </li>
                    </ul>
                </div>
            )}
        </div>
    );
}
