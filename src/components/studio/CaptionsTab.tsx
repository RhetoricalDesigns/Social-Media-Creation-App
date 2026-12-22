import React, { useState } from 'react';
import { Check, Copy, Music, RefreshCw } from 'lucide-react';
import { CAPTION_PLATFORMS } from '../../config/formats';
import type { CaptionPlatform, PostKit, ReelScene } from '../../types/reel';

interface CaptionsTabProps {
  captions: Record<CaptionPlatform, string>;
  postKit?: PostKit;
  scenes: ReelScene[];
  onChangeCaption: (platform: CaptionPlatform, text: string) => void;
  onUpdatePostKit: (patch: Partial<PostKit>) => void;
  onRegenerate: () => void;
  onNotify: (msg: string) => void;
}

async function copyText(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
    } catch {
      // ignore
    }
    document.body.removeChild(ta);
  }
}

export const CaptionsTab: React.FC<CaptionsTabProps> = ({
  captions,
  postKit,
  scenes,
  onChangeCaption,
  onUpdatePostKit,
  onRegenerate,
  onNotify,
}) => {
  const [platform, setPlatform] = useState<CaptionPlatform>('instagram');
  const [copiedMode, setCopiedMode] = useState<'caption' | 'tags' | null>(null);

  const meta = CAPTION_PLATFORMS.find((p) => p.id === platform) ?? CAPTION_PLATFORMS[0];
  const currentText = captions[platform] ?? '';
  const hashtagString = (postKit?.hashtags ?? []).join(' ');

  const handleCopyCaption = async () => {
    await copyText(currentText);
    setCopiedMode('caption');
    onNotify(`Copied ${meta.label} post.`);
    setTimeout(() => setCopiedMode(null), 1800);
  };

  const handleCopyTags = async () => {
    if (!hashtagString) return;
    await copyText(hashtagString);
    setCopiedMode('tags');
    onNotify('Copied hashtags.');
    setTimeout(() => setCopiedMode(null), 1800);
  };

  const scenesWithVisuals = scenes.filter((s) => s.visualDirection?.trim());

  return (
    <div className="space-y-5">
      <div className="space-y-4">
        <div
          className="flex flex-wrap items-center gap-2"
          role="tablist"
          aria-label="Post platform"
        >
          {CAPTION_PLATFORMS.map((p) => {
            const active = p.id === platform;
            return (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setPlatform(p.id)}
                className={`px-3.5 py-2 rounded-lg border text-[13px] font-medium transition cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#26262c] border-[#f4f4f5]/50 text-white'
                    : 'bg-[#121215] border-[#26262b] text-[#b4b4bc] hover:text-[#f4f4f5]'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        <textarea
          rows={9}
          value={currentText}
          onChange={(e) => onChangeCaption(platform, e.target.value)}
          aria-label={`${meta.label} caption`}
          className="w-full px-4 py-3.5 rounded-xl bg-[#111114] border border-[#2c2c34] focus:border-[#f4f4f5]/60 focus:outline-none text-[15px] leading-relaxed text-[#f4f4f5] resize-y"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="font-mono text-xs tabular-nums text-[#a1a1aa]">
            {currentText.length} / {meta.maxChars} chars
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRegenerate}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#2a2a32] bg-[#16161a] hover:bg-[#222228] text-[13px] font-medium text-[#e4e4e7] transition cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Rebuild
            </button>

            <button
              type="button"
              onClick={handleCopyCaption}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#f4f4f5] hover:bg-white text-[#0e0e10] text-[13px] font-semibold transition cursor-pointer"
            >
              {copiedMode === 'caption' ? (
                <>
                  <Check className="w-4 h-4" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  Copy Post
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {postKit && (
        <div className="space-y-4 pt-5 border-t border-[#222228]">
          {postKit.hook && (
            <div className="space-y-1">
              <p className="text-[13px] font-semibold text-[#c8c8d0]">
                Opening Hook
              </p>
              <p className="text-[14px] text-[#f4f4f5] leading-relaxed">
                {postKit.hook}
              </p>
            </div>
          )}

          {postKit.hashtags.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="postHashtags"
                  className="text-[13px] font-semibold text-[#c8c8d0]"
                >
                  Hashtags
                </label>
                <button
                  type="button"
                  onClick={handleCopyTags}
                  className="inline-flex items-center gap-1 text-[13px] text-[#d4d4d8] hover:text-white underline underline-offset-2 cursor-pointer"
                >
                  {copiedMode === 'tags' ? 'Copied' : 'Copy Hashtags'}
                </button>
              </div>
              <input
                id="postHashtags"
                type="text"
                value={hashtagString}
                onChange={(e) => {
                  const next = e.target.value
                    .split(/[\s,]+/)
                    .map((t) => t.trim())
                    .filter(Boolean)
                    .map((t) => (t.startsWith('#') ? t : `#${t}`))
                    .slice(0, 15);
                  onUpdatePostKit({ hashtags: next });
                }}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#111114] border border-[#2c2c34] focus:border-[#f4f4f5]/60 focus:outline-none text-[14px] text-[#e4e4e7] transition"
              />
            </div>
          )}

          {(postKit.musicMood || postKit.postingNote) && (
            <div className="rounded-xl bg-[#111114] border border-[#26262d] p-3.5 space-y-2">
              {postKit.musicMood && (
                <div className="flex items-start gap-2 text-[13px] text-[#d4d4d8]">
                  <Music className="w-4 h-4 shrink-0 mt-0.5 text-[#a1a1aa]" />
                  <span>
                    <strong className="font-semibold text-[#f4f4f5]">Audio mood:</strong>{' '}
                    {postKit.musicMood}
                  </span>
                </div>
              )}
              {postKit.postingNote && (
                <p className="text-[13px] text-[#b0b0ba] leading-relaxed">
                  {postKit.postingNote}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {scenesWithVisuals.length > 0 && (
        <div className="space-y-2.5 pt-5 border-t border-[#222228]">
          <p className="text-[13px] font-semibold text-[#c8c8d0]">
            Scene Visual Plan
          </p>
          <ul className="space-y-2">
            {scenes.map((s, idx) =>
              s.visualDirection ? (
                <li
                  key={s.id}
                  className="text-[13px] leading-relaxed text-[#b0b0ba] bg-[#111114] border border-[#24242b] rounded-lg px-3.5 py-2.5"
                >
                  <span className="font-semibold text-[#e4e4e7]">
                    Scene {idx + 1} · {s.name || 'Untitled'}:
                  </span>{' '}
                  {s.visualDirection}
                </li>
              ) : null
            )}
          </ul>
        </div>
      )}
    </div>
  );
};
