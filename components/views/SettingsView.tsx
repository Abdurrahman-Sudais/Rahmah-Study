import { Card } from '@/components/ui/Card'
import { Icon } from '@/components/ui/Icon'
import { DarkModeRow, JambDateForm, NameForm, ResetProgress } from '@/app/(app)/settings/SettingsClient'
import { signOut } from '@/app/(app)/settings/actions'
import { buttonClass } from '@/components/ui/Button'
import { ReminderSettingsCard } from '@/components/reminders/ReminderSettings'
import { NeedsInternet } from '@/components/Offline'
import type { ReminderSettings } from '@/lib/reminders'

/** 07 Settings (no Figma frame yet — designed from the system). */
export function SettingsView({
  email,
  profile,
  reminder,
}: {
  email: string | null
  profile: { display_name: string; jamb_date: string | null; dark_mode: boolean }
  /** null while reminders aren't set up on the server: the card is hidden. */
  reminder: ReminderSettings | null
}) {
  return (
    <div className="mx-auto flex max-w-[640px] flex-col gap-5">
      <h1 className="text-h1">Settings</h1>

      <Card className="flex flex-col gap-4">
        <div className="flex items-center gap-4">
        <span className="grid size-12 place-items-center rounded-full border-[1.5px] border-rose bg-rose-tint text-h3" aria-hidden="true">
          {profile.display_name.slice(0, 1)}
        </span>
        <div className="flex min-w-0 flex-col">
          <span className="text-h3">{profile.display_name}</span>
          <span className="text-small text-muted break-words [overflow-wrap:anywhere]">{email ? `Signed in as ${email}` : 'Signed in with an email link'}</span>
        </div>
        </div>
        <NeedsInternet>
          <NameForm initial={profile.display_name} />
        </NeedsInternet>
      </Card>

      <Card className="flex flex-col gap-3" aria-labelledby="jamb-title">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-md bg-mint text-primary" aria-hidden="true">
            <Icon name="calendar" />
          </span>
          <h2 id="jamb-title" className="text-h3">
            JAMB exam date
          </h2>
        </div>
        <NeedsInternet>
          <JambDateForm initial={profile.jamb_date} />
        </NeedsInternet>
      </Card>

      {reminder && (
        <NeedsInternet>
          <ReminderSettingsCard initial={reminder} />
        </NeedsInternet>
      )}

      <Card className="flex items-center gap-3" aria-labelledby="dark-title">
        <span className="grid size-10 shrink-0 place-items-center rounded-md bg-mint text-primary" aria-hidden="true">
          <Icon name="moon" />
        </span>
        <DarkModeRow initial={profile.dark_mode} />
      </Card>

      <Card className="flex flex-col gap-3" aria-labelledby="reset-title">
        <h2 id="reset-title" className="text-h3">
          Reset progress
        </h2>
        <p className="text-small text-muted">Deletes your test history, scores and streak on every device. Your exam date and settings stay. This can’t be undone.</p>
        <NeedsInternet className="self-start">
          <ResetProgress name={profile.display_name} />
        </NeedsInternet>
      </Card>

      <NeedsInternet>
        <form action={signOut}>
          <button type="submit" className={buttonClass('ghost', 'md', 'w-full')}>
            <Icon name="log-out" size={18} /> Sign out
          </button>
        </form>
      </NeedsInternet>
    </div>
  )
}
