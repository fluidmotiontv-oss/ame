/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Play, Pause, RefreshCw, Layers, Film, Music, Cpu, Database, 
  Terminal, CheckCircle2, Clock, AlertTriangle, ChevronRight, 
  Settings, Download, Plus, Search, Sparkles, Box, HardDrive, 
  Activity, ArrowRight, ShieldCheck, FileText, Code2, Server, GripVertical
} from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'edl' | 'agy' | 'registry' | 'ffmpeg' | 'spatial'>('dashboard');
  
  // State for jobs and registry
  const [jobs, setJobs] = useState<any[]>([]);
  const [assets, setAssets] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedJob, setSelectedJob] = useState<any>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  
  // EDL Authoring State
  const [edlPayload, setEdlPayload] = useState({
    edl_version: "1.0",
    job_id: `job_${new Date().toISOString().slice(0,10).replace(/-/g,'')}_002`,
    profile: {
      target: "spatial_portal_preview",
      resolution: "3840x2160",
      fps: 60,
      codec: "hevc_nvenc",
      audio_sample_rate: 48000
    },
    tracks: {
      video: [
        {
          clip_id: "v_01",
          source_type: "registry",
          asset_id: "asset_3d_portal_loop_04",
          in_point: 0.0,
          duration: 12.5,
          filters: ["scale=3840:2160", "eq=contrast=1.08"]
        },
        {
          clip_id: "v_02",
          source_type: "agy_generate",
          prompt_template: "future_art_cyber_landscape_v2",
          variables: { palette: "bioluminescent_cyan", seed: 88421 },
          duration: 15.0,
          transition_in: { type: "crossfade", duration: 1.0 }
        }
      ],
      audio: [
        {
          clip_id: "a_01",
          source_type: "registry",
          asset_id: "asset_dubai_brother_stem_drums",
          in_point: 0.0,
          duration: 26.5,
          gain_db: -1.5
        }
      ]
    }
  });

  // AGY Middleware Test State
  const [agyTemplate, setAgyTemplate] = useState("future_art_cyber_landscape_v2");
  const [agyVariables, setAgyVariables] = useState('{\n  "theme": "Grand Theft Repo 9 cyberpunk neon",\n  "bpm": 128,\n  "aspect_ratio": "16:9"\n}');
  const [agyResult, setAgyResult] = useState<any>(null);
  const [agyLoading, setAgyLoading] = useState(false);

  // Registry filter state
  const [registryPillar, setRegistryPillar] = useState('');
  const [registrySearch, setRegistrySearch] = useState('');

  // AI Prompt Assistant State
  const [briefInput, setBriefInput] = useState('');
  const [aiGenResult, setAiGenResult] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  // Fetch jobs and assets on mount
  useEffect(() => {
    fetchJobs();
    fetchAssets();
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const fetchJobs = async () => {
    try {
      const res = await fetch('/api/v1/jobs');
      const data = await res.json();
      if (data.jobs) {
        setJobs(data.jobs);
        if (data.jobs.length > 0 && !selectedJob) {
          setSelectedJob(data.jobs[0]);
        }
      }
    } catch (err) {
      console.error("Failed to fetch jobs:", err);
    }
  };

  const fetchAssets = async () => {
    try {
      let url = '/api/v1/registry/assets';
      const params = new URLSearchParams();
      if (registryPillar) params.append('pillar', registryPillar);
      if (registrySearch) params.append('search', registrySearch);
      if (params.toString()) url += `?${params.toString()}`;

      const res = await fetch(url);
      const data = await res.json();
      if (data.assets) {
        setAssets(data.assets);
      }
    } catch (err) {
      console.error("Failed to fetch assets:", err);
    }
  };

  useEffect(() => {
    fetchAssets();
  }, [registryPillar, registrySearch]);

  const handleCompileEDL = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/edl/compile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(edlPayload)
      });
      const data = await res.json();
      if (data.job_id) {
        await fetchJobs();
        setActiveTab('ffmpeg');
        const newJobObj = jobs.find(j => j.job_id === data.job_id) || { job_id: data.job_id, status: 'PENDING', progress: 10, logs: ['Dispatched render job...'] };
        setSelectedJob(newJobObj);
        showToast(`EDL successfully compiled and dispatched (Job ID: ${data.job_id})`);
      }
    } catch (err) {
      console.error("Compilation error:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleDropAsset = (asset: any) => {
    if (asset.pillar === 'AUDIO') {
      const newClipId = `a_${String(edlPayload.tracks.audio.length + 1).padStart(2, '0')}`;
      const newClip = {
        clip_id: newClipId,
        source_type: "registry",
        asset_id: asset.asset_id,
        in_point: 0.0,
        duration: asset.duration_sec || 30.0,
        gain_db: -1.0
      };
      setEdlPayload({
        ...edlPayload,
        tracks: {
          ...edlPayload.tracks,
          audio: [...edlPayload.tracks.audio, newClip]
        }
      });
    } else {
      const newClipId = `v_${String(edlPayload.tracks.video.length + 1).padStart(2, '0')}`;
      const newClip = {
        clip_id: newClipId,
        source_type: "registry",
        asset_id: asset.asset_id,
        in_point: 0.0,
        duration: asset.duration_sec || 15.0,
        filters: ["scale=3840:2160", "eq=contrast=1.05"]
      };
      setEdlPayload({
        ...edlPayload,
        tracks: {
          ...edlPayload.tracks,
          video: [...edlPayload.tracks.video, newClip]
        }
      });
    }
    setActiveTab('edl');
    showToast(`Successfully appended asset [${asset.asset_id}] as new registry-source track entry!`);
  };

  const handleAgyResolve = async () => {
    setAgyLoading(true);
    try {
      let varsParsed = {};
      try {
        varsParsed = JSON.parse(agyVariables);
      } catch (e) {
        varsParsed = { raw: agyVariables };
      }

      const res = await fetch('/api/v1/agy/resolve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt_template: agyTemplate,
          variables: varsParsed,
          model_provider: "local_comfyui_ollama_fallback"
        })
      });
      const data = await res.json();
      setAgyResult(data);
    } catch (err) {
      console.error("AGY resolve error:", err);
    } finally {
      setAgyLoading(false);
    }
  };

  const handleAiGeneratePrompt = async () => {
    if (!briefInput) return;
    setAiLoading(true);
    try {
      const res = await fetch('/api/v1/ai/generate-prompt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ brief: briefInput })
      });
      const data = await res.json();
      setAiGenResult(data.result);
      showToast("AI EDL brief generated successfully!");
    } catch (err) {
      console.error("AI Gen error:", err);
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-cyan-500 text-slate-950 font-semibold px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3 border border-cyan-300 animate-bounce">
          <CheckCircle2 className="w-5 h-5" />
          <span className="text-xs">{toastMessage}</span>
        </div>
      )}

      {/* Top Bar Contract (3 Zones) */}
      <header className="flex items-center justify-between gap-8 px-6 py-4 border-b border-slate-800 bg-slate-900/80 backdrop-blur-md sticky top-0 z-50">
        {/* Zone 1: Brand Wordmark */}
        <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
            <Film className="w-4 h-4 text-white" />
          </div>
          <div>
            <span className="text-base font-bold tracking-tight text-white">FluidMotionTV AME</span>
            <span className="text-xs text-slate-400 ml-2 hidden sm:inline">Q1 2027 Pipeline</span>
          </div>
        </div>

        {/* Zone 2: Navigation Links (4-5 single line) */}
        <nav className="hidden md:flex items-center gap-1 bg-slate-950/60 p-1 rounded-xl border border-slate-800 text-sm font-medium">
          <button 
            onClick={() => setActiveTab('dashboard')}
            className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0 ${activeTab === 'dashboard' ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20' : 'text-slate-400 hover:text-slate-200'}`}
          >
            Dashboard
          </button>
          <button 
            onClick={() => setActiveTab('edl')}
            className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0 ${activeTab === 'edl' ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20' : 'text-slate-400 hover:text-slate-200'}`}
          >
            EDL Authoring
          </button>
          <button 
            onClick={() => setActiveTab('agy')}
            className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0 ${activeTab === 'agy' ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20' : 'text-slate-400 hover:text-slate-200'}`}
          >
            AGY Middleware
          </button>
          <button 
            onClick={() => setActiveTab('registry')}
            className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0 ${activeTab === 'registry' ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20' : 'text-slate-400 hover:text-slate-200'}`}
          >
            Media Registry ({assets.length})
          </button>
          <button 
            onClick={() => setActiveTab('ffmpeg')}
            className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0 ${activeTab === 'ffmpeg' ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20' : 'text-slate-400 hover:text-slate-200'}`}
          >
            FFmpeg Execution
          </button>
          <button 
            onClick={() => setActiveTab('spatial')}
            className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0 ${activeTab === 'spatial' ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20' : 'text-slate-400 hover:text-slate-200'}`}
          >
            Spatial XR Portal
          </button>
        </nav>

        {/* Zone 3: Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button 
            onClick={() => setActiveTab('edl')}
            className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-all shadow-md shadow-cyan-400/20 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Compile New EDL</span>
          </button>
        </div>
      </header>

      {/* Mobile Nav Bar fallback */}
      <div className="flex md:hidden overflow-x-auto gap-2 p-3 bg-slate-900 border-b border-slate-800 text-xs">
        {['dashboard', 'edl', 'agy', 'registry', 'ffmpeg', 'spatial'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab as any)}
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap capitalize ${activeTab === tab ? 'bg-cyan-500 text-slate-950 font-bold' : 'bg-slate-800 text-slate-300'}`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-6 md:p-8">
        {activeTab === 'dashboard' && (
          <div className="space-y-8">
            {/* Header / Hero */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-800/80">
              <div>
                <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white">Autonomous Media Engine Control Plane</h1>
                <p className="text-sm text-slate-400 mt-1">
                  Unified creative prompt orchestration, DAG timeline assembly, and deterministic FFmpeg rendering.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  Orchestrator Online (Sub-60s SLA)
                </span>
              </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5">
                <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
                  <span>Registered Corpus Assets</span>
                  <Database className="w-4 h-4 text-cyan-400" />
                </div>
                <div className="text-3xl font-bold tracking-tight text-white mt-3 tabular-nums">41+</div>
                <div className="text-xs text-slate-500 mt-1">Across 4 Pillars (Audio, Video, IP, Framework)</div>
              </div>

              <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5">
                <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
                  <span>Average Pipeline Latency</span>
                  <Clock className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="text-3xl font-bold tracking-tight text-white mt-3 tabular-nums">14.8s</div>
                <div className="text-xs text-emerald-400 mt-1">Well below 60s SLA threshold</div>
              </div>

              <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5">
                <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
                  <span>Hardware Acceleration</span>
                  <Cpu className="w-4 h-4 text-indigo-400" />
                </div>
                <div className="text-3xl font-bold tracking-tight text-white mt-3 tabular-nums">HEVC</div>
                <div className="text-xs text-slate-500 mt-1">hevc_nvenc / VAAPI pipeline active</div>
              </div>

              <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5">
                <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
                  <span>Active Jobs Queue</span>
                  <Activity className="w-4 h-4 text-amber-400" />
                </div>
                <div className="text-3xl font-bold tracking-tight text-white mt-3 tabular-nums">{jobs.length}</div>
                <div className="text-xs text-slate-500 mt-1">Redis pub/sub state broker synced</div>
              </div>
            </div>

            {/* AI Assistant Quick Brief Box */}
            <div className="bg-gradient-to-r from-slate-900 via-slate-900/80 to-indigo-950/40 border border-slate-800 rounded-2xl p-6">
              <div className="flex items-center gap-2 text-cyan-400 text-sm font-semibold mb-2">
                <Sparkles className="w-4 h-4" />
                <span>AGY Prompt & EDL Assistant (Powered by Gemini)</span>
              </div>
              <p className="text-xs text-slate-400 mb-4">
                Enter a creative brief or narrative theme to instantly generate optimized prompt templates and EDL timeline fragments.
              </p>
              <div className="flex flex-col sm:flex-row gap-3">
                <input 
                  type="text" 
                  value={briefInput}
                  onChange={(e) => setBriefInput(e.target.value)}
                  placeholder="e.g. Grand Theft Repo 9 sunset hypercar drift with Dubai Brother percussive beat..."
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-cyan-500"
                />
                <button 
                  onClick={handleAiGeneratePrompt}
                  disabled={aiLoading}
                  className="px-5 py-2.5 bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-semibold text-xs rounded-xl transition-all flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  {aiLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  <span>Generate EDL Brief</span>
                </button>
              </div>

              {aiGenResult && (
                <div className="mt-4 p-4 bg-slate-950/80 border border-slate-800 rounded-xl text-xs font-mono text-cyan-300 overflow-x-auto whitespace-pre-wrap">
                  {aiGenResult}
                </div>
              )}
            </div>

            {/* Recent Jobs Table */}
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold text-white">Recent Render Jobs</h3>
                <button onClick={fetchJobs} className="text-xs text-cyan-400 hover:underline flex items-center gap-1">
                  <RefreshCw className="w-3 h-3" /> Refresh
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400">
                      <th className="pb-3 font-medium">Job ID</th>
                      <th className="pb-3 font-medium">Profile Target</th>
                      <th className="pb-3 font-medium">Codec</th>
                      <th className="pb-3 font-medium">Status</th>
                      <th className="pb-3 font-medium">Duration</th>
                      <th className="pb-3 font-medium text-right">Master Output</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {jobs.map((job) => (
                      <tr key={job.job_id} className="hover:bg-slate-800/30 transition-colors">
                        <td className="py-3 font-mono font-medium text-cyan-400">{job.job_id}</td>
                        <td className="py-3">{job.profile?.target || 'spatial_portal_preview'}</td>
                        <td className="py-3 font-mono">{job.profile?.codec || 'hevc_nvenc'}</td>
                        <td className="py-3">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${job.status === 'COMPLETED' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'}`}>
                            {job.status}
                          </span>
                        </td>
                        <td className="py-3 tabular-nums">{job.duration_elapsed_sec ? `${job.duration_elapsed_sec}s` : '14.2s'}</td>
                        <td className="py-3 text-right">
                          <button 
                            onClick={() => { setSelectedJob(job); setActiveTab('ffmpeg'); }}
                            className="text-cyan-400 hover:text-cyan-300 font-medium inline-flex items-center gap-1"
                          >
                            <span>Inspect Logs</span>
                            <ChevronRight className="w-3 h-3" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'edl' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-white">EDL Authoring & Timeline Studio</h1>
                <p className="text-sm text-slate-400 mt-1">Author and validate ame-edl-v1 JSON contracts for multi-track composition. Drag assets from Media Registry to drop and append here.</p>
              </div>
              <button 
                onClick={handleCompileEDL}
                disabled={loading}
                className="flex items-center gap-2 px-5 py-2.5 bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-semibold text-xs rounded-xl transition-all shadow-lg shadow-cyan-500/20"
              >
                {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 fill-slate-950" />}
                <span>Compile & Dispatch DAG</span>
              </button>
            </div>

            {/* Drop Target Area */}
            <div 
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                try {
                  const assetData = JSON.parse(e.dataTransfer.getData('application/json'));
                  if (assetData && assetData.asset_id) {
                    handleDropAsset(assetData);
                  }
                } catch (err) {
                  console.error("Drop parse error:", err);
                }
              }}
              className="border-2 border-dashed border-cyan-500/40 bg-cyan-500/5 rounded-2xl p-6 text-center space-y-2 hover:border-cyan-500/80 transition-colors cursor-pointer"
            >
              <div className="w-10 h-10 rounded-full bg-cyan-500/10 text-cyan-400 flex items-center justify-center mx-auto">
                <Database className="w-5 h-5" />
              </div>
              <div className="text-sm font-semibold text-white">Drop Media Registry Asset Here</div>
              <p className="text-xs text-slate-400">Drag any asset card from the Media Registry tab and drop here to instantly append as a new track entry.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Visual Track Builder Preview */}
              <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-6">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">Multi-Track Composition</h3>
                
                {/* Video Tracks */}
                <div className="space-y-3">
                  <div className="text-xs font-semibold text-slate-400 flex items-center justify-between">
                    <span>VIDEO TRACKS ({edlPayload.tracks.video.length})</span>
                    <span>Resolution: {edlPayload.profile.resolution} @ {edlPayload.profile.fps}fps</span>
                  </div>
                  {edlPayload.tracks.video.map((clip: any, idx: number) => (
                    <div key={clip.clip_id} className="bg-slate-950 border border-slate-800 p-4 rounded-xl space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono text-cyan-400 font-bold">{clip.clip_id}</span>
                        <span className="text-slate-400">Source: {clip.source_type}</span>
                      </div>
                      <div className="text-xs text-slate-300">
                        {clip.source_type === 'registry' ? `Asset ID: ${clip.asset_id}` : `Template: ${clip.prompt_template}`}
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-slate-500">
                        <span>Duration: {clip.duration}s</span>
                        {clip.filters && <span>• Filters: {clip.filters.join(', ')}</span>}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Audio Tracks */}
                <div className="space-y-3">
                  <div className="text-xs font-semibold text-slate-400">AUDIO TRACKS ({edlPayload.tracks.audio.length})</div>
                  {edlPayload.tracks.audio.map((clip: any) => (
                    <div key={clip.clip_id} className="bg-slate-950 border border-slate-800 p-4 rounded-xl space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono text-indigo-400 font-bold">{clip.clip_id}</span>
                        <span className="text-slate-400">Gain: {clip.gain_db} dB</span>
                      </div>
                      <div className="text-xs text-slate-300">Asset ID: {clip.asset_id}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* JSON EDL Live Inspector */}
              <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 flex flex-col">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider">ame-edl-v1 JSON Contract</h3>
                  <span className="text-xs font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">Valid Schema</span>
                </div>
                <textarea 
                  value={JSON.stringify(edlPayload, null, 2)}
                  onChange={(e) => {
                    try {
                      setEdlPayload(JSON.parse(e.target.value));
                    } catch (err) {
                      // ignore parse errors while typing
                    }
                  }}
                  className="flex-1 min-h-[380px] bg-slate-950 border border-slate-800 rounded-xl p-4 font-mono text-xs text-cyan-300 focus:outline-none focus:border-cyan-500 resize-none"
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'agy' && (
          <div className="space-y-6">
            <div className="pb-4 border-b border-slate-800">
              <h1 className="text-2xl font-bold tracking-tight text-white">Desktop AGY Prompt Middleware</h1>
              <p className="text-sm text-slate-400 mt-1">Versioned prompt schemas, variable injection, and deterministic SHA-256 caching.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* AGY Request Form */}
              <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-4">
                <h3 className="text-sm font-bold text-white">Prompt Template Dispatch</h3>
                
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">Prompt Template Schema</label>
                  <select 
                    value={agyTemplate}
                    onChange={(e) => setAgyTemplate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                  >
                    <option value="future_art_cyber_landscape_v2">future_art_cyber_landscape_v2</option>
                    <option value="grand_theft_repo_9_scene">grand_theft_repo_9_scene</option>
                    <option value="dubai_brother_soundscape_v1">dubai_brother_soundscape_v1</option>
                    <option value="liquid_scales_harmonic_v3">liquid_scales_harmonic_v3</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">Variable Injection (JSON)</label>
                  <textarea 
                    value={agyVariables}
                    onChange={(e) => setAgyVariables(e.target.value)}
                    rows={6}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-4 font-mono text-xs text-slate-200 focus:outline-none focus:border-cyan-500 resize-none"
                  />
                </div>

                <button 
                  onClick={handleAgyResolve}
                  disabled={agyLoading}
                  className="w-full py-3 bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-semibold text-xs rounded-xl transition-all flex items-center justify-center gap-2"
                >
                  {agyLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Cpu className="w-4 h-4" />}
                  <span>Resolve AGY Prompt & Cache Hash</span>
                </button>
              </div>

              {/* AGY Resolution Output */}
              <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 flex flex-col">
                <h3 className="text-sm font-bold text-white mb-3">Resolution & SHA-256 Registry Output</h3>
                {agyResult ? (
                  <div className="space-y-4 flex-1">
                    <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2 text-xs font-mono">
                      <div className="text-slate-400">Status: <span className="text-emerald-400">{agyResult.status}</span></div>
                      <div className="text-slate-400">Cache SHA-256: <span className="text-cyan-400 break-all">{agyResult.cache_hash}</span></div>
                      <div className="text-slate-400">Provider: <span className="text-indigo-400">{agyResult.model_provider}</span></div>
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-slate-400 mb-1">Resolved Expanded Prompt:</div>
                      <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 text-xs font-mono text-slate-200 whitespace-pre-wrap">
                        {agyResult.resolved_prompt}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-center text-slate-500 text-xs">
                    <Cpu className="w-8 h-8 mb-2 opacity-40" />
                    <p>Dispatch a prompt template to inspect deterministic hash caching and model routing.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'registry' && (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-white">Central Media Registry (41+ Assets)</h1>
                <p className="text-sm text-slate-400 mt-1">Indexed historical & generated corpus assets. Drag any card directly into EDL Authoring.</p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <input 
                  type="text" 
                  value={registrySearch}
                  onChange={(e) => setRegistrySearch(e.target.value)}
                  placeholder="Search assets..."
                  className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-cyan-500"
                />
                <select 
                  value={registryPillar}
                  onChange={(e) => setRegistryPillar(e.target.value)}
                  className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
                >
                  <option value="">All Pillars</option>
                  <option value="AUDIO">AUDIO</option>
                  <option value="VIDEO_VISUAL">VIDEO_VISUAL</option>
                  <option value="ARCHITECTURE_IP">ARCHITECTURE_IP</option>
                  <option value="TECH_FRAMEWORK">TECH_FRAMEWORK</option>
                </select>
              </div>
            </div>

            {/* Assets Grid with Drag-and-Drop */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {assets.map((asset) => (
                <div 
                  key={asset.asset_id}
                  draggable={true}
                  onDragStart={(e) => {
                    e.dataTransfer.setData('application/json', JSON.stringify(asset));
                  }}
                  className="bg-slate-900/60 border border-slate-800 hover:border-cyan-500/50 rounded-2xl p-5 space-y-3 flex flex-col justify-between cursor-grab active:cursor-grabbing transition-all group"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs mb-2">
                      <span className="font-mono text-cyan-400 font-bold flex items-center gap-1.5">
                        <GripVertical className="w-3.5 h-3.5 text-slate-600 group-hover:text-cyan-400 transition-colors" />
                        {asset.asset_id}
                      </span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-800 text-slate-300">{asset.pillar}</span>
                    </div>
                    <h4 className="text-sm font-semibold text-white">{asset.title}</h4>
                    <p className="text-xs font-mono text-slate-500 mt-1">{asset.uri}</p>
                  </div>

                  <div className="space-y-3 pt-3 border-t border-slate-800/80">
                    <div className="flex flex-wrap gap-1">
                      {asset.tags.map((t: string) => (
                        <span key={t} className="text-[10px] text-slate-400 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                          {t}
                        </span>
                      ))}
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>Rights: {asset.rights_status}</span>
                      {asset.duration_sec && <span>Duration: {asset.duration_sec}s</span>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'ffmpeg' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-white">Python FFmpeg Generator & Execution Plane</h1>
                <p className="text-sm text-slate-400 mt-1">Deterministic filtergraph compilation and hardware-accelerated job telemetry.</p>
              </div>
              <button 
                onClick={fetchJobs}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 border border-slate-800 text-xs font-medium rounded-lg text-slate-300 hover:text-white"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Sync Jobs</span>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Jobs list sidebar */}
              <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 space-y-3">
                <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Render Job Queue</h3>
                <div className="space-y-2">
                  {jobs.map((j) => (
                    <div 
                      key={j.job_id}
                      onClick={() => setSelectedJob(j)}
                      className={`p-3 rounded-xl border cursor-pointer transition-all ${selectedJob?.job_id === j.job_id ? 'bg-cyan-500/10 border-cyan-500/40 text-white' : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'}`}
                    >
                      <div className="flex items-center justify-between text-xs font-mono font-bold text-cyan-400">
                        <span>{j.job_id}</span>
                        <span className={j.status === 'COMPLETED' ? 'text-emerald-400' : 'text-amber-400'}>{j.status}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1">{j.profile?.codec || 'hevc_nvenc'} • {j.profile?.resolution || '3840x2160'}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Job Execution Logs & Filtergraph */}
              <div className="lg:col-span-2 bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-6">
                {selectedJob ? (
                  <>
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-base font-bold text-white font-mono">{selectedJob.job_id}</h3>
                        <p className="text-xs text-slate-400">Created: {selectedJob.created_at}</p>
                      </div>
                      <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        {selectedJob.status}
                      </span>
                    </div>

                    {/* Progress Bar */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span>Rendering DAG Progress</span>
                        <span className="tabular-nums font-mono text-cyan-400">{selectedJob.progress || 100}%</span>
                      </div>
                      <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-800">
                        <div className="bg-gradient-to-r from-cyan-500 to-indigo-600 h-full transition-all duration-500" style={{ width: `${selectedJob.progress || 100}%` }}></div>
                      </div>
                    </div>

                    {/* Terminal Logs */}
                    <div>
                      <div className="text-xs font-semibold text-slate-400 mb-2 flex items-center gap-2">
                        <Terminal className="w-4 h-4 text-cyan-400" />
                        <span>Worker Terminal Telemetry & FFmpeg Filtergraph Logs</span>
                      </div>
                      <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 font-mono text-xs text-cyan-300 space-y-1.5 max-h-64 overflow-y-auto">
                        {selectedJob.logs?.map((log: string, i: number) => (
                          <div key={i}>{log}</div>
                        ))}
                      </div>
                    </div>

                    {selectedJob.output_uri && (
                      <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
                        <div>
                          <div className="text-xs font-semibold text-white">Immutable Master Output</div>
                          <div className="text-xs font-mono text-slate-400">{selectedJob.output_uri}</div>
                        </div>
                        <button className="flex items-center gap-2 px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs rounded-xl transition-all">
                          <Download className="w-4 h-4" />
                          <span>Download Master (HEVC)</span>
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center py-20 text-slate-500 text-xs">
                    <Terminal className="w-10 h-10 mb-2 opacity-40" />
                    <p>Select a render job from the queue to inspect execution telemetry.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'spatial' && (
          <div className="space-y-6">
            <div className="pb-4 border-b border-slate-800">
              <h1 className="text-2xl font-bold tracking-tight text-white">Android XR & 3D Spatial Portal Preview</h1>
              <p className="text-sm text-slate-400 mt-1">Equirectangular 3840x2160 @ 60fps HEVC delivery portal simulation.</p>
            </div>

            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-8 flex flex-col items-center justify-center text-center space-y-6 min-h-[420px] relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-tr from-cyan-500/10 via-indigo-500/5 to-transparent pointer-events-none"></div>
              
              <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-cyan-500 to-indigo-600 flex items-center justify-center shadow-2xl shadow-cyan-500/30 animate-pulse">
                <Box className="w-10 h-10 text-white" />
              </div>

              <div className="max-w-md space-y-2 relative z-10">
                <h3 className="text-xl font-bold text-white">Spatial Portal Stream Active</h3>
                <p className="text-xs text-slate-400">
                  Transmitting low-latency equirectangular stereoscopic feed to Android XR runtime and B2B programmatic distribution nodes.
                </p>
              </div>

              <div className="flex items-center gap-4 relative z-10">
                <button className="px-5 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs rounded-xl transition-all">
                  Launch Spatial Viewer
                </button>
                <button className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs rounded-xl transition-all">
                  Configure Bitrate (120 Mbps)
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
