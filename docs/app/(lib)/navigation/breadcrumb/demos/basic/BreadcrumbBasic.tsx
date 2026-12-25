import { Breadcrumb } from '@fairgarden/design/navigation/breadcrumb'

export function BreadcrumbBasic() {
  return (
    <Breadcrumb
      aria-label="Breadcrumb"
      items={[
        { label: 'Home', href: '#home' },
        { label: 'Conservation', href: '#conservation' },
      ]}
      current="Easement monitoring"
      overflowLabel="More levels"
    />
  )
}
