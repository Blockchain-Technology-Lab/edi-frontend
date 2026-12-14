import {
  useMemo,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction
} from 'react'
import {
  LayerTopCard,
  MetricsTopCard,
  MetricsCard,
  SystemSelector,
  RadioGroup,
  DoughnutCard,
  BinaryToggle,
  MetricScorecard,
  type Metric
} from '@/components'
import {
  GOVERNANCE_AUTHORSHIP_DOUGHNUTS,
  GOVERNANCE_COMMUNITY_DISCUSSION_METRICS,
  GOVERNANCE_COMMUNITY_DISCUSSION_TOTAL_ENTITIES,
  GOVERNANCE_GITHUB_TOTAL_ENTITIES,
  GOVERNANCE_PROPOSAL_TOTAL_ENTITIES,
  GOVERNANCE_RATIFICATION_TOTAL_ENTITIES,
  ORG_DISTRIBUTOR,
  GOVERNANCE_GITHUB_METRICS,
  GOVERNANCE_METRICS,
  GOVERNANCE_PROPOSAL_METRICS,
  GOVERNANCE_RATIFICATION_OVERVIEW_METRICS,
  GOVERNANCE_RATIFICATION_METRICS,
  //  GOVERNANCE_ACD_MEETING_METRICS,
  getGovernanceAuthorshipCsvPath,
  getDiscussionSourcesForLedger,
  getOrderedSystemsForLayer,
  GOVERNANCE_LEDGERS,
  type GovernanceCommunityDiscussionRole,
  type GovernanceGranularity,
  type GovernanceGithubRole,
  type GovernanceRatificationOverviewMetric,
  type GovernanceRatificationApproverScope,
  type GovernanceRatificationPrStatus
} from '@/utils'
import {
  useGovernanceCsv,
  useGovernanceCommunityDiscussionMetricsCsv,
  useGovernanceGithubMetricsCsv,
  useGovernanceProposalMetricsCsv,
  useGovernanceRatificationOverviewMetricsCsv,
  useGovernanceRatificationDecentralisationMetricsCsv,
  usePersistedSystemSelection
} from '@/hooks'
import type { DataEntry } from '@/utils/types'
import { LAYER_CONFIG } from '@/config/layers'

const GITHUB_ROLE_ITEMS: Array<{ label: string; value: GovernanceGithubRole }> =
  [
    { label: 'Commenter', value: 'commenter' },
    { label: 'Participant', value: 'participant' },
    { label: 'Author', value: 'pr_author' },
    { label: 'Reviewer', value: 'reviewer' }
  ]

const COMMUNITY_ROLE_ITEMS: Array<{
  label: string
  value: GovernanceCommunityDiscussionRole
}> = [
  { label: 'Commenter', value: 'commenter' },
  { label: 'Poster', value: 'poster' },
  { label: 'Participant', value: 'participant' }
]

type UserActivityLabels = { users: string; activities: string }

// Tooltip wording for n_users / n_activities, per role.
const GITHUB_ROLE_ACTIVITY_LABELS: Record<
  GovernanceGithubRole,
  UserActivityLabels
> = {
  pr_author: { users: 'authors', activities: 'PRs' },
  reviewer: { users: 'reviewers', activities: 'reviews' },
  commenter: { users: 'commenters', activities: 'comments' },
  participant: { users: 'participants', activities: 'activities' }
}

const COMMUNITY_ROLE_ACTIVITY_LABELS: Record<
  GovernanceCommunityDiscussionRole,
  UserActivityLabels
> = {
  poster: { users: 'posters', activities: 'posts' },
  commenter: { users: 'commenters', activities: 'comments' },
  participant: { users: 'participants', activities: 'activities' }
}

// Tooltip context lines, shared by every governance section.

// ["2,241 commenters · 8,109 comments"], or [] when any count is missing.
function countsLines(
  ...parts: Array<[value: unknown, noun: string]>
): string[] {
  if (parts.some(([value]) => typeof value !== 'number')) return []
  return [
    parts
      .map(
        ([value, noun]) =>
          `${(value as number).toLocaleString('en-GB')} ${noun}`
      )
      .join(' · ')
  ]
}

