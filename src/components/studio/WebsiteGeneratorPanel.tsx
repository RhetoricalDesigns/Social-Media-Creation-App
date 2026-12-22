import React, { useEffect, useState } from 'react';
import { ArrowRight, ExternalLink, Globe, Loader2, Music } from 'lucide-react';
import { TONE_OPTIONS } from '../../config/formats';
import type {
  AspectRatioKey,
  BriefTone,
  GeneratedWebsiteResult,
  PostKit,
  WebsiteContextMeta,
} from '../../types/reel';
import { SegmentedControl } from '../ui/SegmentedControl';

interface WebsiteGeneratorPanelProps {
  currentRatio: AspectRatioKey;
  sceneCount: number;
  sourceContext?: WebsiteContextMeta;
  postKit?: PostKit;
  onApplyResult: (result: GeneratedWebsiteResult) => void;
  onOpenPostTab: () => void;
  onOpenContentTab: () => void;
  onNotify: (msg: string) => void;
}

const inputClass =
  'w-full px-3.5 py-2.5 rounded-lg bg-[#111114] border border-[#2c2c34] focus:border-[#f4f4f5]/60 focus:outline-none text-[15px] text-[#f4f4f5] placeholder-[#82828e] transition';

const SCENE_COUNT_OPTIONS = [
  { id: '3', label: '3 Scenes' },
  { id: '4', label: '4 Scenes' },
  { id: '5', label: '5 Scenes' },
];

const RATIO_OPTIONS = [
  { id: 'auto', label: 'Auto' },
  { id: '9:16', label: '9:16' },
  { id: '4:5', label: '4:5' },
  { id: '1:1', label: '1:1' },
  { id: '16:9', label: '16:9' },
];

