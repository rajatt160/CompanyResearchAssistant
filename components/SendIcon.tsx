'use client';

const imgVector = 'https://www.figma.com/api/mcp/asset/f603d710-40fb-48af-9ed6-84284137d680';

export default function SendIcon({ className }: { className?: string }) {
  return (
    <div className={className}>
      <div className="absolute inset-[1.56%_2.2%_1.52%_0.87%]">
        <img src={imgVector} alt="Send" className="block max-w-none size-full" />
      </div>
    </div>
  );
}