function userActivityTooltipLines(
  point: DataEntry,
  labels: UserActivityLabels
): string[] {
  return countsLines(
    [point.n_users, labels.users],
    [point.n_activities, labels.activities]
  )
}

function proposalTooltipLines(point: DataEntry): string[] {
  return countsLines(
    [point.n_proposals, 'proposals'],
    [point.n_authors, 'authors']
  )
}

function ratificationTooltipLines(
  point: DataEntry,
  scope: GovernanceRatificationApproverScope
): string[] {
  if (scope === 'all_approvers') {
    return countsLines(
      [point.n_approvers, 'approvers'],
      [point.n_proposals, 'proposals']
    )
  }
  const proposals = countsLines([point.n_proposals, 'proposals'])[0]
  return [
    `${point.serving_editors_approved ?? '?'} serving editors approved · ${proposals ?? '? proposals'}`,
    ...(point.no_approvals && point.no_approvals !== '0'
      ? [`No approvals: ${point.no_approvals}`]
      : [])
  ]
}

function ratificationEmptyLabel(point: DataEntry): string | null {
  return point.n_proposals === 0 ? 'No ratification events' : null
}

const RATIFICATION_OVERVIEW_METRIC_ITEMS: Array<{
  label: string
  value: GovernanceRatificationOverviewMetric
}> = GOVERNANCE_RATIFICATION_OVERVIEW_METRICS.map(({ metric, title }) => ({
  label: title,
  value: metric
}))

const APPROVER_SCOPE_ITEMS: Array<{
  label: string
  value: GovernanceRatificationApproverScope
}> = [
  { label: 'Core editors only', value: 'core_editors' },
  { label: 'All approvers', value: 'all_approvers' }
]

const PR_STATUS_ITEMS: Array<{
  label: string
  value: GovernanceRatificationPrStatus
}> = [
  { label: 'All', value: 'all' },
  { label: 'Successful', value: 'successful' },
  { label: 'Unsuccessful', value: 'unsuccessful' }
]

const SYSTEMS_STORAGE_KEY = 'governance_selectedSystems'
const DEFAULT_GOVERNANCE_SYSTEMS = GOVERNANCE_LEDGERS.map((l) => l.ledger)

// Every section's control state is "which item of a fixed list is
// selected" — this keeps that one line instead of a useState<...>()
// repeated per section with its own (typeof X)[number] annotation.
function useSelectedItem<T>(items: T[]) {
  return useState<T>(items[0])
}

// RadioGroup hands back a plain {label, value: string} item; the list
// constants above carry a narrower `value` union, so every onChange needs
// the same cast back to it. Centralised here instead of inlined per RadioGroup.
function handleRadioSelect<T extends { value: string }>(
  setSelected: Dispatch<SetStateAction<T>>
) {
  return (item: { label: string; value: string }) =>
    setSelected(item as unknown as T)
}

function GovernanceMetricsGrid({
  metrics,
  data,
  loading,
  error,
  keyPrefix,
  timeUnit,
  headerControl,
  tooltipExtraLines,
  tooltipEmptyLabel,
  selectedSystems,
  totalEntitiesMetric,
  children
}: {
  metrics: Metric[]
  data: DataEntry[]
  loading: boolean
  error: Error | null
  keyPrefix: string
  timeUnit: 'year' | 'month' | 'day'
  headerControl?: ReactNode
  tooltipExtraLines?: (point: DataEntry) => string[]
  tooltipEmptyLabel?: (point: DataEntry) => string | null
  selectedSystems?: Set<string>
  // Extra chart after the grid; its tooltip has one line per chain.
  totalEntitiesMetric?: Metric
  // More cards in the same grid, so they flow into the free cells.
  children?: ReactNode
}) {
  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 w-full">
        {!error &&
          metrics.map((metric) => (
            <MetricsCard
              key={`${keyPrefix}-${metric.metric}`}
              metric={metric}
              data={data}
              loading={loading}
              type="governance"
              timeUnit={timeUnit}
              headerControl={headerControl}
              tooltipExtraLines={tooltipExtraLines}
              tooltipEmptyLabel={tooltipEmptyLabel}
              selectedSystems={selectedSystems}
            />
          ))}
        {!error && totalEntitiesMetric && (
          <MetricsCard
            metric={totalEntitiesMetric}
            data={data}
            loading={loading}
            type="governance"
            timeUnit={timeUnit}
            selectedSystems={selectedSystems}
          />
        )}
        {children}
      </div>
      {error && <div className="text-error mt-2">{error.message}</div>}
    </>
  )
}

