import {
  Tabs,
  TabsList,
  TabsPanel,
  TabsTab,
} from '@fairgarden/design/navigation/tabs'

export function TabsBasic() {
  return (
    <Tabs defaultValue="overview">
      <TabsList overflowLabel="More tabs">
        <TabsTab value="overview">Overview</TabsTab>
        <TabsTab value="access">Trails and access</TabsTab>
      </TabsList>
      <TabsPanel value="overview">
        <p>312 acres of wet meadow and oak savanna.</p>
      </TabsPanel>
      <TabsPanel value="access">
        <p>Four marked trails, open dawn to dusk.</p>
      </TabsPanel>
    </Tabs>
  )
}
