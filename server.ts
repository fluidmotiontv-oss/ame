import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { GoogleGenAI } from '@google/genai';

const app = express();
app.use(express.json());

const PORT = 3000;

// Initialize Gemini AI SDK server-side
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || 'dummy_key',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// Central Media Registry initial corpus (41+ historical & generated assets simulation)
interface Asset {
  asset_id: string;
  title: string;
  pillar: 'AUDIO' | 'VIDEO_VISUAL' | 'ARCHITECTURE_IP' | 'TECH_FRAMEWORK';
  uri: string;
  duration_sec: number | null;
  sonic_meta: {
    bpm?: number;
    key?: string;
    stem_type?: string;
    tuning?: string;
  };
  tags: string[];
  rights_status: 'SOVEREIGN_OWNED' | 'LICENSED' | 'EXPERIMENTAL';
  file_size?: string;
}

const INITIAL_ASSETS: Asset[] = [
  { asset_id: "asset_3d_portal_loop_04", title: "3D Spatial Portal Infinite Loop v4", pillar: "VIDEO_VISUAL", uri: "/assets/media/3d_portal_loop_04.mp4", duration_sec: 12.5, sonic_meta: { tuning: "432Hz" }, tags: ["spatial", "portal", "cyber", "3d"], rights_status: "SOVEREIGN_OWNED", file_size: "142 MB" },
  { asset_id: "asset_dubai_brother_stem_drums", title: "Dubai Brother Stem - Percussive Drum Kit", pillar: "AUDIO", uri: "/assets/audio/dubai_brother_drums.wav", duration_sec: 45.0, sonic_meta: { bpm: 128, key: "D minor", stem_type: "drums" }, tags: ["dubai_brother", "drums", "percussion", "club"], rights_status: "SOVEREIGN_OWNED", file_size: "38 MB" },
  { asset_id: "asset_liquid_scales_master", title: "Liquid Scales Harmonic Master Stem", pillar: "AUDIO", uri: "/assets/audio/liquid_scales.wav", duration_sec: 60.0, sonic_meta: { bpm: 110, key: "F major", stem_type: "full" }, tags: ["liquid_scales", "ambient", "harmonic", "soundscape"], rights_status: "SOVEREIGN_OWNED", file_size: "52 MB" },
  { asset_id: "asset_gtr9_hypercar_chase", title: "Grand Theft Repo 9 - Cyber Hypercar Chase", pillar: "VIDEO_VISUAL", uri: "/assets/media/gtr9_chase.mp4", duration_sec: 30.0, sonic_meta: {}, tags: ["grand_theft_repo_9", "hypercar", "action", "neon"], rights_status: "LICENSED", file_size: "210 MB" },
  { asset_id: "asset_future_art_cyber_landscape", title: "Future Art Bioluminescent Cyber Landscape", pillar: "VIDEO_VISUAL", uri: "/assets/media/cyber_landscape.mp4", duration_sec: 20.0, sonic_meta: {}, tags: ["future_art", "landscape", "bioluminescent", "cyan"], rights_status: "SOVEREIGN_OWNED", file_size: "95 MB" },
  { asset_id: "asset_ai_prompt_schema_core", title: "AGY Versioned Prompt YAML Schema v1", pillar: "TECH_FRAMEWORK", uri: "/schemas/prompts/v1/core.yaml", duration_sec: null, sonic_meta: {}, tags: ["schema", "yaml", "agy", "middleware"], rights_status: "SOVEREIGN_OWNED", file_size: "12 KB" },
  { asset_id: "asset_spatial_xr_ui_overlay", title: "Spatial XR Holographic HUD Mesh", pillar: "ARCHITECTURE_IP", uri: "/assets/models/hud_mesh.gltf", duration_sec: null, sonic_meta: {}, tags: ["xr", "spatial", "hud", "architecture"], rights_status: "SOVEREIGN_OWNED", file_size: "18 MB" },
  { asset_id: "asset_dubai_brother_synth_lead", title: "Dubai Brother Lead Synthesizer Stem", pillar: "AUDIO", uri: "/assets/audio/dubai_brother_synth.wav", duration_sec: 45.0, sonic_meta: { bpm: 128, key: "D minor", stem_type: "lead" }, tags: ["dubai_brother", "synth", "lead"], rights_status: "SOVEREIGN_OWNED", file_size: "41 MB" },
];