export function Governance() {
  const [selectedGranularity, setSelectedGranularity] =
    useState<GovernanceGranularity>('yearly')
  const [selectedGithubRole, setSelectedGithubRole] =
    useSelectedItem(GITHUB_ROLE_ITEMS)
  const [selectedCommunityRole, setSelectedCommunityRole] =
    useSelectedItem(COMMUNITY_ROLE_ITEMS)
  const [
    selectedRatificationOverviewMetric,
    setSelectedRatificationOverviewMetric
  ] = useSelectedItem(RATIFICATION_OVERVIEW_METRIC_ITEMS)
  const [selectedApproverScope, setSelectedApproverScope] =
    useSelectedItem(APPROVER_SCOPE_ITEMS)

  const { selectedSystems, handleSelectionChange } =
    usePersistedSystemSelection(SYSTEMS_STORAGE_KEY, DEFAULT_GOVERNANCE_SYSTEMS)

  const [selectedPrStatus, setSelectedPrStatus] =
    useSelectedItem(PR_STATUS_ITEMS)

  const { data, loading, error } = useGovernanceCsv(selectedGranularity)
  const {
    data: proposalData,
    loading: proposalLoading,
    error: proposalError
  } = useGovernanceProposalMetricsCsv()
  const {
    data: githubData,
    loading: githubLoading,
    error: githubError
  } = useGovernanceGithubMetricsCsv(selectedGithubRole.value)
  const {
    data: communityDiscussionData,
    loading: communityDiscussionLoading,
    error: communityDiscussionError
  } = useGovernanceCommunityDiscussionMetricsCsv(selectedCommunityRole.value)
  const {
    data: ratificationOverviewData,
    loading: ratificationOverviewLoading,
    error: ratificationOverviewError
  } = useGovernanceRatificationOverviewMetricsCsv(
    selectedRatificationOverviewMetric.value
  )
  const {
    data: ratificationDecentralisationData,
    loading: ratificationDecentralisationLoading,
    error: ratificationDecentralisationError
  } = useGovernanceRatificationDecentralisationMetricsCsv(
    selectedApproverScope.value,
    selectedPrStatus.value
  )

  const governanceSystems = useMemo((): string[] => {
    const orderedSystems = getOrderedSystemsForLayer(
      'governance',
      data.map((d) => d.ledger)
    )

    return orderedSystems.length > 0
      ? orderedSystems
      : DEFAULT_GOVERNANCE_SYSTEMS
  }, [data])

  // Translates selectedSystems into discussion-source values (e.g. "bitcoin_forum").
  const allowedDiscussionSources = useMemo(() => {
    const sources = new Set<string>()
    for (const platform of selectedSystems) {
      for (const source of getDiscussionSourcesForLedger(platform)) {
        sources.add(source)
      }
    }
    return sources
  }, [selectedSystems])

  return (
    <div className="flex flex-col gap-6">
      <LayerTopCard
        title="Governance Layer"
        description={
          <>
            These graphs represent the off-chain governance decentralisation. It
            models governance as a five-stage lifecycle: Deliberation, Proposal,
            Ratification, Implementation, and Adoption. The results are
            currently based on data collected for Bitcoin, Cardano, and
            Ethereum.
          </>
        }
        methodologyPath={LAYER_CONFIG.governance.methodologyPath}
        imageSrc={LAYER_CONFIG.governance.cardImage}
        githubUrl={LAYER_CONFIG.governance.github}
        beta="beta"
        betaTooltip="Please see methodology page"
      />
      <SystemSelector
        systems={governanceSystems}
        selectedSystems={selectedSystems}
        onSelectionChange={handleSelectionChange}
        label="Platforms"
      />
      <MetricScorecard
        layer="governance"
        title="Governance at a glance"
        info="The latest HHI, Gini and Shannon entropy for each lifecycle stage and chain, with the change since the previous year (green = less concentrated, red = more concentrated). A small year next to a value means that series ends earlier. Each stage uses the role or approver scope currently selected in its section. Click a stage to jump to its charts."
        rowHeader="Platform"
        systems={governanceSystems.filter((chain) =>
          selectedSystems.has(chain)
        )}
        metrics={GOVERNANCE_PROPOSAL_METRICS}
        rows={[
          {
            id: 'community',
            targetId: 'governance-community',
            label: 'Community discussion',
            sublabel: 'Deliberation',
            filters: [{ label: 'Role', value: selectedCommunityRole.label }],
            data: communityDiscussionData,
            loading: communityDiscussionLoading,
            ledgersFor: getDiscussionSourcesForLedger
          },
          {
            id: 'github',
            targetId: 'governance-github',
            label: 'GitHub activity',
            sublabel: 'Stage 1 · Ideation (formal review)',
            filters: [{ label: 'Role', value: selectedGithubRole.label }],
            data: githubData,
            loading: githubLoading
          },
          {
            id: 'proposal',
            targetId: 'governance-proposal',
            label: 'Proposal authorship',
            sublabel: 'Stage 2 · Proposal',
            filters: [{ label: 'Role', value: 'Author' }],
            data: proposalData,
            loading: proposalLoading
          },
          {
            id: 'ratification',
            targetId: 'governance-ratification',
            label: 'Ratification approvals',
            sublabel: 'Stage 3 · Ratification',
            filters: [
              { label: 'Scope', value: selectedApproverScope.label },
              { label: 'Status', value: selectedPrStatus.label }
            ],
            data: ratificationDecentralisationData,
            loading: ratificationDecentralisationLoading
          }
        ]}
      />
      {/* Start - Community Discussion Decentralisation Merics*/}
      <MetricsTopCard
        id="governance-community"
        title={'Community Discussion Decentralisation'}
        description={
          <>
            These charts display four decentralisation metrics (Gini
            coefficient, Nakamoto coefficient, Shannon entropy, and HHI)
            computed annually over the distribution of community discussion
            activity for each blockchain, corresponding to the Community
            Deliberation phase, which runs concurrently with Stages 1-3 of the
            governance lifecycle. Activity refers to the number of posts or
            replies contributed by each participant. Users can toggle between
            participant roles (poster, commenter, or participant, where
            participant includes both posters and commenters).
          </>
        }
        layout="default"
        imageSrc={ORG_DISTRIBUTOR}
        control={
          <RadioGroup
            label="Discussion source role"
            items={COMMUNITY_ROLE_ITEMS}
            selectedItem={selectedCommunityRole}
            onChange={handleRadioSelect(setSelectedCommunityRole)}
          />
        }
      />
      <GovernanceMetricsGrid
        metrics={GOVERNANCE_COMMUNITY_DISCUSSION_METRICS}
        data={communityDiscussionData}
        loading={communityDiscussionLoading}
        error={communityDiscussionError}
        keyPrefix="community"
        totalEntitiesMetric={GOVERNANCE_COMMUNITY_DISCUSSION_TOTAL_ENTITIES}
        timeUnit="year"
        selectedSystems={allowedDiscussionSources}
        tooltipExtraLines={(point) =>
          userActivityTooltipLines(
            point,
            COMMUNITY_ROLE_ACTIVITY_LABELS[selectedCommunityRole.value]
          )
        }
      />
      {/* Ends - Community Discussion Decentralisation Merics*/}
      {/* Start - GitHub Decentralisation Merics*/}
      <MetricsTopCard
        id="governance-github"
        title={'GitHub Activity Decentralisation'}
        description={
          <>
            These charts display four decentralisation metrics (Gini
            coefficient, Nakamoto coefficient, Shannon entropy, and HHI)
            computed annually over the distribution of GitHub activity on the
            improvement proposal repositories, corresponding to Stage 1:
            Ideation (Formal Review) of the governance lifecycle. Activity
            refers to the number of pull requests, reviews, or comments
            contributed by each participant. Users can toggle between
            participant roles (author, reviewer, commenter, or participant,
            where participant includes all three roles).
          </>
        }
        layout="default"
        imageSrc={ORG_DISTRIBUTOR}
        control={
          <RadioGroup
            label="GitHub role"
            items={GITHUB_ROLE_ITEMS}
            selectedItem={selectedGithubRole}
            onChange={handleRadioSelect(setSelectedGithubRole)}
          />
        }
      />
      <GovernanceMetricsGrid
        metrics={GOVERNANCE_GITHUB_METRICS}
        data={githubData}
        loading={githubLoading}
        error={githubError}
        keyPrefix="github"
        totalEntitiesMetric={GOVERNANCE_GITHUB_TOTAL_ENTITIES}
        timeUnit="year"
        selectedSystems={selectedSystems}
        tooltipExtraLines={(point) =>
          userActivityTooltipLines(
            point,
            GITHUB_ROLE_ACTIVITY_LABELS[selectedGithubRole.value]
          )
        }
      />
      {/* Ends - GitHub Decentralisation Merics */
      /* Start - Proposal
      Decentralisation Merics*/}
      <MetricsTopCard
        id="governance-proposal"
        title={'Proposal Authorship Decentralisation'}
        description={
          <>
            These charts display four decentralisation metrics (Gini
            coefficient, Nakamoto coefficient, Shannon entropy, and HHI)
            computed annually over the distribution of weighted proposal
            authorship. A higher Nakamoto coefficient and Shannon entropy
            indicate a more distributed author base, while a higher Gini
            coefficient and HHI indicate greater concentration. Users can toggle
            between chains.
          </>
        }
        layout="default"
        imageSrc={ORG_DISTRIBUTOR}
      />
      <GovernanceMetricsGrid
        metrics={GOVERNANCE_PROPOSAL_METRICS}
        data={proposalData}
        loading={proposalLoading}
        error={proposalError}
        keyPrefix="proposal"
        totalEntitiesMetric={GOVERNANCE_PROPOSAL_TOTAL_ENTITIES}
        timeUnit="year"
        selectedSystems={selectedSystems}
        tooltipExtraLines={proposalTooltipLines}
      >
        {/* Contributor Activity Concentration */}
        {error ? (
          <div className="text-error">{error.message}</div>
        ) : (
          GOVERNANCE_METRICS.map((metric) => (
            <MetricsCard
              key={`concentration-${metric.metric}`}
              metric={metric}
              data={data}
              loading={loading}
              type="governance"
              timeUnit={selectedGranularity === 'yearly' ? 'year' : 'month'}
              selectedSystems={selectedSystems}
              headerControl={
                <BinaryToggle
                  labelA="Yearly"
                  labelB="Half-yearly"
                  value={selectedGranularity}
                  valueA="yearly"
                  valueB="half_yearly"
                  onChange={setSelectedGranularity}
                  ariaLabel="Toggle granularity"
                />
              }
            />
          ))
        )}
      </GovernanceMetricsGrid>
      {/* Ends - Proposal Decentralisation Merics*/}
      {/* Start - Authorship Distribution */}
      <MetricsTopCard
        title={'Authorship Distribution'}
        description={
          <>
            These charts show the weighted contribution of improvement proposal
            authors for each blockchain, corresponding to Stage 2 (Proposal) of
            the governance lifecycle. Each slice represents an author's share of
            total weighted proposals, where one proposal with n co-authors
            contributes 1/n to each author's total. The most prolific authors
            are shown individually, with all remaining authors grouped as
            "Others".
          </>
        }
        layout="default"
        imageSrc={ORG_DISTRIBUTOR}
      />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 w-full">
        {GOVERNANCE_AUTHORSHIP_DOUGHNUTS.map((item) => (
          <DoughnutCard
            key={`authorship-${item.ledger}`}
            type={'governance'}
            title={item.title}
            path={getGovernanceAuthorshipCsvPath(item.ledger)}
            fileName={`authorship_${item.ledger}`}
            githubUrl={LAYER_CONFIG.governance.github}
            description="Distribution of weighted contribution by author."
            showInfo={true}
          />
        ))}
      </div>
      {/* Ends - Authorship Distribution */}
      {/* Start - Ratification Overview Metrics */}
      <MetricsTopCard
        title={'Ratification Overview Metrics'}
        description={
          <>
            This chart displays raw activity volume on the editorial (GitHub)
            track underlying Stage 3 (Ratification) for Ethereum, Bitcoin, and
            Cardano, counted per year: ratification PRs merged, editor
            approvals, and the number of core editors. A ratification PR is any
            merged PR that makes a status transition for a proposal. Users can
            toggle between metrics.
          </>
        }
        layout="default"
        imageSrc={ORG_DISTRIBUTOR}
        control={
          <RadioGroup
            label="Metric"
            items={RATIFICATION_OVERVIEW_METRIC_ITEMS}
            selectedItem={selectedRatificationOverviewMetric}
            onChange={handleRadioSelect(setSelectedRatificationOverviewMetric)}
          />
        }
      />
      <GovernanceMetricsGrid
        metrics={GOVERNANCE_RATIFICATION_OVERVIEW_METRICS.filter(
          (metric) => metric.metric === selectedRatificationOverviewMetric.value
        )}
        data={ratificationOverviewData}
        loading={ratificationOverviewLoading}
        error={ratificationOverviewError}
        keyPrefix="ratification-overview"
        timeUnit="year"
        selectedSystems={selectedSystems}
      />
      {/* Ends - Ratification Overview Metrics */}
      {/* Start - Ratification Approver Concentration */}
      <MetricsTopCard
        id="governance-ratification"
        title={'Ratification Approver Concentration'}
        description={
          <>
            These charts display four decentralisation metrics (Gini
            coefficient, CR1, Shannon entropy, and HHI) computed annually over
            approvals on ratification PRs for Ethereum, Bitcoin and Cardano —
            Stage 3 (Ratification). Activity refers to the number of proposals
            each approver approved in the year. A ratification PR is any merged
            PR that changes a proposal's Status field, either successfully (a
            transition to Final, or to Active for Cardano) or unsuccessfully (a
            transition to Withdrawn for Ethereum, to Rejected or Withdrawn for
            Bitcoin, or to Inactive for Cardano). Core editors are the editors
            on each chain's official list (BIP-2/BIP-3, EIP-1, CIP-0001), who
            hold merge rights and make status changes take effect. Users can
            toggle approver scope (core editors only, or all approvers) and the
            status outcome (all, successful, or unsuccessful).
          </>
        }
        layout="default"
        imageSrc={ORG_DISTRIBUTOR}
        control={
          <>
            <RadioGroup
              label="Approver scope"
              items={APPROVER_SCOPE_ITEMS}
              selectedItem={selectedApproverScope}
              onChange={handleRadioSelect(setSelectedApproverScope)}
            />
            <RadioGroup
              label="PR STATUS TRANSITION TO"
              items={PR_STATUS_ITEMS}
              selectedItem={selectedPrStatus}
              onChange={handleRadioSelect(setSelectedPrStatus)}
            />
          </>
        }
      />
      <GovernanceMetricsGrid
        metrics={GOVERNANCE_RATIFICATION_METRICS}
        data={ratificationDecentralisationData}
        loading={ratificationDecentralisationLoading}
        error={ratificationDecentralisationError}
        keyPrefix="ratification-decentralisation"
        totalEntitiesMetric={GOVERNANCE_RATIFICATION_TOTAL_ENTITIES}
        timeUnit="year"
        selectedSystems={selectedSystems}
        tooltipExtraLines={(point) =>
          ratificationTooltipLines(point, selectedApproverScope.value)
        }
        tooltipEmptyLabel={ratificationEmptyLabel}
      />
      {/* Ends - Ratification Approver Concentration */}
    </div>
  )
}
