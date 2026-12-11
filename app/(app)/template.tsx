// A template (unlike a layout) mounts fresh on every navigation, so each page's sections rise in as it opens.
export default function AppTemplate({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>
}