// In-memory active jobs state
interface Job {
  job_id: string;
  edl_version: string;
  profile: any;
  tracks: any;
  status: 'PENDING' | 'RESOLVING_AGY' | 'COMPILING_FFMPEG' | 'COMPLETED' | 'FAILED';
  progress: number;
  logs: string[];
  output_uri?: string;
  created_at: string;
  duration_elapsed_sec?: number;
}

const jobsStore: Record<string, Job> = {
  "job_20270115_gtr9_001": {
    job_id: "job_20270115_gtr9_001",
    edl_version: "1.0",
    profile: { target: "spatial_portal_preview", resolution: "3840x2160", fps: 60, codec: "hevc_nvenc" },
    tracks: { video: [{ clip_id: "v_01", asset_id: "asset_3d_portal_loop_04" }] },
    status: "COMPLETED",
    progress: 100,
    logs: [
      "[00:00.01] Initializing AME Orchestration Core v1.0",
      "[00:01.20] Parsing ame-edl-v1 validation schema",
      "[00:02.45] Resolving registry assets (asset_3d_portal_loop_04)",
      "[00:03.10] Constructing deterministic ffmpeg filtergraph (hevc_nvenc)",
      "[00:14.80] Encoding complete: 3840x2160 @ 60fps (HEVC hardware acceleration)",
      "[00:15.00] Master output written to /output/masters/job_20270115_gtr9_001/"
    ],
    output_uri: "/output/masters/job_20270115_gtr9_001/master.mp4",
    created_at: new Date(Date.now() - 3600000).toISOString(),
    duration_elapsed_sec: 15.0
  }
};

// REST API Endpoints

