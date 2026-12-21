import { useEffect, useState } from "react";

export function useViewport() {
  const read = () => ({ w: window.innerWidth, h: window.innerHeight });
  const [vp, setVp] = useState(read);
  useEffect(() => {
    const on = () => setVp(read());
    window.addEventListener("resize", on);
    window.addEventListener("orientationchange", on);
    return () => {
      window.removeEventListener("resize", on);
      window.removeEventListener("orientationchange", on);
    };
  }, []);
  const portrait = vp.h > vp.w * 1.05;
  const compact = vp.w < 720 || vp.h < 520;
  return { ...vp, portrait, compact };
}
