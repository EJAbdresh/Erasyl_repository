import { useState } from 'react';
import { Check, Copy, Terminal } from 'lucide-react';

interface SqlCommandBoxProps {
  title?: string;
  sql: string;
  onOpenInEditor?: (sql: string) => void;
}

export function SqlCommandBox({
  title = 'Генерацияланған SQL командасы',
  sql,
  onOpenInEditor,
}: SqlCommandBoxProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(sql);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="bg-[#0C1019] border border-[#1F293D] rounded-lg overflow-hidden">
      <div className="flex items-center justify-between gap-4 px-4 py-2.5 border-b border-[#1F293D] bg-[#111622]">
        <span className="text-xs font-medium text-[#9BA7BC]">{title}</span>
        <div className="flex items-center gap-2 shrink-0">
          {onOpenInEditor && (
            <button
              type="button"
              onClick={() => onOpenInEditor(sql)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#9BA7BC] hover:text-[#EEF2F7] bg-[#161D2C] hover:bg-[#1E273B] border border-[#26324B] rounded transition-colors whitespace-nowrap shrink-0"
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>SQL редакторында ашу</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-emerald-300 hover:text-emerald-200 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 rounded transition-colors whitespace-nowrap shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Көшірілді' : 'Көшіру'}</span>
          </button>
        </div>
      </div>
      <pre className="p-4 text-xs font-mono text-emerald-300 overflow-x-auto leading-relaxed whitespace-pre-wrap break-all">
        {sql}
      </pre>
    </div>
  );
}
