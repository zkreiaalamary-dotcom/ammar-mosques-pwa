import { useEffect, useState } from 'react';
import { AmmarLogo } from './CategoryIcons';

export function SplashScreen({ onDone }: { onDone: () => void }) {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const t1 = setTimeout(() => setFading(true), 650);
    const t2 = setTimeout(() => onDone(), 980);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [onDone]);

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#151E1A] text-[#FFFCF5] transition-opacity duration-300 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      aria-hidden="true"
    >
      <div className="relative flex flex-col items-center gap-4">
        <div className="animate-pulse">
          <AmmarLogo size={76} showWordmark={false} />
        </div>
        <div className="text-center">
          <h1 className="font-display-ar text-3xl font-bold tracking-wide text-[#FFFCF5]">عمّار</h1>
          <p className="mt-1 text-xs tracking-wider text-[#C2A26B]">
            مساجد السعودية · تجربة تفاعلية ثلاثية الأبعاد
          </p>
        </div>
      </div>
    </div>
  );
}