function isSafeLink(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const WebsiteGeneratorPanel: React.FC<WebsiteGeneratorPanelProps> = ({
  currentRatio,
  sceneCount: activeSceneCount,
  sourceContext,
  postKit,
  onApplyResult,
  onOpenPostTab,
  onOpenContentTab,
  onNotify,
}) => {
  const [websiteUrl, setWebsiteUrl] = useState(sourceContext?.websiteUrl ?? '');
  const [direction, setDirection] = useState(sourceContext?.direction ?? '');
  const [sceneCount, setSceneCount] = useState('4');
  const [ratioPreference, setRatioPreference] = useState('auto');
  const [tone, setTone] = useState<BriefTone>('editorial');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (sourceContext?.websiteUrl && !websiteUrl) {
      setWebsiteUrl(sourceContext.websiteUrl);
    }
    if (sourceContext?.direction && !direction) {
      setDirection(sourceContext.direction);
    }
  }, [sourceContext?.websiteUrl, sourceContext?.direction]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedUrl = websiteUrl.trim();
    const trimmedDirection = direction.trim();
    if (!trimmedUrl && !trimmedDirection) {
      setErrorMsg('Enter a website URL, a post prompt, or both to generate your post.');
      return;
    }

    setErrorMsg(null);
    setIsLoading(true);
    try {
      const response = await fetch('/api/generate-from-website', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          websiteUrl: trimmedUrl,
          direction: trimmedDirection,
          sceneCount: Number(sceneCount) || 4,
          tone,
          ratioPreference,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as
        | GeneratedWebsiteResult
        | { error?: string };

      if (!response.ok) {
        const message =
          (payload as { error?: string }).error ||
          'Could not generate the post right now. Please try again.';
        setErrorMsg(message);
        onNotify(message);
        return;
      }

      const result = payload as GeneratedWebsiteResult;
      if (!Array.isArray(result.scenes) || result.scenes.length === 0) {
        setErrorMsg('No scenes were returned. Try adding more detail to your prompt.');
        return;
      }

      onApplyResult(result);
    } catch {
      const fallback =
        'Unable to reach the generator right now. Please check your connection and try again.';
      setErrorMsg(fallback);
      onNotify(fallback);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <form onSubmit={handleGenerate} className="space-y-4">
        <div className="flex items-start gap-2.5">
          <Globe className="w-5 h-5 text-[#e4e4e7] shrink-0 mt-0.5" />
          <div>
            <h3 className="text-[15px] font-semibold text-[#f4f4f5]">
              Generate Full Post from Website &amp; Prompt
            </h3>
            <p className="text-[13px] text-[#a1a1aa] mt-1 leading-relaxed">
              Provide the website URL and describe what you want the post to achieve. We’ll build the entire post—brand colors, format, typography, scenes, pacing, motion, visual cues, captions, hashtags, and audio mood.
            </p>
          </div>
        </div>

        <div className="space-y-3.5">
          <div>
            <label
              htmlFor="websiteContextUrl"
              className="block text-[13px] font-medium text-[#c8c8d0] mb-1.5"
            >
              Website URL
            </label>
            <input
              id="websiteContextUrl"
              type="text"
              inputMode="url"
              autoComplete="url"
              value={websiteUrl}
              onChange={(e) => {
                setWebsiteUrl(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder="https://yourcompany.com"
              disabled={isLoading}
              className={inputClass}
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label
                htmlFor="companyDirection"
                className="text-[13px] font-medium text-[#c8c8d0]"
              >
                Post Prompt &amp; Company Direction
              </label>
              <span className="font-mono text-xs tabular-nums text-[#a1a1aa]">
                {direction.length}/1500
              </span>
            </div>
            <textarea
              id="companyDirection"
              rows={4}
              maxLength={1500}
              value={direction}
              onChange={(e) => {
                setDirection(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder="Describe the post and what the company is going for — e.g. Promote our new autumn menu on Instagram Reels, highlight locally sourced ingredients, aim for warm editorial pacing, and drive weekend table bookings."
              disabled={isLoading}
              className={`${inputClass} resize-y min-h-[104px] leading-relaxed`}
            />
          </div>

          <SegmentedControl
            label="Format"
            value={ratioPreference}
            onChange={setRatioPreference}
            options={RATIO_OPTIONS}
            columns={5}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <SegmentedControl
              label="Scenes"
              value={sceneCount}
              onChange={setSceneCount}
              options={SCENE_COUNT_OPTIONS}
              columns={3}
            />
            <SegmentedControl<BriefTone>
              label="Tone"
              value={tone}
              onChange={setTone}
              options={TONE_OPTIONS}
              columns={3}
            />
          </div>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-lg bg-[#2a1819] border border-[#542c2e] px-3.5 py-2.5 text-[13px] text-[#f5b4b4] leading-relaxed"
          >
            {errorMsg}
          </div>
        )}

        <button
          type="submit"
          disabled={isLoading}
          className="w-full py-3 px-4 rounded-lg bg-[#f4f4f5] hover:bg-white disabled:opacity-60 disabled:cursor-not-allowed text-[#0e0e10] text-sm font-semibold flex items-center justify-center gap-2 transition cursor-pointer"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Building Complete Post...
            </>
          ) : (
            <>
              <Globe className="w-4 h-4" />
              {sourceContext ? 'Regenerate Whole Post' : 'Generate Whole Post'}
            </>
          )}
        </button>

        <p className="text-[13px] text-[#a1a1aa] leading-relaxed">
          Uploaded scene photos and your custom logo are preserved when regenerating.
        </p>
      </form>

      {sourceContext && !isLoading && (
        <div className="rounded-xl bg-[#111114] border border-[#26262d] p-4 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-[#f4f4f5]">
              Generated Post Overview
            </p>
            <span className="font-mono text-xs text-[#b0b0ba]">
              {activeSceneCount} scenes · {currentRatio}
            </span>
          </div>

          <p className="text-[13px] text-[#c8c8d0] leading-relaxed">
            {sourceContext.summary}
          </p>

          {sourceContext.theme && (
            <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
              <span className="flex items-center gap-1.5">
                {[
                  sourceContext.theme.backdropColorA,
                  sourceContext.theme.backdropColorB,
                  sourceContext.theme.accentColor,
                  sourceContext.theme.textColor,
                ].map((hex, i) => (
                  <span
                    key={`${hex}-${i}`}
                    title={hex}
                    className="w-5 h-5 rounded-md border border-white/15 shrink-0"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </span>
              <span className="text-[13px] text-[#b0b0ba]">
                {sourceContext.theme.name}
              </span>
            </div>
          )}

          {postKit?.musicMood && (
            <div className="flex items-start gap-2 text-[13px] text-[#b0b0ba]">
              <Music className="w-4 h-4 shrink-0 mt-0.5 text-[#a1a1aa]" />
              <span>Audio mood: {postKit.musicMood}</span>
            </div>
          )}

          {sourceContext.sources.length > 0 && (
            <div className="flex flex-wrap gap-x-4 gap-y-1.5">
              {sourceContext.sources
                .filter((s) => isSafeLink(s.url))
                .map((src) => (
                  <a
                    key={src.url}
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[13px] text-[#d4d4d8] hover:text-white underline underline-offset-2"
                  >
                    <span className="truncate max-w-[240px]">
                      {src.title || src.url.replace(/^https?:\/\//i, '')}
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>
                ))}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#222228]">
            <button
              type="button"
              onClick={onOpenContentTab}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#2c2c35] bg-[#1a1a1f] hover:bg-[#24242b] text-[13px] font-medium text-[#e4e4e7] transition cursor-pointer"
            >
              Refine Scenes
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onOpenPostTab}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#2c2c35] bg-[#1a1a1f] hover:bg-[#24242b] text-[13px] font-medium text-[#e4e4e7] transition cursor-pointer"
            >
              Review Post &amp; Hashtags
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
