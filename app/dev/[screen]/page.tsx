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
import { diagramReviewFixture, diagramTestFixture, PREVIEW_COUNTS, attemptsFixture, bestFixture, resultsFixture, reviewFixture, testFixture, mockTestFixture, passageTestFixture, mathTestFixture, mathReviewFixture, TODAY } from '../fixtures'
import { SharePreview } from './SharePreview'
import { lastSevenDays } from '@/lib/streak'
import { AdminShell } from '@/components/admin/AdminShell'
import { AdminOverview, AttemptDetail, StudentDetail } from '@/components/admin/AdminViews'
import { ReminderAdminCard } from '@/components/admin/ReminderAdminCard'
import { adminAttemptFixture, adminStudents } from '../admin-fixtures'
import { CompeteView } from '@/components/views/CompeteView'
import { MockCard } from '@/components/test/MockCard'
import type { ChallengeRow, Player } from '@/lib/compete-data'
import { isSubject } from '@/lib/types'

const LONG = 'Oluwadamilareoluwaseun Adebayo-Ogunleye'
const P = (id: string, name: string): Player => ({ id, name, avatarUrl: null, visible: true, subjects: ['english', 'mathematics', 'physics', 'chemistry', 'biology'] })
const previewPlayers = new Map<string, Player>([
  ['me', P('me', 'Rahmah')],
  ['a', P('a', LONG)],
  ['b', P('b', 'Abdurraheem')],
  ['c', P('c', 'Chidinmaobiageliugochukwu')],
])
const ch = (id: string, challenger: string, opponent: string, status: ChallengeRow['status'], c: number | null, o: number | null): ChallengeRow => ({
  id, challenger, opponent, subject: 'physics', question_ids: [], status, c_started_at: null, c_answers: null, c_score: c, c_time_s: 40,
  o_started_at: null, o_answers: null, o_score: o, o_time_s: 50, created_at: new Date().toISOString(), finished_at: null,
})

export const dynamic = 'force-dynamic'

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <NavBar name="Rahmah" waiting={2} />
      <main id="main" className="mx-auto w-full max-w-[1040px] px-4 pb-28 pt-6 md:px-10 md:pb-16 md:pt-10">
        {children}
      </main>
      <TabBar waiting={2} />
    </>
  )
}

