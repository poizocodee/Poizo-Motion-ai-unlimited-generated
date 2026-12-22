import React, { useMemo, useRef } from 'react';
import { Check, Copy, Play, RotateCcw } from 'lucide-react';
import type { RenderMode } from '../types/studio';

interface CodeEditorPanelProps {
  code: string;
  mode: RenderMode;
  onChange: (code: string) => void;
  onModeChange: (mode: RenderMode) => void;
  onRun: () => void;
  onReset: () => void;
}

export const CodeEditorPanel: React.FC<CodeEditorPanelProps> = ({
  code,
  mode,
  onChange,
  onModeChange,
  onRun,
  onReset,
}) => {
  const [copied, setCopied] = React.useState(false);
  const gutterRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const lineCount = useMemo(() => Math.max(1, code.split('\n').length), [code]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleScroll = () => {
    if (gutterRef.current && textareaRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      onRun();
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const next = `${code.slice(0, start)}  ${code.slice(end)}`;
      onChange(next);
      requestAnimationFrame(() => {
        target.selectionStart = start + 2;
        target.selectionEnd = start + 2;
      });
    }
  };

  const contractHint =
    mode === 'threejs'
      ? 'Wajib: createMotionScene({ THREE, RoomEnvironment, canvas, width, height, duration }) → { render(t), dispose() }'
      : mode === 'html'
        ? 'HTML/CSS/JS penuh di iframe sandbox. Ekspor MP4 presisi terbaik di Canvas 2D / Three.js.'
        : 'Wajib: renderFrame(ctx, t, duration, width, height) deterministik tanpa Math.random().';

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-2 px-3 py-2.5 border-b border-[#252A34] shrink-0">
        <div className="flex items-center gap-1 bg-[#0D0F12] p-0.5 rounded-md border border-[#252A34]">
          {(['canvas2d', 'threejs', 'html'] as RenderMode[]).map((m) => (
            <button
              key={m}
              onClick={() => onModeChange(m)}
              className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                mode === m
                  ? 'bg-[#252A34] text-[#F1F5F9]'
                  : 'text-[#94A3B8] hover:text-[#E2E8F0]'
              }`}
            >
              {m === 'canvas2d' ? 'Canvas 2D' : m === 'threejs' ? 'Three.js' : 'HTML'}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={handleCopy}
            title="Salin kode"
            className="p-1.5 rounded text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-[#1E232B] transition-colors"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#34D399]" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={onReset}
            title="Kembalikan preset awal"
            className="p-1.5 rounded text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-[#1E232B] transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onRun}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#252A34] hover:bg-[#313846] text-[#F1F5F9] text-xs font-medium whitespace-nowrap shrink-0 transition-colors"
          >
            <Play className="w-3 h-3 fill-current text-[#E8A838]" />
            Jalankan
          </button>
        </div>
      </div>

      {/* Editor body */}
      <div className="relative flex flex-1 min-h-0 bg-[#0B0D10] overflow-hidden">
        <div
          ref={gutterRef}
          aria-hidden="true"
          className="select-none overflow-hidden py-3 pl-3 pr-2 text-right font-mono-tabular text-[12px] leading-[1.6] text-[#475569] border-r border-[#1C2028] shrink-0 w-11"
        >
          {Array.from({ length: lineCount }, (_, i) => (
            <div key={i}>{i + 1}</div>
          ))}
        </div>
        <textarea
          ref={textareaRef}
          value={code}
          onChange={(e) => onChange(e.target.value)}
          onScroll={handleScroll}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          aria-label="Editor kode motion graphic"
          className="flex-1 min-w-0 resize-none bg-transparent text-[#E2E8F0] font-mono-tabular text-[12px] leading-[1.6] p-3 focus:outline-none overflow-auto whitespace-pre"
        />
      </div>

      {/* Contract hint bar */}
      <div className="px-3 py-2 border-t border-[#252A34] text-[11px] text-[#64748B] shrink-0 leading-snug">
        {contractHint}
      </div>
    </div>
  );
};
