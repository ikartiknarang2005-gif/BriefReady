import fs from "fs";
import path from "path";
import { BriefReadyDB, Project } from "@/lib/types";
import { createSampleEcommerceProject } from "@/lib/sample-data";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "briefready-db.json");

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function getInitialDB(): BriefReadyDB {
  const sample = createSampleEcommerceProject();
  return {
    workspaceName: "BriefReady Workspace",
    projects: [sample],
    activeProjectId: sample.id,
  };
}

export function readDB(): BriefReadyDB {
  ensureDataDir();
  if (!fs.existsSync(DB_PATH)) {
    const initial = getInitialDB();
    writeDB(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, "utf-8");
    const parsed = JSON.parse(raw) as BriefReadyDB;
    if (!parsed || !Array.isArray(parsed.projects)) {
      const initial = getInitialDB();
      writeDB(initial);
      return initial;
    }
    return parsed;
  } catch {
    const initial = getInitialDB();
    writeDB(initial);
    return initial;
  }
}

export function writeDB(db: BriefReadyDB): void {
  ensureDataDir();
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), "utf-8");
  fs.renameSync(tmpPath, DB_PATH);
}

export function listProjects(): { projects: Project[]; activeProjectId: string | null; workspaceName: string } {
  const db = readDB();
  return {
    projects: db.projects,
    activeProjectId: db.activeProjectId ?? db.projects[0]?.id ?? null,
    workspaceName: db.workspaceName,
  };
}

export function getProjectById(id: string): Project | null {
  const db = readDB();
  return db.projects.find((p) => p.id === id) ?? null;
}

export function saveProject(project: Project, setActive = false): Project {
  const db = readDB();
  const idx = db.projects.findIndex((p) => p.id === project.id);
  const updated: Project = {
    ...project,
    updatedAt: new Date().toISOString(),
  };
  if (idx >= 0) {
    db.projects[idx] = updated;
  } else {
    db.projects.unshift(updated);
  }
  if (setActive || !db.activeProjectId) {
    db.activeProjectId = updated.id;
  }
  writeDB(db);
  return updated;
}

export function deleteProjectById(id: string): boolean {
  const db = readDB();
  const next = db.projects.filter((p) => p.id !== id);
  if (next.length === db.projects.length) return false;
  db.projects = next;
  if (db.activeProjectId === id) {
    db.activeProjectId = next[0]?.id ?? null;
  }
  writeDB(db);
  return true;
}

export function setActiveProject(id: string): Project | null {
  const db = readDB();
  const found = db.projects.find((p) => p.id === id);
  if (!found) return null;
  db.activeProjectId = id;
  writeDB(db);
  return found;
}

export function updateWorkspaceName(name: string): BriefReadyDB {
  const db = readDB();
  db.workspaceName = name.trim() || "BriefReady Workspace";
  writeDB(db);
  return db;
}

export function resetToSampleData(): BriefReadyDB {
  const initial = getInitialDB();
  writeDB(initial);
  return initial;
}
