import { AdminShell } from '@/components/layout/AdminShell';
import { FamilyTreeExplorer } from '@/components/family-tree/FamilyTreeExplorer';
import { useLanguage } from '@/hooks/use-language';

interface AdminFamilyTreeViewProps {
  currentPath: string;
}

export function AdminFamilyTreeView({ currentPath }: AdminFamilyTreeViewProps) {
  const { t } = useLanguage();

  return (
    <AdminShell currentPath={currentPath}>
      <div className="space-y-4">
        <header>
          <h1 className="text-2xl font-bold text-brand-primary">{t.admin.tree.title}</h1>
          <p className="mt-1 text-sm text-brand-muted">{t.admin.tree.subtitle}</p>
        </header>

        <div className="rounded-lg border border-brand-border bg-brand-surface">
          <FamilyTreeExplorer />
        </div>
      </div>
    </AdminShell>
  );
}
