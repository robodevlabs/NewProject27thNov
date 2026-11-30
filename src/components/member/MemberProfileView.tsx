import * as React from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Eye,
  GitFork,
  Image as ImageIcon,
  Lock,
  Shield,
} from 'lucide-react';
import { PUBLIC_ROUTES } from '@/constants/routes';
import {
  getDemoAncestryPath,
  getDemoChildren,
  getDemoDescendantCount,
  getDemoMemberById,
  getMemberDisplayName,
  getMemberInitials,
  type FamilyMember,
  type VisibilityLevel,
} from '@/data/demo-family';
import {
  formatGenerationHeader,
  formatLocaleNumber,
  useLanguage,
} from '@/hooks/use-language';

interface MemberProfileViewProps {
  memberId: string;
}

function VisibilityBadge({ level }: { level: VisibilityLevel }) {
  const { t } = useLanguage();
  const label = t.member.visibilityLabels[level];

  const Icon = level === 'public' ? Eye : level === 'family' ? Shield : Lock;

  return (
    <span className="inline-flex items-center gap-1 rounded-sm border border-brand-border bg-brand-bg px-2 py-0.5 text-[11px] font-medium text-brand-primary">
      <Icon className="h-3 w-3 text-brand-accent" aria-hidden="true" />
      {label}
    </span>
  );
}

