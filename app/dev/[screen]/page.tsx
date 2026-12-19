// Dev-only preview of every screen with fixture data, used to compare against the Figma frames.
// Disabled in production unless ENABLE_PREVIEW=1.
import { notFound } from 'next/navigation'
import { NavBar } from '@/components/NavBar'
import { TabBar } from '@/components/TabBar'
import { HomeView } from '@/components/views/HomeView'
import { ResultsView } from '@/components/views/ResultsView'
import { ProgressView } from '@/components/views/ProgressView'
import { SettingsView } from '@/components/views/SettingsView'
import { ReviewRunner } from '@/components/test/ReviewRunner'
import { SetupForm } from '@/app/(app)/practice/SetupForm'
import { PreviewTest } from './PreviewTest'
import { NOVEL, StudyHome, SubjectNotes, TopicNotes, subjectShelf } from '@/components/study/StudyViews'
import { getNotes, getNovelNotes } from '@/lib/notes'
import { PREVIEW_COUNTS, attemptsFixture, bestFixture, resultsFixture, reviewFixture, testFixture, TODAY } from '../fixtures'
import { lastSevenDays } from '@/lib/streak'
import { AdminShell } from '@/components/admin/AdminShell'
import { AdminOverview, AttemptDetail, StudentDetail } from '@/components/admin/AdminViews'
import { ReminderAdminCard } from '@/components/admin/ReminderAdminCard'
import { adminAttemptFixture, adminStudents } from '../admin-fixtures'

export const dynamic = 'force-dynamic'

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <NavBar name="Rahmah" />
      <main id="main" className="mx-auto w-full max-w-[1040px] px-4 pb-28 pt-6 md:px-10 md:pb-16 md:pt-10">
        {children}
      </main>
      <TabBar />
    </>
  )
}

export default async function Preview({ params }: { params: Promise<{ screen: string }> }) {
  if (process.env.NODE_ENV === 'production' && process.env.ENABLE_PREVIEW !== '1') notFound()
  const { screen } = await params

  switch (screen) {
    case 'home':
      return (
        <Shell>
          <HomeView
            name="Rahmah"
            dateLine="Tuesday, 8 December"
            serverHour={19}
            jambDate="2027-04-15"
            today={TODAY}
            streak={{ current: 6, practisedToday: false }}
            week={lastSevenDays(['2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07'], TODAY)}
            best={bestFixture}
            counts={PREVIEW_COUNTS}
          />
        </Shell>
      )
    case 'setup':
      return (
        <Shell>
          <SetupForm name="Rahmah" initialSubjects={['physics', 'chemistry']} counts={PREVIEW_COUNTS} />
        </Shell>
      )
    case 'test':
      return <PreviewTest fixture={testFixture()} />
    case 'results':
      return (
        <Shell>
          <ResultsView a={resultsFixture} name="Rahmah" personalBest />
        </Shell>
      )
    case 'results-low':
      return (
        <Shell>
          <ResultsView a={{ ...resultsFixture, correct: 13, by_subject: { biology: { total: 10, correct: 4 }, physics: { total: 10, correct: 3 }, chemistry: { total: 10, correct: 2 }, english: { total: 10, correct: 4 } } }} name="Rahmah" personalBest={false} />
        </Shell>
      )
    case 'review':
      return <ReviewRunner attemptId="r1" label="UTME mix" items={await reviewFixture()} correct={31} when="8 Dec" />
    case 'progress':
      return (
        <Shell>
          <ProgressView name="Rahmah" attempts={attemptsFixture} streakState={{ current: 6, best: 9, lastDay: '2026-12-08' }} today={TODAY} month="2026-12" />
        </Shell>
      )
    case 'settings':
      return (
        <Shell>
          <SettingsView email="rahmah@example.com" profile={{ display_name: 'Rahmah', jamb_date: '2027-04-15', dark_mode: false }} reminder={{ enabled: true, time: '19:00' }} stats={{ tests: 12, average: 74, streak: 5, daysToJamb: 117 }} />
        </Shell>
      )
    case 'admin':
      return (
        <AdminShell>
          <AdminOverview students={adminStudents()} today={TODAY} />
        </AdminShell>
      )
    case 'admin-student':
      return (
        <AdminShell>
          <StudentDetail s={adminStudents(30)[1]} today={TODAY} reminder={<ReminderAdminCard id="preview" name="Abdurraheem" reminder={{ enabled: true, time: '19:00', phones: 1 }} />} />
        </AdminShell>
      )
    case 'admin-test': {
      const f = await adminAttemptFixture()
      return (
        <AdminShell>
          <AttemptDetail a={f.a} who={f.who} questions={f.questions.slice(0, 6)} />
        </AdminShell>
      )
    }
    case 'study':
      return (
        <Shell>
          <StudyHome topicCounts={{ mathematics: 21, biology: 16, physics: 25, chemistry: 19, english: 14, computer_studies: 17 }} novelTopics={15} />
        </Shell>
      )
    case 'study-subject':
      return (
        <Shell>
          <SubjectNotes shelf={subjectShelf('physics')} topics={await getNotes('physics')} />
        </Shell>
      )
    case 'study-maths':
    case 'study-english':
    case 'study-computer': {
      const [subject, order] = screen === 'study-maths' ? (['mathematics', 10] as const) : screen === 'study-english' ? (['english', 12] as const) : (['computer_studies', 14] as const)
      const t = await getNotes(subject)
      return (
        <Shell>
          <TopicNotes shelf={subjectShelf(subject)} topic={t[order - 1]} prev={t[order - 2]} next={t[order]} />
        </Shell>
      )
    }
    case 'novel':
    case 'novel-chapter': {
      const t = await getNovelNotes()
      return (
        <Shell>
          {screen === 'novel' ? <SubjectNotes shelf={NOVEL} topics={t} /> : <TopicNotes shelf={NOVEL} topic={t[7]} prev={t[6]} next={t[8]} />}
        </Shell>
      )
    }
    default:
      notFound()
  }

}
