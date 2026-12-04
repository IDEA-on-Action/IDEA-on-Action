import { getFdePlatformCopy } from '@/data/products/fde-platform.en';
import { useSiteText } from '@/lib/site-text';

/** 현재 화면 언어의 FDE Platform 소개 문구 */
export function useFdePlatformCopy() {
  const { locale } = useSiteText();
  return getFdePlatformCopy(locale);
}
