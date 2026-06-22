"use client";

import Link from 'next/link';
import { FileCode2, Activity, Plus, Settings } from 'lucide-react';
import { useState, useEffect } from 'react';

export default function Dashboard() {
  const [apiUrl, setApiUrl] = useState('');
  const [workflows, setWorkflows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Load saved API URL on mount
  useEffect(() => {
    const saved = localStorage.getItem('wf_api_url');
    if (saved) {
      setApiUrl(saved);
      fetchWorkflows(saved);
    } else {
      // Load mock data
      setWorkflows([
        { id: 'onboarding-saga', name: 'OnboardingSaga', version: 1, description: 'Handles new employee onboarding.' },
        { id: 'order-processing', name: 'OrderProcessing', version: 3, description: 'Processes e-commerce orders and payments.' }
      ]);
    }
  }, []);

  const fetchWorkflows = async (url: string) => {
    setLoading(true);
    try {
      const res = await fetch(`${url}/api/workflows`);
      if (res.ok) {
        const data = await res.json();
        setWorkflows(data);
      } else {
        console.error('Failed to fetch workflows');
      }
    } catch (err) {
      console.error('Error connecting to backend', err);
    } finally {
      setLoading(false);
    }
  };

  const saveApiUrl = () => {
    localStorage.setItem('wf_api_url', apiUrl);
    fetchWorkflows(apiUrl);
  };

  return (
    <div className="max-w-6xl mx-auto p-8 pt-12">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-3xl font-bold mb-2">Workflows</h2>
          <p className="text-[var(--text-secondary)]">Manage your WorkflowCore definitions and monitor running instances.</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center glass-panel px-3 py-1.5 rounded-lg border border-[var(--border-color)]">
            <Settings size={16} className="text-[var(--text-secondary)] mr-2" />
            <input 
              type="text" 
              placeholder="Backend Web API URL..."
              className="bg-transparent text-sm text-[var(--text-primary)] outline-none w-64"
              value={apiUrl}
              onChange={(e) => setApiUrl(e.target.value)}
              onBlur={saveApiUrl}
            />
          </div>
          <Link href="/designer/new" className="btn btn-primary">
            <Plus size={18} />
            Create Workflow
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="text-[var(--text-secondary)] text-sm">Loading workflows from backend...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {workflows.map((wf) => (
            <div key={wf.id} className="glass-panel p-6 flex flex-col gap-4 hover:-translate-y-1 transition-transform cursor-pointer relative overflow-hidden group">
              <div className="absolute inset-0 bg-gradient-to-br from-[rgba(47,129,247,0.05)] to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <div className="flex justify-between items-start relative z-10">
                <div className="w-10 h-10 rounded-lg bg-[rgba(47,129,247,0.1)] text-[var(--accent-color)] flex items-center justify-center">
                  <FileCode2 size={24} />
                </div>
                <span className="text-xs font-semibold px-2 py-1 bg-[rgba(255,255,255,0.05)] rounded-full text-[var(--text-secondary)]">v{wf.version || 1}</span>
              </div>
              <div className="relative z-10">
                <h3 className="text-lg font-semibold mb-1">{wf.name || wf.id}</h3>
                <p className="text-sm text-[var(--text-secondary)] line-clamp-2">{wf.description || 'No description provided.'}</p>
              </div>
              <div className="flex items-center gap-4 border-t border-[var(--glass-border)] pt-4 mt-2 relative z-10">
                <Link href={`/designer/${wf.id}`} className="text-sm font-medium hover:text-[var(--accent-color)] transition-colors">Edit Definition</Link>
                <Link href={`/monitor/${wf.id}`} className="text-sm font-medium flex items-center gap-1 text-[var(--success-color)] hover:opacity-80 transition-opacity">
                  <Activity size={14} /> View Live
                </Link>
              </div>
            </div>
          ))}
          {workflows.length === 0 && (
            <div className="col-span-full text-center p-12 glass-panel border-dashed text-[var(--text-secondary)]">
              No workflows found. Create a new one or check your API connection.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
