'use client';

interface ResearchStatusProps {
  status: string;
  tool?: string;
}

export default function ResearchStatus({ status, tool }: ResearchStatusProps) {
  return (
    <div className="bg-[rgba(255,255,255,0.5)] border border-white rounded-[8px] px-[10px] py-[10px]">
      <div className="flex items-center gap-2">
        <div className="animate-spin rounded-full h-4 w-4 border-2 border-[#160211] border-t-transparent"></div>
        <span className="text-[14px] text-[#160211]">{status}</span>
        {tool && (
          <span className="text-[11px] text-[rgba(0,0,0,0.6)] bg-white px-2 py-1 rounded">
            {tool}
          </span>
        )}
      </div>
    </div>
  );
}