function DescendantBranchList({
  member,
  depth = 0,
}: {
  member: FamilyMember;
  depth?: number;
}) {
  const { language, t } = useLanguage();
  const children = getDemoChildren(member.id);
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
          {getMemberDisplayName(member, language)} ({formatLocaleNumber(children.length, language)})
        </span>
      </button>

      {expanded && (
        <ul className="mt-1 space-y-1.5">
          {children.map((child) => {
            const grandChildren = getDemoChildren(child.id);
            return (
              <li key={child.id}>
                <div className="flex items-center justify-between rounded-md border border-brand-border bg-brand-bg px-3 py-2">
                  <a
                    href={PUBLIC_ROUTES.familyMember(child.id)}
                    className="text-sm font-medium text-brand-primary hover:text-brand-accent"
                  >
                    {getMemberDisplayName(child, language)}
                  </a>
                  <span className="text-xs text-brand-muted">
                    {formatGenerationHeader(child.generationNo, language)}
                  </span>
                </div>
                {grandChildren.length > 0 && (
                  <DescendantBranchList member={child} depth={depth + 1} />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function MemberProfileView({ memberId }: MemberProfileViewProps) {
  const { language, t } = useLanguage();
  const member = getDemoMemberById(memberId);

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
          <p className="text-sm text-brand-muted">{t.tree.noMatches}</p>
        </div>
      </div>
    );
  }

  const parent = member.parentId ? getDemoMemberById(member.parentId) : undefined;
  const children = getDemoChildren(member.id);
  const ancestryPath = getDemoAncestryPath(member.id);
  const totalDescendants = getDemoDescendantCount(member.id);
  const initials = getMemberInitials(member.fullName);

  const contact = member.contact;
  const hasContactDetails = Boolean(
    contact?.phone ||
      contact?.secondaryPhone ||
      contact?.email ||
      contact?.currentAddress ||
      contact?.permanentAddress
  );

  const hasAdditionalInfo = Boolean(
    member.occupation || member.historicalNotes || member.galleryPlaceholders
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      {/* Top Bar: Return to Tree (preserving selection) & Demo Disclaimer */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <a
          href={`${PUBLIC_ROUTES.familyTree}?focus=${encodeURIComponent(member.id)}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-primary hover:text-brand-accent"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t.member.backToTree}
        </a>

        <span className="rounded-sm border border-brand-accent/40 bg-brand-accent/10 px-2.5 py-1 text-xs font-medium text-brand-primary">
          {t.member.demoDisclaimer}
        </span>
      </div>

      {/* Profile Header */}
      <header className="mt-6 rounded-lg border border-brand-border bg-brand-surface p-6 sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
          {member.photo ? (
            <div className="h-36 w-28 shrink-0 overflow-hidden rounded-lg border border-brand-border bg-brand-bg sm:h-40 sm:w-32">
              <img
                src={member.photo}
                alt={getMemberDisplayName(member, language)}
                className="h-full w-full object-cover object-top"
              />
            </div>
          ) : (
            <div className="flex h-36 w-28 shrink-0 flex-col items-center justify-center rounded-lg border border-brand-border bg-brand-bg text-center sm:h-40 sm:w-32">
              <span className="text-2xl font-bold tracking-wider text-brand-primary">
                {initials}
              </span>
              <span className="mt-1 px-2 text-[10px] text-brand-muted">
                {t.member.photoPlaceholder}
              </span>
            </div>
          )}

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-sm bg-brand-primary px-2.5 py-0.5 text-xs font-medium text-brand-surface">
                {formatGenerationHeader(member.generationNo, language)}
              </span>
              {member.bangshaNumber && (
                <span className="rounded-sm border border-brand-accent/40 bg-brand-accent/10 px-2 py-0.5 font-mono text-xs font-medium text-brand-primary">
                  {t.tree.banshaLabel} {member.bangshaNumber}
                </span>
              )}
            </div>

            <h1 className="mt-3 text-2xl font-bold text-brand-primary sm:text-3xl">
              {member.fullName}
            </h1>
            {member.fullNameNe && (
              <p className="mt-1 text-lg font-medium text-brand-muted">{member.fullNameNe}</p>
            )}

            {member.biography && (
              <p className="mt-4 text-sm leading-relaxed text-brand-text">
                {member.biography}
              </p>
            )}

            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href={`${PUBLIC_ROUTES.familyTree}?focus=${encodeURIComponent(member.id)}`}
                className="inline-flex h-10 items-center gap-2 rounded-md bg-brand-primary px-4 text-sm font-medium text-brand-surface hover:bg-brand-primary/90"
              >
                <GitFork className="h-4 w-4" aria-hidden="true" />
                {t.member.exploreDescendants}
              </a>
            </div>
          </div>
        </div>
      </header>

      <div className="mt-6 space-y-6">
        {/* A. Personal Information */}
        <section className="rounded-lg border border-brand-border bg-brand-surface p-6">
          <h2 className="border-b border-brand-border pb-3 text-base font-semibold text-brand-primary">
            {t.member.personalSection}
          </h2>
          <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <dt className="text-xs text-brand-muted">{t.member.fullNameEn}</dt>
              <dd className="mt-0.5 text-sm font-medium text-brand-text">{member.fullName}</dd>
            </div>
            {member.fullNameNe && (
              <div>
                <dt className="text-xs text-brand-muted">{t.member.fullNameNe}</dt>
                <dd className="mt-0.5 text-sm font-medium text-brand-text">{member.fullNameNe}</dd>
              </div>
            )}
            {member.bangshaNumber && (
              <div>
                <dt className="text-xs text-brand-muted">{t.member.banshaNumber}</dt>
                <dd className="mt-0.5 font-mono text-sm font-semibold text-brand-primary">
                  {member.bangshaNumber}
                </dd>
              </div>
            )}
            <div>
              <dt className="text-xs text-brand-muted">{t.member.generation}</dt>
              <dd className="mt-0.5 text-sm font-medium text-brand-text">
                {formatGenerationHeader(member.generationNo, language)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-brand-muted">{t.member.dateOfBirth}</dt>
              <dd className="mt-0.5 text-sm font-medium text-brand-text">
                {member.dateOfBirth ?? t.tree.dobUnknown}
              </dd>
            </div>
            {member.dateOfDeath && (
              <div>
                <dt className="text-xs text-brand-muted">{t.member.dateOfDeath}</dt>
                <dd className="mt-0.5 text-sm font-medium text-brand-text">{member.dateOfDeath}</dd>
              </div>
            )}
            {member.gender && (
              <div>
                <dt className="text-xs text-brand-muted">{t.member.gender}</dt>
                <dd className="mt-0.5 text-sm font-medium text-brand-text">{member.gender}</dd>
              </div>
            )}
          </dl>
        </section>

        {/* B. Contact & Address Information (Privacy-Aware Visibility Labels) */}
        <section className="rounded-lg border border-brand-border bg-brand-surface p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-border pb-3">
            <h2 className="text-base font-semibold text-brand-primary">
              {t.member.contactSection}
            </h2>
            {member.visibility && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] text-brand-muted">
                  {t.member.contactVisibilityNote}:
                </span>
                <VisibilityBadge level={member.visibility.contact} />
                <span className="text-[11px] text-brand-muted">
                  {t.member.addressVisibilityNote}:
                </span>
                <VisibilityBadge level={member.visibility.address} />
              </div>
            )}
          </div>

          {hasContactDetails && contact ? (
            <dl className="mt-4 grid gap-4 sm:grid-cols-2">
              {contact.phone && (
                <div>
                  <dt className="flex items-center gap-2 text-xs text-brand-muted">
                    <span>{t.member.phone}</span>
                    {member.visibility && <VisibilityBadge level={member.visibility.contact} />}
                  </dt>
                  <dd className="mt-1 font-mono text-sm text-brand-text">{contact.phone}</dd>
                </div>
              )}
              {contact.secondaryPhone && (
                <div>
                  <dt className="flex items-center gap-2 text-xs text-brand-muted">
                    <span>{t.member.secondaryPhone}</span>
                    {member.visibility && <VisibilityBadge level={member.visibility.contact} />}
                  </dt>
                  <dd className="mt-1 font-mono text-sm text-brand-text">
                    {contact.secondaryPhone}
                  </dd>
                </div>
              )}
              {contact.email && (
                <div>
                  <dt className="flex items-center gap-2 text-xs text-brand-muted">
                    <span>{t.member.email}</span>
                    {member.visibility && <VisibilityBadge level={member.visibility.contact} />}
                  </dt>
                  <dd className="mt-1 text-sm text-brand-text">{contact.email}</dd>
                </div>
              )}
              {contact.currentAddress && (
                <div>
                  <dt className="flex items-center gap-2 text-xs text-brand-muted">
                    <span>{t.member.currentAddress}</span>
                    {member.visibility && <VisibilityBadge level={member.visibility.address} />}
                  </dt>
                  <dd className="mt-1 text-sm text-brand-text">{contact.currentAddress}</dd>
                </div>
              )}
              {contact.permanentAddress && (
                <div>
                  <dt className="flex items-center gap-2 text-xs text-brand-muted">
                    <span>{t.member.permanentAddress}</span>
                    {member.visibility && <VisibilityBadge level={member.visibility.address} />}
                  </dt>
                  <dd className="mt-1 text-sm text-brand-text">{contact.permanentAddress}</dd>
                </div>
              )}
            </dl>
          ) : (
            <p className="mt-4 text-sm text-brand-muted">{t.member.noContactRecorded}</p>
          )}
        </section>

        {/* C. Family Information */}
        <section className="rounded-lg border border-brand-border bg-brand-surface p-6">
          <h2 className="border-b border-brand-border pb-3 text-base font-semibold text-brand-primary">
            {t.member.familySection}
          </h2>

          <div className="mt-4 grid gap-6 md:grid-cols-2">
            <dl className="space-y-4">
              <div>
                <dt className="text-xs text-brand-muted">{t.member.parent}</dt>
                <dd className="mt-1">
                  {parent ? (
                    <a
                      href={PUBLIC_ROUTES.familyMember(parent.id)}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-primary hover:text-brand-accent"
                    >
                      {getMemberDisplayName(parent, language)}
                      <span className="text-xs font-normal text-brand-muted">
                        ({formatGenerationHeader(parent.generationNo, language)})
                      </span>
                    </a>
                  ) : (
                    <span className="text-sm text-brand-muted">{t.member.rootAncestorNote}</span>
                  )}
                </dd>
              </div>

              {member.motherName && (
                <div>
                  <dt className="text-xs text-brand-muted">{t.member.mother}</dt>
                  <dd className="mt-0.5 text-sm text-brand-text">{member.motherName}</dd>
                </div>
              )}

              {member.spouseName && (
                <div>
                  <dt className="text-xs text-brand-muted">{t.member.spouse}</dt>
                  <dd className="mt-0.5 text-sm text-brand-text">{member.spouseName}</dd>
                </div>
              )}

              <div>
                <dt className="text-xs text-brand-muted">{t.member.totalDescendants}</dt>
                <dd className="mt-0.5 text-sm font-semibold text-brand-primary">
                  {formatLocaleNumber(totalDescendants, language)}
                </dd>
              </div>
            </dl>

            <div>
              <h3 className="text-xs font-medium text-brand-muted">
                {t.member.children} ({formatLocaleNumber(children.length, language)})
              </h3>
              {children.length > 0 ? (
                <ul className="mt-2 space-y-2">
                  {children.map((child) => (
                    <li key={child.id}>
                      <a
                        href={PUBLIC_ROUTES.familyMember(child.id)}
                        className="flex items-center justify-between rounded-md border border-brand-border bg-brand-bg px-3.5 py-2.5 hover:border-brand-accent"
                      >
                        <div>
                          <p className="text-sm font-semibold text-brand-primary">
                            {getMemberDisplayName(child, language)}
                          </p>
                          <p className="text-xs text-brand-muted">
                            {formatGenerationHeader(child.generationNo, language)}
                            {child.dateOfBirth ? ` · ${child.dateOfBirth}` : ''}
                          </p>
                        </div>
                        <ChevronRight className="h-4 w-4 text-brand-muted" aria-hidden="true" />
                      </a>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-brand-muted">{t.member.noChildrenNote}</p>
              )}
            </div>
          </div>
        </section>

        {/* D. Family Lineage & Expandable Descendants */}
        <section className="rounded-lg border border-brand-border bg-brand-surface p-6">
          <h2 className="border-b border-brand-border pb-3 text-base font-semibold text-brand-primary">
            {t.member.lineageSection}
          </h2>

          <div className="mt-4">
            <p className="text-xs font-medium text-brand-muted">{t.member.ancestryPath}</p>
            <nav
              aria-label={t.member.ancestryPath}
              className="mt-2 flex flex-wrap items-center gap-1.5 text-xs"
            >
              {ancestryPath.map((node, index) => (
                <React.Fragment key={node.id}>
                  {index > 0 && (
                    <ChevronRight className="h-3.5 w-3.5 text-brand-muted" aria-hidden="true" />
                  )}
                  <a
                    href={PUBLIC_ROUTES.familyMember(node.id)}
                    aria-current={node.id === member.id ? 'page' : undefined}
                    className={
                      node.id === member.id
                        ? 'rounded-sm bg-brand-primary px-2 py-0.5 font-semibold text-brand-surface'
                        : 'rounded-sm border border-brand-border bg-brand-bg px-2 py-0.5 text-brand-primary hover:border-brand-accent'
                    }
                  >
                    {getMemberDisplayName(node, language)}
                  </a>
                </React.Fragment>
              ))}
            </nav>
          </div>

          {children.length > 0 && (
            <div className="mt-6 border-t border-brand-border pt-4">
              <DescendantBranchList member={member} />
            </div>
          )}
        </section>

        {/* E. Additional Information (hidden gracefully if empty) */}
        {hasAdditionalInfo && (
          <section className="rounded-lg border border-brand-border bg-brand-surface p-6">
            <h2 className="border-b border-brand-border pb-3 text-base font-semibold text-brand-primary">
              {t.member.additionalSection}
            </h2>
            <dl className="mt-4 space-y-4">
              {member.occupation && (
                <div>
                  <dt className="text-xs text-brand-muted">{t.member.occupation}</dt>
                  <dd className="mt-0.5 text-sm text-brand-text">{member.occupation}</dd>
                </div>
              )}
              {member.historicalNotes && (
                <div>
                  <dt className="text-xs text-brand-muted">{t.member.historicalNotes}</dt>
                  <dd className="mt-0.5 text-sm leading-relaxed text-brand-text">
                    {member.historicalNotes}
                  </dd>
                </div>
              )}
              {member.galleryPlaceholders && member.galleryPlaceholders > 0 && (
                <div>
                  <dt className="text-xs text-brand-muted">{t.member.photoGallery}</dt>
                  <dd className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {Array.from({ length: member.galleryPlaceholders }).map((_, idx) => (
                      <div
                        key={idx}
                        className="flex aspect-4/3 flex-col items-center justify-center rounded-md border border-dashed border-brand-border bg-brand-bg p-3 text-center"
                      >
                        <ImageIcon className="h-5 w-5 text-brand-muted" aria-hidden="true" />
                        <span className="mt-1 text-[11px] text-brand-muted">
                          {t.history.photoPlaceholder}
                        </span>
                      </div>
                    ))}
                  </dd>
                </div>
              )}
            </dl>
          </section>
        )}
      </div>
    </div>
  );
}
