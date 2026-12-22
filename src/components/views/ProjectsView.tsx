import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FolderOpen,
  Package,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { DEMO_PACK_MANIFEST } from '../../config/presets';
import type { ImportReport } from '../../hooks/useReelProject';
import type { ReelProject } from '../../types/reel';

interface ProjectsViewProps {
  currentProject: ReelProject;
  savedProjects: ReelProject[];
  importReport: ImportReport | null;
  onDismissReport: () => void;
  onSaveSnapshot: (name?: string) => void;
  onLoadProject: (project: ReelProject) => void;
  onDeleteProject: (id: string) => void;
  onLoadDemoPack: (packId: string) => void;
  onLoadSampleJson: () => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
}

export const ProjectsView: React.FC<ProjectsViewProps> = ({
  currentProject,
  savedProjects,
  importReport,
  onDismissReport,
  onSaveSnapshot,
  onLoadProject,
  onDeleteProject,
  onLoadDemoPack,
  onLoadSampleJson,
  onExportJson,
  onImportJson,
}) => {
  const [nameInput, setNameInput] = useState(currentProject.title);
  const fileRef = useRef<HTMLInputElement | null>(null);

  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#222228]">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#f4f4f5]">
            Projects
          </h1>
          <p className="text-[15px] text-[#b0b0ba] mt-1">
            Save reusable snapshots locally, load demo starter packs, or validate &amp; import JSON project files.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onImportJson(f);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#2c2c35] bg-[#16161a] hover:bg-[#222228] text-[13px] font-medium text-[#e4e4e7] transition cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            Import JSON
          </button>
          <button
            type="button"
            onClick={onExportJson}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#2c2c35] bg-[#16161a] hover:bg-[#222228] text-[13px] font-medium text-[#e4e4e7] transition cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export JSON
          </button>
        </div>
      </div>

      {/* JSON Validation Report Banner */}
      {importReport && (
        <div
          role={importReport.ok ? 'status' : 'alert'}
          className={`rounded-xl border px-4 py-3.5 flex items-start gap-3 ${
            importReport.ok
              ? 'border-[#33483b] bg-[#121a15] text-[#cde8d5]'
              : 'border-[#5a2c2f] bg-[#211314] text-[#f5b4b4]'
          }`}
        >
          {importReport.ok ? (
            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          )}
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-sm font-semibold">{importReport.title}</p>
            {importReport.details.length > 0 && (
              <ul className="text-[13px] opacity-95 list-disc pl-4 space-y-0.5">
                {importReport.details.map((d, i) => (
                  <li key={i}>{d}</li>
                ))}
              </ul>
            )}
          </div>
          <button
            type="button"
            onClick={onDismissReport}
            aria-label="Dismiss validation notice"
            className="p-1 opacity-75 hover:opacity-100 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Save current project row */}
      <div className="bg-[#151518] border border-[#24242b] rounded-xl p-5 flex flex-col sm:flex-row sm:items-end gap-3">
        <div className="flex-1 min-w-0">
          <label
            htmlFor="snapshotName"
            className="block text-[13px] font-medium text-[#c8c8d0] mb-1.5"
          >
            Save current workspace as snapshot
          </label>
          <input
            id="snapshotName"
            type="text"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            placeholder="Campaign or template name"
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#111114] border border-[#2c2c34] focus:border-[#f4f4f5]/60 focus:outline-none text-[15px] text-[#f4f4f5]"
          />
        </div>
        <button
          type="button"
          onClick={() => onSaveSnapshot(nameInput.trim() || currentProject.title)}
          className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#f4f4f5] hover:bg-white text-[#0e0e10] text-sm font-semibold transition cursor-pointer whitespace-nowrap"
        >
          <Save className="w-4 h-4" />
          Save Snapshot
        </button>
      </div>

      {/* Demo / Starter Pack Loader */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[#f4f4f5]">
            Demo &amp; Starter Packs
          </h2>
          <button
            type="button"
            onClick={onLoadSampleJson}
            className="text-[13px] text-[#e4e4e7] hover:text-white underline-offset-2 hover:underline cursor-pointer"
          >
            Load Sample JSON Preset
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {DEMO_PACK_MANIFEST.map((pack) => (
            <div
              key={pack.id}
              className="bg-[#151518] border border-[#24242b] rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#f4f4f5]">
                  <Package className="w-4 h-4 text-[#b4b4bc]" />
                  {pack.name}
                </div>
                <p className="text-sm text-[#b0b0ba] leading-relaxed">
                  {pack.description}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onLoadDemoPack(pack.id)}
                className="self-start px-3.5 py-2 rounded-lg border border-[#2c2c35] bg-[#1c1c21] hover:bg-[#25252c] text-[13px] font-medium text-[#e4e4e7] transition cursor-pointer"
              >
                Add Pack to Library
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Saved Library */}
      <div className="space-y-3">
        <h2 className="text-base font-semibold text-[#f4f4f5]">
          Saved Library
        </h2>
        {savedProjects.length === 0 ? (
          <div className="py-12 text-center border border-dashed border-[#2a2a32] rounded-xl bg-[#121215]">
            <p className="text-[15px] font-medium text-[#e4e4e7]">No saved snapshots yet</p>
            <p className="text-sm text-[#a1a1aa] mt-1">
              Save your active setup above or load a Demo Starter Pack to populate your library.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#222228] border border-[#24242b] rounded-xl bg-[#151518] overflow-hidden">
            {savedProjects.map((proj) => {
              const totalSec = proj.scenes.reduce((s, sc) => s + sc.duration, 0);
              const dateStr = new Date(proj.updatedAt).toLocaleDateString(undefined, {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
              });
              return (
                <div
                  key={proj.id}
                  className="px-5 py-4 flex flex-wrap items-center justify-between gap-4 hover:bg-[#19191d] transition"
                >
                  <div className="min-w-0 flex-1">
                    <h3 className="text-[15px] font-semibold text-[#f4f4f5] truncate">
                      {proj.title}
                    </h3>
                    <p className="text-xs text-[#a1a1aa] font-mono tabular-nums mt-0.5">
                      {proj.ratio} · {proj.scenes.length} scenes · {totalSec.toFixed(1)}s · Saved {dateStr}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onLoadProject(proj)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#24242a] hover:bg-[#f4f4f5] text-[#f4f4f5] hover:text-[#0e0e10] text-[13px] font-medium transition cursor-pointer"
                    >
                      <FolderOpen className="w-4 h-4" />
                      Open
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteProject(proj.id)}
                      aria-label={`Delete ${proj.title}`}
                      className="p-2 rounded-lg text-[#a1a1aa] hover:text-[#f59d9d] hover:bg-[#2a191b] transition cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
