import * as React from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  GitFork,
  Image as ImageIcon,
} from 'lucide-react';
import { PUBLIC_ROUTES } from '@/constants/routes';
import {
  formatGenerationHeader,
  formatLocaleNumber,
  useLanguage,
} from '@/hooks/use-language';
import { listApprovedPersons } from '@/services/persons.service';
import {
  buildAncestryPath,
  buildChildrenMap,
  buildPersonMap,
  countDescendants,
  getApprovedPhotoSrc,
  getPersonInitials,
  getPublicDisplayName,
} from '@/lib/genealogy/person-helpers';
import type { PublicPerson } from '@/types/genealogy';

interface MemberProfileViewProps {
  memberId: string;
}

function DescendantBranchList({
  member,
  childrenMap,
  depth = 0,
}: {
  member: PublicPerson;
  childrenMap: Map<string, PublicPerson[]>;
  depth?: number;
}) {
  const { language } = useLanguage();
  const children = childrenMap.get(member.id) ?? [];
  const [expanded, setExpanded] = React.useState(depth < 1);

  if (children.length === 0) {
    return null;
  }

  return (
    <div className={depth > 0 ? 'ml-4 border-l border-brand-border pl-4' : ''}>
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="flex items-center gap-1.5 py-1.5 text-xs font-medium text-brand-primary hover:text-brand-accent"
      >
        {expanded ? (
          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        <span>
          {getPublicDisplayName(member, language)} (
          {formatLocaleNumber(children.length, language)})
        </span>
      </button>

      {expanded && (
        <ul className="mt-1 space-y-1.5">
          {children.map((child) => {
            const grandChildren = childrenMap.get(child.id) ?? [];
            return (
              <li key={child.id}>
                <div className="flex items-center justify-between rounded-md border border-brand-border bg-brand-bg px-3 py-2">
                  <a
                    href={PUBLIC_ROUTES.familyMember(child.id)}
                    className="text-sm font-medium text-brand-primary hover:text-brand-accent"
                  >
                    {getPublicDisplayName(child, language)}
                  </a>
                  <span className="text-xs text-brand-muted">
                    {formatGenerationHeader(child.generation_number, language)}
                  </span>
                </div>
                {grandChildren.length > 0 && (
                  <DescendantBranchList
                    member={child}
                    childrenMap={childrenMap}
                    depth={depth + 1}
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function MemberProfileView({ memberId: propMemberId }: MemberProfileViewProps) {
  const { language, t } = useLanguage();
  const [resolvedId, setResolvedId] = React.useState(propMemberId);
  const [persons, setPersons] = React.useState<PublicPerson[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    if (!propMemberId && typeof window !== 'undefined') {
      const q = new URLSearchParams(window.location.search).get('id') ?? '';
      setResolvedId(q);
    }
  }, [propMemberId]);

  React.useEffect(() => {
    let mounted = true;
    setLoading(true);
    listApprovedPersons()
      .then((list) => {
        if (!mounted) return;
        setPersons(list);
        setLoading(false);
      })
      .catch(() => {
        if (!mounted) return;
        setPersons([]);
        setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const personMap = React.useMemo(() => buildPersonMap(persons), [persons]);
  const childrenMap = React.useMemo(() => buildChildrenMap(persons), [persons]);

  const member = resolvedId ? personMap.get(resolvedId) ?? null : null;

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="skeleton-shimmer h-6 w-36 rounded" />
        <div className="skeleton-shimmer mt-6 h-56 w-full rounded-lg" />
      </div>
    );
  }

  if (!member) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
        <a
          href={PUBLIC_ROUTES.familyTree}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-primary hover:text-brand-accent"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t.member.backToTree}
        </a>
        <div className="mt-6 rounded-lg border border-brand-border bg-brand-surface p-8 text-center">
          <p className="text-base font-medium text-brand-primary">{t.tree.noMatches}</p>
        </div>
      </div>
    );
  }

  const parent = member.parent_id ? personMap.get(member.parent_id) ?? null : null;
  const children = childrenMap.get(member.id) ?? [];
  const totalDescendants = countDescendants(member.id, childrenMap);
  const ancestryPath = buildAncestryPath(member.id, personMap);

  const displayName = getPublicDisplayName(member, language);
  const initials = getPersonInitials(displayName);
  const photoSrc = getApprovedPhotoSrc(member);
  const bio =
    language === 'ne' && member.biography_summary_ne
      ? member.biography_summary_ne
      : member.biography_summary;

  return (
    <article className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <a
          href={`${PUBLIC_ROUTES.familyTree}?focus=${encodeURIComponent(member.id)}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-primary hover:text-brand-accent"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t.member.backToTree}
        </a>

        <span className="rounded-sm border border-brand-border bg-brand-surface px-2.5 py-1 text-xs font-medium text-brand-primary">
          {formatGenerationHeader(member.generation_number, language)}
        </span>
      </div>

      {/* Header Card */}
      <header className="mt-6 rounded-lg border border-brand-border bg-brand-surface p-6 sm:p-8">
        <div className="grid items-start gap-6 sm:grid-cols-12">
          <div className="sm:col-span-4">
            <div className="aspect-4/5 w-full overflow-hidden rounded-lg border border-brand-border bg-brand-bg">
              {photoSrc ? (
                <img
                  src={photoSrc}
                  alt={displayName}
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center">
                  <span className="font-editorial text-4xl font-semibold text-brand-primary">
                    {initials}
                  </span>
                  <span className="mt-2 inline-flex items-center gap-1 text-xs text-brand-muted">
                    <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    {t.member.photoPlaceholder}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-4 sm:col-span-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-brand-accent">
                {t.member.profileEyebrow}
              </p>
              <h1 className="font-editorial mt-1.5 text-3xl font-semibold text-brand-primary sm:text-4xl">
                {displayName}
              </h1>
              {language === 'en' && member.full_name_ne && (
                <p className="mt-1 text-base text-brand-muted">{member.full_name_ne}</p>
              )}
              {language === 'ne' && (
                <p className="mt-1 text-sm text-brand-muted">{member.full_name}</p>
              )}
            </div>

            {bio && (
              <p className="text-sm leading-relaxed text-brand-text sm:text-base">{bio}</p>
            )}

            <dl className="grid gap-3 border-t border-brand-border pt-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-brand-muted">{t.member.generation}</dt>
                <dd className="mt-0.5 font-medium text-brand-primary">
                  {formatGenerationHeader(member.generation_number, language)}
                </dd>
              </div>
              {member.bansha_number && (
                <div>
                  <dt className="text-xs text-brand-muted">{t.member.banshaNumber}</dt>
                  <dd className="mt-0.5 font-mono text-sm text-brand-primary">
                    {member.bansha_number}
                  </dd>
                </div>
              )}
              {member.gender && (
                <div>
                  <dt className="text-xs text-brand-muted">{t.member.gender}</dt>
                  <dd className="mt-0.5 text-brand-text">{member.gender}</dd>
                </div>
              )}
              {member.occupation && (
                <div>
                  <dt className="text-xs text-brand-muted">{t.member.occupation}</dt>
                  <dd className="mt-0.5 text-brand-text">{member.occupation}</dd>
                </div>
              )}
              <div>
                <dt className="text-xs text-brand-muted">{t.member.totalDescendants}</dt>
                <dd className="mt-0.5 font-medium text-brand-primary">
                  {formatLocaleNumber(totalDescendants, language)}
                </dd>
              </div>
            </dl>

            <div className="pt-2">
              <a
                href={`${PUBLIC_ROUTES.familyTree}?focus=${encodeURIComponent(member.id)}`}
                className="inline-flex h-10 items-center gap-2 rounded-md bg-brand-primary px-4 text-xs font-semibold text-brand-surface hover:bg-brand-primary/90"
              >
                <GitFork className="h-4 w-4 text-brand-accent" aria-hidden="true" />
                <span>{t.member.exploreDescendants}</span>
              </a>
            </div>
          </div>
        </div>
      </header>

      {/* Ancestry Path */}
      <section className="mt-6 rounded-lg border border-brand-border bg-brand-surface p-6">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-brand-accent">
          {t.member.ancestryPath}
        </h2>
        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-sm">
          {ancestryPath.map((node, idx) => (
            <React.Fragment key={node.id}>
              {idx > 0 && (
                <ChevronRight className="h-3.5 w-3.5 text-brand-muted" aria-hidden="true" />
              )}
              {node.id === member.id ? (
                <span className="font-semibold text-brand-primary">
                  {getPublicDisplayName(node, language)}
                </span>
              ) : (
                <a
                  href={PUBLIC_ROUTES.familyMember(node.id)}
                  className="text-brand-muted hover:text-brand-primary hover:underline"
                >
                  {getPublicDisplayName(node, language)}
                </a>
              )}
            </React.Fragment>
          ))}
        </div>
      </section>

      {/* Parent & Direct Children */}
      <section className="mt-6 grid gap-6 sm:grid-cols-2">
        <div className="rounded-lg border border-brand-border bg-brand-surface p-6">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-brand-accent">
            {t.member.parent}
          </h2>
          {parent ? (
            <a
              href={PUBLIC_ROUTES.familyMember(parent.id)}
              className="mt-3 flex items-center justify-between rounded-md border border-brand-border bg-brand-bg p-3 hover:border-brand-accent"
            >
              <span className="font-medium text-brand-primary">
                {getPublicDisplayName(parent, language)}
              </span>
              <span className="text-xs text-brand-muted">
                {formatGenerationHeader(parent.generation_number, language)}
              </span>
            </a>
          ) : (
            <p className="mt-3 text-sm text-brand-muted">{t.member.rootAncestorNote}</p>
          )}
        </div>

        <div className="rounded-lg border border-brand-border bg-brand-surface p-6">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-brand-accent">
            {t.member.children}
          </h2>
          {children.length > 0 ? (
            <ul className="mt-3 space-y-2">
              {children.map((child) => (
                <li key={child.id}>
                  <a
                    href={PUBLIC_ROUTES.familyMember(child.id)}
                    className="flex items-center justify-between rounded-md border border-brand-border bg-brand-bg p-3 hover:border-brand-accent"
                  >
                    <span className="font-medium text-brand-primary">
                      {getPublicDisplayName(child, language)}
                    </span>
                    <span className="text-xs text-brand-muted">
                      {formatGenerationHeader(child.generation_number, language)}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-brand-muted">{t.member.noChildrenNote}</p>
          )}
        </div>
      </section>

      {children.length > 0 && (
        <section className="mt-6 rounded-lg border border-brand-border bg-brand-surface p-6">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-brand-accent">
            {t.member.lineageSection}
          </h2>
          <div className="mt-3">
            <DescendantBranchList member={member} childrenMap={childrenMap} />
          </div>
        </section>
      )}
    </article>
  );
}
