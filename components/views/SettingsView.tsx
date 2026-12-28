import type { ReactNode } from 'react'
import { Icon } from '@/components/ui/Icon'
import { mySubjects } from '@/lib/types'
import { DarkModeRow, ExpandRow, LeaderboardRow, JambDateForm, NameForm, PaletteRow, ResetProgress, SubjectsForm, TargetForm } from '@/app/(app)/settings/SettingsClient'
import { AvatarPicker } from '@/app/(app)/settings/AvatarPicker'
import { signOut } from '@/app/(app)/settings/actions'
import { ReminderSettingsCard } from '@/components/reminders/ReminderSettings'
import { NeedsInternet } from '@/components/Offline'
import type { ReminderSettings } from '@/lib/reminders'

export interface SettingsStats {
  tests: number
  average: number | null
  streak: number
  daysToJamb: number | null
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2" aria-label={title}>
      <h2 className="px-1 text-label text-muted">{title}</h2>
      <div className="divide-y divide-border overflow-hidden rounded-md border border-border bg-surface">{children}</div>
    </section>
  )
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-md bg-subtle px-2 py-3">
      <span className="text-h3 tabular-nums">{value}</span>
      <span className="text-small text-muted">{label}</span>
    </div>
  )
}

function formatDate(key: string | null) {
  if (!key) return 'Not set'
  return new Date(`${key}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
}

/** 07 Profile and settings: who she is at the top, then short grouped rows that open to edit. */
export function SettingsView({
  email,
  profile,
  reminder,
  stats,
}: {
  email: string | null
  profile: { display_name: string; jamb_date: string | null; dark_mode: boolean; avatar_url?: string | null; on_leaderboard?: boolean; subjects?: string[] | null; target_score?: number | null; target_course?: string | null }
  /** null while reminders aren't set up on the server: the row is hidden. */
  reminder: ReminderSettings | null
  stats: SettingsStats
}) {
  const days = stats.daysToJamb
  return (
    <div className="mx-auto flex max-w-[640px] flex-col gap-6">
      <h1 className="sr-only">Profile and settings</h1>

      <section className="flex flex-col items-center gap-4 rounded-md border border-border bg-surface px-5 pt-6 pb-5 text-center">
        <AvatarPicker name={profile.display_name} url={profile.avatar_url ?? null} />
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-h2 break-words">{profile.display_name}</p>
          {email && <p className="text-small text-muted break-words [overflow-wrap:anywhere]">{email}</p>}
          {days !== null && days >= 0 && (
            <p className="text-small font-semibold text-primary">{days === 0 ? 'JAMB is today. You’ve got this!' : `${days} day${days === 1 ? '' : 's'} to JAMB`}</p>
          )}
        </div>
        <div className="flex w-full gap-2">
          <Stat value={String(stats.tests)} label={stats.tests === 1 ? 'test' : 'tests'} />
          <Stat value={stats.average === null ? '-' : `${stats.average}%`} label="average" />
          <Stat value={String(stats.streak)} label="day streak" />
        </div>
      </section>

      <Group title="Profile">
        <NeedsInternet>
          <ExpandRow id="name" label="Name" value={profile.display_name}>
            <NameForm initial={profile.display_name} />
          </ExpandRow>
        </NeedsInternet>
        <NeedsInternet>
          <ExpandRow id="jamb" label="JAMB date" value={formatDate(profile.jamb_date)}>
            <JambDateForm initial={profile.jamb_date} />
          </ExpandRow>
        </NeedsInternet>
        <NeedsInternet>
          <ExpandRow id="subjects" label="My subjects" value={`${mySubjects(profile.subjects).length} subjects`}>
            <SubjectsForm initial={mySubjects(profile.subjects)} />
          </ExpandRow>
        </NeedsInternet>
        <NeedsInternet>
          <ExpandRow id="target" label="Target" value={profile.target_score ? `${profile.target_score}${profile.target_course ? `, ${profile.target_course}` : ''}` : 'Not set'}>
            <TargetForm score={profile.target_score ?? null} course={profile.target_course ?? null} />
          </ExpandRow>
        </NeedsInternet>
      </Group>

      <Group title="Study">
        {reminder && (
          <NeedsInternet>
            <ReminderSettingsCard initial={reminder} bare />
          </NeedsInternet>
        )}
        <div className="flex min-h-14 items-center gap-3 px-4 py-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-md bg-mint text-primary" aria-hidden="true">
            <Icon name="moon" />
          </span>
          <DarkModeRow initial={profile.dark_mode} />
        </div>
        <div className="flex min-h-14 items-start gap-3 px-4 py-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-md bg-mint text-primary" aria-hidden="true">
            <Icon name="sparkles" />
          </span>
          <PaletteRow />
        </div>
        <NeedsInternet>
          <div className="flex min-h-14 items-center gap-3 px-4 py-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-md bg-mint text-primary" aria-hidden="true">
              <Icon name="trophy" />
            </span>
            <LeaderboardRow initial={profile.on_leaderboard ?? true} />
          </div>
        </NeedsInternet>
      </Group>

      <Group title="Account">
        <NeedsInternet>
          <form action={signOut}>
            <button type="submit" className="flex min-h-14 w-full items-center gap-3 px-4 text-left text-body font-semibold transition-colors hover:bg-subtle">
              <Icon name="log-out" size={18} /> Sign out
            </button>
          </form>
        </NeedsInternet>
        <NeedsInternet>
          <ResetProgress name={profile.display_name} />
        </NeedsInternet>
      </Group>
    </div>
  )
}