// 1. Compile EDL & Dispatch Rendering DAG
app.post('/api/v1/edl/compile', (req, res) => {
  try {
    const payload = req.body;
    if (!payload || !payload.profile || !payload.tracks) {
      return res.status(400).json({ error: "Invalid ame-edl-v1 payload. 'profile' and 'tracks' required." });
    }

    const job_id = payload.job_id || `job_${new Date().toISOString().slice(0,10).replace(/-/g,'')}_${Math.floor(Math.random()*1000).toString().padStart(3,'0')}`;
    
    const newJob: Job = {
      job_id,
      edl_version: payload.edl_version || "1.0",
      profile: payload.profile,
      tracks: payload.tracks,
      status: "PENDING",
      progress: 0,
      logs: [`[00:00.00] Received EDL payload for job ${job_id}. Dispatched rendering DAG.`],
      created_at: new Date().toISOString()
    };

    jobsStore[job_id] = newJob;

    // Simulate non-blocking async rendering DAG execution
    setTimeout(() => {
      if (jobsStore[job_id]) {
        jobsStore[job_id].status = "RESOLVING_AGY";
        jobsStore[job_id].progress = 25;
        jobsStore[job_id].logs.push(`[00:02.10] Resolving AGY generation nodes & SHA-256 prompt caches.`);
      }
    }, 1500);

    setTimeout(() => {
      if (jobsStore[job_id]) {
        jobsStore[job_id].status = "COMPILING_FFMPEG";
        jobsStore[job_id].progress = 60;
        jobsStore[job_id].logs.push(`[00:05.40] Constructing hardware-accelerated FFmpeg filtergraph (${payload.profile.codec || 'hevc_nvenc'}).`);
      }
    }, 3500);

    setTimeout(() => {
      if (jobsStore[job_id]) {
        jobsStore[job_id].status = "COMPLETED";
        jobsStore[job_id].progress = 100;
        jobsStore[job_id].output_uri = `/output/masters/${job_id}/master.mp4`;
        jobsStore[job_id].duration_elapsed_sec = 12.8;
        jobsStore[job_id].logs.push(`[00:12.80] Master rendered successfully. Saved to /output/masters/${job_id}/ with resolved_edl.json.`);
      }
    }, 6000);

    res.json({
      status: "dispatched",
      job_id,
      message: "EDL validated successfully and rendering DAG dispatched.",
      estimated_duration_sec: 15.0
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Internal Server Error" });
  }
});

// 2. Desktop AGY Prompt Middleware Resolution
app.post('/api/v1/agy/resolve', async (req, res) => {
  try {
    const { prompt_template, variables, model_provider } = req.body;
    
    // Create SHA-256 hash for deterministic caching
    const normalizedPayload = JSON.stringify({ prompt_template, variables });
    const cache_hash = crypto.createHash('sha256').update(normalizedPayload).digest('hex');

    // Check if AI generation is requested or fallback to mock template
    let generatedContent = `Resolved prompt from template [${prompt_template || 'default'}] with vars: ${JSON.stringify(variables || {})}`;
    
    if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY') {
      try {
        const aiResponse = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `Generate a detailed creative prompt expansion for media generation based on template: ${prompt_template} and variables: ${JSON.stringify(variables)}`,
          config: {
            systemInstruction: "You are the Autonomous Media Engine Desktop AGY Prompt Middleware. Return an optimized prompt payload for cinematic video or audio stem synthesis."
          }
        });
        if (aiResponse.text) {
          generatedContent = aiResponse.text;
        }
      } catch (aiErr) {
        console.error("AGY Gemini Resolution error:", aiErr);
      }
    }

    res.json({
      status: "resolved",
      cache_hash,
      model_provider: model_provider || "local_comfyui_ollama_fallback",
      resolved_prompt: generatedContent,
      asset_uri: `/assets/generated/${cache_hash.slice(0, 12)}.mp4`,
      timestamp: new Date().toISOString()
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Central Media Registry Asset Query
app.get('/api/v1/registry/assets', (req, res) => {
  const { pillar, tag, search } = req.query;
  let results = [...INITIAL_ASSETS];

  if (pillar) {
    results = results.filter(a => a.pillar === pillar);
  }
  if (tag) {
    results = results.filter(a => a.tags.includes(String(tag)));
  }
  if (search) {
    const q = String(search).toLowerCase();
    results = results.filter(a => a.title.toLowerCase().includes(q) || a.asset_id.toLowerCase().includes(q));
  }

  res.json({
    total: results.length,
    assets: results
  });
});

// 4. Job Status Endpoint
app.get('/api/v1/jobs/:job_id/status', (req, res) => {
  const { job_id } = req.params;
  const job = jobsStore[job_id];
  if (!job) {
    return res.status(404).json({ error: `Job ${job_id} not found.` });
  }
  res.json(job);
});

// 5. AI Prompt Generator for EDL
app.post('/api/v1/ai/generate-prompt', async (req, res) => {
  try {
    const { brief } = req.body;
    if (!brief) {
      return res.status(400).json({ error: "Creative brief required." });
    }

    let responseText = "Cinematic cyberpunk hypercar chase sequence with bioluminescent neon lighting and deep beat-matched percussive drums.";

    if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY') {
      const aiResponse = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Based on this creative brief: "${brief}", generate a structured EDL JSON configuration fragment containing video prompt templates, variables, and audio stem IDs.`,
        config: {
          systemInstruction: "You are an expert AI media producer for FluidMotionTV AME. Return clean JSON or narrative prompt guidance.",
          responseMimeType: "application/json"
        }
      });
      if (aiResponse.text) {
        responseText = aiResponse.text;
      }
    }

    res.json({ result: responseText });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Get all recent jobs
app.get('/api/v1/jobs', (req, res) => {
  res.json({ jobs: Object.values(jobsStore) });
});

// Vite middleware integration for development
if (process.env.NODE_ENV !== 'production') {
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });
  app.use(vite.middlewares);
} else {
  const distPath = path.resolve(__dirname, 'dist');
  app.use(express.static(distPath));
  app.get('*', (req, res) => {
    res.sendFile(path.resolve(distPath, 'index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`FluidMotionTV AME Orchestration Core running on http://0.0.0.0:${PORT}`);
});