export default async function Preview({ params }: { params: Promise<{ screen: string }> }) {
  if (process.env.NODE_ENV === 'production' && process.env.ENABLE_PREVIEW !== '1') notFound()
  const { screen } = await params
  // Any topic's notes: /dev/note-economics-4
  const note = /^note-([a-z_]+)-(\d+)$/.exec(screen)
  if (note && isSubject(note[1])) {
    const t = await getNotes(note[1])
    const n = Number(note[2])
    if (t[n - 1]) return <Shell><TopicNotes shelf={subjectShelf(note[1])} topic={t[n - 1]} prev={t[n - 2]} next={t[n]} /></Shell>
  }
  // /dev/test-diagram-0 … -7: the test screen on a question with a picture. /dev/review-diagram: answers shown.
  if (screen.startsWith('test-diagram-')) return <PreviewTest fixture={diagramTestFixture(Number(screen.slice(13)) || 0)} />
  if (screen === 'review-diagram') return <ReviewRunner attemptId="r1" label="Diagram questions" items={await diagramReviewFixture()} correct={4} when="8 Dec" />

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
    case 'home-plus':
    case 'home-target':
      return (
        <Shell>
          <HomeView
            name="Rahmah"
            dateLine="Tuesday, 8 December"
            serverHour={19}
            jambDate="2027-04-15"
            today={TODAY}
            streak={{ current: 6, practisedToday: true }}
            week={lastSevenDays(['2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07', TODAY], TODAY)}
            best={bestFixture}
            counts={PREVIEW_COUNTS}
            target={
              screen === 'home-plus'
                ? { progress: { target: 280, best: 243, latest: 231, toGo: 37, focus: { subject: 'physics', score: 48 } }, course: 'Medicine and Surgery' }
                : { progress: null, course: null }
            }
            mistakes={screen === 'home-plus' ? 46 : 0}
            weakTopic={screen === 'home-plus' ? { subject: 'chemistry', order: 6, title: 'Chemical Equilibrium', answered: 12, correct: 4, percent: 33 } : null}
          />
        </Shell>
      )
    case 'test-passage':
      return <PreviewTest fixture={passageTestFixture()} />
    case 'review-math':
      return <ReviewRunner attemptId="r1" label="Maths and physics" items={await mathReviewFixture()} correct={0} when="8 Dec" />
    case 'test-math':
      return <PreviewTest fixture={mathTestFixture()} />
    case 'test-cloze':
      return <PreviewTest fixture={passageTestFixture(true)} />
    case 'share-card':
      return <SharePreview />
    case 'setup':
      return (
        <Shell>
          <SetupForm name="Rahmah" initialSubjects={['physics', 'chemistry']} utme={['english', 'economics', 'government', 'literature']} counts={PREVIEW_COUNTS} />
        </Shell>
      )
    case 'mock':
      return (
        <Shell>
          <MockCard counts={PREVIEW_COUNTS} initial={['physics', 'chemistry', 'biology']} />
        </Shell>
      )
    case 'test':
      return <PreviewTest fixture={testFixture()} />
    case 'test-mock':
      return <PreviewTest fixture={mockTestFixture()} />
    case 'test-calc':
      return <PreviewTest fixture={mockTestFixture()} calculator />
    case 'results':
      return (
        <Shell>
          <ResultsView a={resultsFixture} name="Rahmah" personalBest topics={[{ subject: 'physics', order: 4, title: 'Work, Energy and Power', answered: 4, correct: 1, percent: 25 }]} />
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
    case 'compete':
      return (
        <Shell>
          <CompeteView
            period="week"
            uid="me"
            players={previewPlayers}
            board={[
              { id: 'a', name: LONG, avatarUrl: null, xp: 1240, wins: 12, rank: 1 },
              { id: 'me', name: 'Rahmah', avatarUrl: null, xp: 980, wins: 3, rank: 2 },
              { id: 'c', name: 'Chidinmaobiageliugochukwu', avatarUrl: null, xp: 980, wins: 1, rank: 2 },
              { id: 'b', name: 'Abdurraheem', avatarUrl: null, xp: 15, wins: 0, rank: 4 },
            ]}
            champions={new Set(['a'])}
            challenges={[{ ...ch('5', 'b', 'me', 'opponent', 3, null), subject: 'mix', question_ids: ['phy-1', 'eng-2', 'chem-3', 'phy-4', 'eng-5'] }, ch('1', 'a', 'me', 'opponent', 4, null), ch('2', 'me', 'c', 'opponent', 3, null), ch('3', 'me', 'a', 'done', 5, 2), ch('4', 'b', 'me', 'done', 4, 1)]}
          />
        </Shell>
      )
    case 'settings-long':
      return (
        <Shell>
          <SettingsView email="oluwadamilareoluwaseun.adebayo-ogunleye@example.com" profile={{ display_name: LONG, jamb_date: '2027-04-15', dark_mode: false }} reminder={{ enabled: true, time: '19:00' }} stats={{ tests: 12, average: 74, streak: 5, daysToJamb: 117 }} />
        </Shell>
      )
    case 'settings':
      return (
        <Shell>
          <SettingsView email="rahmah@example.com" profile={{ display_name: 'Rahmah', jamb_date: '2027-04-15', dark_mode: false, target_score: 280, target_course: 'Medicine and Surgery' }} reminder={{ enabled: true, time: '19:00' }} stats={{ tests: 12, average: 74, streak: 5, daysToJamb: 117 }} />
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
          <StudyHome topicCounts={{ mathematics: 21, biology: 16, physics: 25, chemistry: 19, english: 14, computer_studies: 17, economics: 0, government: 0, literature: 0, commerce: 0, accounting: 0, geography: 0, crs: 0, irs: 0, civic_education: 0 }} novelTopics={15} />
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
