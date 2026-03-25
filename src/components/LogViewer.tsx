import { useRef, useEffect } from 'react';

interface LogViewerProps {
  logs: string;
}

export default function LogViewer({ logs }: LogViewerProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  const formatLog = (line: string) => {
    if (line.includes('successful') || line.includes('ready') || line.includes('Completed')) {
      return <span className="text-emerald-400 font-bold">{line}</span>;
    }
    if (line.includes('failed') || line.includes('error') || line.includes('Error:')) {
      return <span className="text-red-400 font-bold">{line}</span>;
    }
    if (line.includes('[Cloud Build]') || line.includes('[Cloud Storage]')) {
      return <span className="text-indigo-400 font-bold">{line}</span>;
    }
    if (line.includes('[Android Build]') || line.includes('[iOS Build]') || line.includes('[PWA Builder]')) {
      return <span className="text-sky-400 font-bold">{line}</span>;
    }
    if (line.includes('[Gradle]') || line.includes('[Xcode]') || line.includes('[Fastlane]')) {
      return <span className="text-amber-400 font-bold">{line}</span>;
    }
    if (line.includes('Initializing') || line.includes('Fetching') || line.includes('Provisioning')) {
      return <span className="text-slate-400 italic">{line}</span>;
    }
    return <span className="text-slate-300">{line}</span>;
  };

  return (
    <div className="bg-slate-900 rounded-2xl p-6 font-mono text-xs leading-relaxed border border-slate-800 shadow-inner">
      <div 
        ref={scrollRef}
        className="h-64 overflow-y-auto space-y-1.5 custom-scrollbar"
      >
        {logs.split('\n').map((line, i) => (
          <div key={i} className="flex gap-4">
            <span className="text-slate-600 select-none w-8 text-right">{i + 1}</span>
            <div className="flex-grow">
              {formatLog(line)}
            </div>
          </div>
        ))}
        {logs === '' && <p className="text-slate-600 italic">Waiting for build logs...</p>}
      </div>
    </div>
  );
}
