import { CATEGORY_META } from '@/lib/utils';
import type { Category } from '@/lib/types';

export default function CategoryBadge({ category }: { category: Category }) {
  const meta = CATEGORY_META[category];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${meta.bg} ${meta.text}`}
    >
      <span>{meta.icon}</span>
      {category}
    </span>
  );
}
