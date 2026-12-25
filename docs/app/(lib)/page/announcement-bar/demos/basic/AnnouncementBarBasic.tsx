import { AnnouncementBar } from '@fairgarden/design/page/announcement-bar'

export function AnnouncementBarBasic() {
  return (
    <AnnouncementBar
      aria-label="Announcement"
      link={{ href: '#hours', label: 'See Hours' }}
    >
      The visitor center is closed December 24–26.
    </AnnouncementBar>
  )
}
