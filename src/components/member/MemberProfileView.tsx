import * as React from 'react';
import {
  ArrowLeft,
  Briefcase,
  Calendar,
  ChevronDown,
  ChevronRight,
  GitFork,
  Hash,
  HeartPulse,
  Mail,
  MapPin,
  Phone,
  StickyNote,
  User,
  Users,
} from 'lucide-react';
import { PUBLIC_ROUTES } from '@/constants/routes';
import {
  formatGenerationHeader,
  formatLocaleNumber,
  formatSiblingPosition,
  useLanguage,
} from '@/hooks/use-language';
import { useIsomorphicLayoutEffect } from '@/hooks/use-isomorphic-layout-effect';
import {
  getPersonPrivateDetails,
  listApprovedPersons,
  peekApprovedPersons,
} from '@/services/persons.service';
import {
  buildAncestryPath,
  buildChildrenMap,
  buildPersonMap,
  countDescendants,
  getApprovedPhotoSrc,
  getPersonInitials,
  getPublicDisplayName,
} from '@/lib/genealogy/person-helpers';
import type { PersonPrivateDetails, PublicPerson } from '@/types/genealogy';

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
    <div className={depth > 0 ? 'ml-2 border-l border-brand-border pl-2.5 sm:ml-3 sm:pl-3' : ''}>
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="flex min-h-10 items-center gap-1.5 py-1.5 text-sm font-medium text-brand-primary hover:text-brand-accent"
      >
        {expanded ? (
          <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
        ) : (
          <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        )}
        <span className="break-words text-left">
          {getPublicDisplayName(member, language)} (
          {formatLocaleNumber(children.length, language)})
        </span>
      </button>

      {expanded && (
        <ul className="mt-1 space-y-1">
          {children.map((child) => {
            const grandChildren = childrenMap.get(child.id) ?? [];
            return (
              <li key={child.id}>
                <div className="flex min-h-11 items-center justify-between gap-2 rounded-md border border-brand-border bg-brand-bg px-3 py-2">
                  <a
                    href={PUBLIC_ROUTES.familyMember(child.id)}
                    className="break-words text-sm font-medium text-brand-primary hover:text-brand-accent"
                  >
                    {getPublicDisplayName(child, language)}
                  </a>
                  <span className="shrink-0 text-xs text-brand-muted">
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

function DetailRow({
  icon: Icon,
  label,
  value,
  mono = false,
}: {
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex items-start gap-2.5 rounded-md bg-brand-bg/70 px-2.5 py-2">
      <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-accent" aria-hidden />
      <div className="min-w-0 flex-1">
        <dt className="text-xs font-medium uppercase tracking-wider text-brand-muted">
          {label}
        </dt>
        <dd
          className={
            mono
              ? 'mt-0.5 break-words font-mono text-[13px] font-medium text-brand-primary sm:text-sm'
              : 'mt-0.5 break-words text-[13px] font-medium text-brand-primary sm:text-sm'
          }
        >
          {value}
        </dd>
      </div>
    </div>
  );
}

export function MemberProfileView({ memberId: propMemberId }: MemberProfileViewProps) {
  const { language, t } = useLanguage();
  const [resolvedId, setResolvedId] = React.useState(propMemberId);
  const [persons, setPersons] = React.useState<PublicPerson[]>([]);
  const [privateDetails, setPrivateDetails] = React.useState<PersonPrivateDetails | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    if (!propMemberId && typeof window !== 'undefined') {
      const q = new URLSearchParams(window.location.search).get('id') ?? '';
      setResolvedId(q);
    }
  }, [propMemberId]);

  // Repeat visits can paint the cached family records before the first frame.
  useIsomorphicLayoutEffect(() => {
    const cached = peekApprovedPersons();
    if (cached) {
      setPersons(cached);
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let mounted = true;
    if (!peekApprovedPersons()) setLoading(true);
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

  React.useEffect(() => {
    if (!resolvedId) {
      setPrivateDetails(null);
      return;
    }
    let mounted = true;
    getPersonPrivateDetails(resolvedId)
      .then((details) => {
        if (mounted) setPrivateDetails(details);
      })
      .catch(() => {
        if (mounted) setPrivateDetails(null);
      });
    return () => {
      mounted = false;
    };
  }, [resolvedId]);

  const personMap = React.useMemo(() => buildPersonMap(persons), [persons]);
  const childrenMap = React.useMemo(() => buildChildrenMap(persons), [persons]);

  const member = resolvedId ? personMap.get(resolvedId) ?? null : null;

  if (loading) {
    return (
      <div
        role="status"
        aria-busy="true"
        className="mx-auto max-w-3xl px-3 py-4 sm:px-6 sm:py-8"
      >
        <div className="overflow-hidden rounded-xl border border-brand-border bg-brand-surface">
          <div className="flex items-center justify-between gap-2 border-b border-brand-border bg-brand-bg/50 px-3.5 py-2 sm:px-6">
            <div className="skeleton-shimmer h-3 w-24 rounded" />
            <div className="skeleton-shimmer h-5 w-24 rounded-full" />
          </div>
          <div className="px-3.5 py-3.5 sm:px-6 sm:py-5">
            <div className="flex items-center gap-3.5 sm:gap-5">
              <div className="skeleton-shimmer h-24 w-24 shrink-0 rounded-full sm:h-28 sm:w-28" />
              <div className="min-w-0 flex-1 space-y-2">
                <div className="skeleton-shimmer h-5 w-2/3 rounded" />
                <div className="skeleton-shimmer h-3 w-1/3 rounded" />
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <div className="skeleton-shimmer h-5 w-20 rounded-full" />
              <div className="skeleton-shimmer h-5 w-16 rounded-full" />
              <div className="skeleton-shimmer h-5 w-24 rounded-full" />
            </div>
            <div className="skeleton-shimmer mt-3 h-14 w-full rounded-lg" />
            <div className="skeleton-shimmer mt-3 h-11 w-full rounded-lg sm:w-52" />
          </div>
        </div>
        <div className="skeleton-shimmer mt-3 h-40 w-full rounded-xl sm:mt-4" />
        <div className="skeleton-shimmer mt-3 h-32 w-full rounded-xl sm:mt-4" />
        <span className="sr-only">{t.admin.loadingData}</span>
      </div>
    );
  }

  if (!member) {
    return (
      <div className="mx-auto max-w-3xl px-3.5 py-8 sm:px-6">
        <a
          href={PUBLIC_ROUTES.familyTree}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-primary hover:text-brand-accent"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t.member.backToTree}
        </a>
        <div className="mt-4 rounded-xl border border-brand-border bg-brand-surface p-6 text-center">
          <p className="text-sm font-medium text-brand-primary">{t.tree.noMatches}</p>
        </div>
      </div>
    );
  }

  const parent = member.parent_id ? personMap.get(member.parent_id) ?? null : null;
  const siblings = member.parent_id ? childrenMap.get(member.parent_id) ?? [] : [];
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

  const siblingPositionText =
    member.sibling_order != null && siblings.length >= 2
      ? formatSiblingPosition(member.sibling_order, siblings.length, language)
      : null;

  const birthDateText = member.birth_date
    ? member.birth_date_precision && member.birth_date_precision !== 'exact'
      ? `${member.birth_date} (${member.birth_date_precision})`
      : member.birth_date
    : null;

  const livingText =
    member.is_living === true
      ? t.contribute.livingOptions.living
      : member.is_living === false
      ? t.contribute.livingOptions.deceased
      : null;

  const hasPrivateContact = Boolean(
    privateDetails &&
      (privateDetails.phone ||
        privateDetails.secondary_phone ||
        privateDetails.email ||
        privateDetails.current_location ||
        privateDetails.permanent_address ||
        privateDetails.notes)
  );

  return (
    <article className="mx-auto max-w-3xl px-3.5 py-3 sm:px-6 sm:py-8">
      {/* Compact Profile Header: Top Bar + Larger Profile Picture + Quick Stats + Primary CTA */}
      <header className="overflow-hidden rounded-xl border border-brand-border bg-brand-surface shadow-2xs">
        <div className="flex items-center justify-between gap-2 border-b border-brand-border bg-brand-bg/50 px-3.5 py-1.5 sm:px-6 sm:py-2">
          <a
            href={`${PUBLIC_ROUTES.familyTree}?focus=${encodeURIComponent(member.id)}`}
            className="inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-brand-primary hover:text-brand-accent sm:min-h-0"
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{t.member.backToTree}</span>
          </a>

          <span className="shrink-0 rounded-full border border-brand-border bg-brand-surface px-2.5 py-0.5 text-xs font-semibold text-brand-primary">
            {formatGenerationHeader(member.generation_number, language)}
          </span>
        </div>

        <div className="px-3.5 py-3.5 sm:px-6 sm:py-5">
          <div className="flex items-center gap-3.5 sm:gap-5">
            <div className="h-24 w-24 shrink-0 overflow-hidden rounded-full border-2 border-brand-accent/40 bg-brand-bg shadow-xs sm:h-28 sm:w-28">
              {photoSrc ? (
                <img
                  src={photoSrc}
                  alt={displayName}
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-brand-bg text-brand-primary">
                  <span className="font-editorial text-3xl font-semibold sm:text-4xl">
                    {initials}
                  </span>
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <h1 className="font-editorial break-words text-lg font-bold leading-snug text-brand-primary sm:text-2xl">
                {displayName}
              </h1>
              {language === 'en' && member.full_name_ne && (
                <p className="break-words text-xs text-brand-muted sm:text-sm">
                  {member.full_name_ne}
                </p>
              )}
              {language === 'ne' && (
                <p className="break-words text-xs text-brand-muted sm:text-sm">
                  {member.full_name}
                </p>
              )}
            </div>
          </div>

          {/* Compact Badges Row */}
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            {siblingPositionText && (
              <span className="rounded-full border border-brand-accent/40 bg-brand-accent/10 px-2.5 py-0.5 text-xs font-semibold text-brand-primary">
                {siblingPositionText}
              </span>
            )}
            {member.branch_index != null && (
              <span className="rounded-full border border-brand-border bg-brand-bg px-2.5 py-0.5 text-xs font-medium text-brand-muted">
                {t.tree.branchPrefix} {formatLocaleNumber(member.branch_index, language)}
              </span>
            )}
            {livingText && (
              <span className="rounded-full border border-brand-border bg-brand-bg px-2.5 py-0.5 text-xs font-medium text-brand-muted">
                {livingText}
              </span>
            )}
            {member.bansha_number && (
              <span className="rounded-full border border-brand-border bg-brand-bg px-2.5 py-0.5 font-mono text-xs text-brand-primary">
                {member.bansha_number}
              </span>
            )}
          </div>

          {/* Facebook-style 3-Stat Bar */}
          <div className="mt-3 grid grid-cols-3 divide-x divide-brand-border rounded-lg border border-brand-border bg-brand-bg/60 py-2 text-center">
            <div>
              <p className="text-sm font-bold text-brand-primary sm:text-base">
                {formatLocaleNumber(member.generation_number, language)}
              </p>
              <p className="text-xs font-medium text-brand-muted">
                {t.member.generation}
              </p>
            </div>
            <div>
              <p className="text-sm font-bold text-brand-primary sm:text-base">
                {formatLocaleNumber(children.length, language)}
              </p>
              <p className="text-xs font-medium text-brand-muted">
                {t.member.children}
              </p>
            </div>
            <div>
              <p className="text-sm font-bold text-brand-primary sm:text-base">
                {formatLocaleNumber(totalDescendants, language)}
              </p>
              <p className="text-xs font-medium text-brand-muted">
                {t.member.totalDescendants}
              </p>
            </div>
          </div>

          {/* Primary Action */}
          <div className="mt-3">
            <a
              href={`${PUBLIC_ROUTES.familyTree}?focus=${encodeURIComponent(member.id)}`}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-primary px-4 text-sm font-semibold text-brand-surface hover:bg-brand-primary/90 sm:h-10 sm:w-auto"
            >
              <GitFork className="h-3.5 w-3.5 text-brand-accent" aria-hidden="true" />
              <span>{t.member.exploreDescendants}</span>
            </a>
          </div>
        </div>
      </header>

      {/* About / All Recorded Persons Columns */}
      <section className="mt-3 rounded-xl border border-brand-border bg-brand-surface p-3.5 sm:mt-4 sm:p-5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-brand-accent">
          {t.member.personalSection}
        </h2>

        {bio && (
          <p className="mt-2 text-xs leading-relaxed text-brand-text sm:text-sm">{bio}</p>
        )}

        <dl className="mt-3 grid grid-cols-1 gap-2 min-[420px]:grid-cols-2 sm:grid-cols-3">
          <DetailRow icon={User} label={t.member.fullNameEn} value={member.full_name} />
          {member.full_name_ne && (
            <DetailRow icon={User} label={t.member.fullNameNe} value={member.full_name_ne} />
          )}
          <DetailRow
            icon={Users}
            label={t.member.generation}
            value={formatGenerationHeader(member.generation_number, language)}
          />
          {siblingPositionText && (
            <DetailRow icon={Users} label={t.tree.branchPrefix} value={siblingPositionText} />
          )}
          {member.bansha_number && (
            <DetailRow
              icon={Hash}
              label={t.member.banshaNumber}
              value={member.bansha_number}
              mono
            />
          )}
          {birthDateText && (
            <DetailRow icon={Calendar} label={t.member.dateOfBirth} value={birthDateText} />
          )}
          {member.death_date && (
            <DetailRow icon={Calendar} label={t.member.dateOfDeath} value={member.death_date} />
          )}
          {livingText && (
            <DetailRow
              icon={HeartPulse}
              label={t.contribute.livingStatusLabel}
              value={livingText}
            />
          )}
          {member.gender && (
            <DetailRow icon={User} label={t.member.gender} value={member.gender} />
          )}
          {member.occupation && (
            <DetailRow icon={Briefcase} label={t.member.occupation} value={member.occupation} />
          )}
        </dl>
      </section>

      {/* Private Contact & Address Details (visible to authorized admins via RLS) */}
      {hasPrivateContact && privateDetails && (
        <section className="mt-3 rounded-xl border border-brand-border bg-brand-surface p-3.5 sm:mt-4 sm:p-5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-brand-accent">
            {t.member.contactSection}
          </h2>
          <dl className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {privateDetails.phone && (
              <DetailRow icon={Phone} label={t.member.phone} value={privateDetails.phone} />
            )}
            {privateDetails.secondary_phone && (
              <DetailRow
                icon={Phone}
                label={t.member.secondaryPhone}
                value={privateDetails.secondary_phone}
              />
            )}
            {privateDetails.email && (
              <DetailRow icon={Mail} label={t.member.email} value={privateDetails.email} />
            )}
            {privateDetails.current_location && (
              <DetailRow
                icon={MapPin}
                label={t.member.currentAddress}
                value={privateDetails.current_location}
              />
            )}
            {privateDetails.permanent_address && (
              <DetailRow
                icon={MapPin}
                label={t.member.permanentAddress}
                value={privateDetails.permanent_address}
              />
            )}
            {privateDetails.notes && (
              <DetailRow
                icon={StickyNote}
                label={t.member.historicalNotes}
                value={privateDetails.notes}
              />
            )}
          </dl>
        </section>
      )}

      {/* Ancestry Path */}
      <section className="mt-3 rounded-xl border border-brand-border bg-brand-surface p-3.5 sm:mt-4 sm:p-5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-brand-accent">
          {t.member.ancestryPath}
        </h2>
        <div className="mt-2 flex flex-wrap items-center gap-1 text-sm">
          {ancestryPath.map((node, idx) => (
            <React.Fragment key={node.id}>
              {idx > 0 && (
                <ChevronRight className="h-4 w-4 shrink-0 text-brand-muted" aria-hidden="true" />
              )}
              {node.id === member.id ? (
                <span className="break-words font-semibold text-brand-primary">
                  {getPublicDisplayName(node, language)}
                </span>
              ) : (
                <a
                  href={PUBLIC_ROUTES.familyMember(node.id)}
                  className="inline-flex min-h-8 items-center break-words text-brand-muted hover:text-brand-primary hover:underline"
                >
                  {getPublicDisplayName(node, language)}
                </a>
              )}
            </React.Fragment>
          ))}
        </div>
      </section>

      {/* Parent & Direct Children */}
      <section className="mt-3 grid gap-3 sm:mt-4 sm:grid-cols-2 sm:gap-4">
        <div className="rounded-xl border border-brand-border bg-brand-surface p-3.5 sm:p-5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-brand-accent">
            {t.member.parent}
          </h2>
          {parent ? (
            <a
              href={PUBLIC_ROUTES.familyMember(parent.id)}
              className="mt-2 flex min-h-11 flex-wrap items-center justify-between gap-2 rounded-lg border border-brand-border bg-brand-bg px-3 py-2 hover:border-brand-accent"
            >
              <span className="min-w-0 flex-1 break-words text-sm font-medium text-brand-primary">
                {getPublicDisplayName(parent, language)}
              </span>
              <span className="shrink-0 text-xs text-brand-muted">
                {formatGenerationHeader(parent.generation_number, language)}
              </span>
            </a>
          ) : (
            <p className="mt-2 text-xs text-brand-muted sm:text-sm">{t.member.rootAncestorNote}</p>
          )}
        </div>

        <div className="rounded-xl border border-brand-border bg-brand-surface p-3.5 sm:p-5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-brand-accent">
            {t.member.children}
          </h2>
          {children.length > 0 ? (
            <ul className="mt-2 space-y-1.5">
              {children.map((child) => {
                const childPos =
                  child.sibling_order != null && children.length >= 2
                    ? formatSiblingPosition(child.sibling_order, children.length, language)
                    : null;
                return (
                  <li key={child.id}>
                    <a
                      href={PUBLIC_ROUTES.familyMember(child.id)}
                      className="flex min-h-11 flex-wrap items-center justify-between gap-2 rounded-lg border border-brand-border bg-brand-bg px-3 py-2 hover:border-brand-accent"
                    >
                      <span className="min-w-0 flex-1 break-words text-sm font-medium text-brand-primary">
                        {getPublicDisplayName(child, language)}
                      </span>
                      <span className="shrink-0 text-xs text-brand-muted">
                        {childPos
                          ? `${childPos} · ${formatGenerationHeader(child.generation_number, language)}`
                          : formatGenerationHeader(child.generation_number, language)}
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-brand-muted sm:text-sm">{t.member.noChildrenNote}</p>
          )}
        </div>
      </section>

      {children.length > 0 && (
        <section className="mt-3 rounded-xl border border-brand-border bg-brand-surface p-3.5 sm:mt-4 sm:p-5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-brand-accent">
            {t.member.lineageSection}
          </h2>
          <div className="mt-2">
            <DescendantBranchList member={member} childrenMap={childrenMap} />
          </div>
        </section>
      )}
    </article>
  );
}
