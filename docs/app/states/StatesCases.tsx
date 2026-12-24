'use client'

import * as React from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { Toggle } from '@fairgarden/design/actions/toggle'
import { ToggleGroup } from '@fairgarden/design/actions/toggle-group'
import { Checkbox } from '@fairgarden/design/forms/checkbox'
import { Radio } from '@fairgarden/design/forms/radio'
import { RadioGroup } from '@fairgarden/design/forms/radio-group'
import { Switch } from '@fairgarden/design/forms/switch'
import { Tabs, TabsList, TabsPanel, TabsTab } from '@fairgarden/design/navigation/tabs'
import { Tree, TreeItem } from '@fairgarden/design/navigation/tree'
import { FoldCases } from './FoldCases'
import { SourceCases } from './SourceCases'
import styles from './states.module.css'

/** A link inside a control's label: "I agree to the terms". */
const terms = (
  <>
    I agree to <a href="#terms">the terms</a>
  </>
)

export function StatesCases() {
  const [theme, setTheme] = React.useState('light')
  const [span, setSpan] = React.useState('week')
  const [size, setSize] = React.useState<string[]>(['small'])
  const [expanded, setExpanded] = React.useState<readonly string[]>(['records'])

  return (
    <main className={styles.cases}>
      {/* One is always on: the app takes no empty value. */}
      <ToggleGroup
        variant="segmented"
        label="Theme"
        value={[theme]}
        onValueChange={(next) => {
          if (next[0] != null) setTheme(next[0])
        }}
      >
        <Toggle value="light">Light</Toggle>
        <Toggle value="dark">Dark</Toggle>
      </ToggleGroup>
      {/* One or none, which the group says. */}
      <ToggleGroup variant="segmented" label="Size" clearable value={size} onValueChange={setSize}>
        <Toggle value="small">Small</Toggle>
        <Toggle value="large">Large</Toggle>
      </ToggleGroup>
      {/* Icons alone, each on or off. */}
      <ToggleGroup variant="segmented" label="Style" multiple>
        <Toggle value="zoom" iconOnly icon="zoom_in" pressedIcon="zoom_out">
          Zoom
        </Toggle>
        <Toggle value="play" iconOnly icon="play_arrow" pressedIcon="pause">
          Play
        </Toggle>
      </ToggleGroup>

      <Checkbox>{terms}</Checkbox>
      <RadioGroup aria-label="Plan">
        <Radio value="terms">{terms}</Radio>
      </RadioGroup>
      <Switch stateLabels={{ on: 'On', off: 'Off' }}>{terms}</Switch>

      {/* A tree that only opens and leads elsewhere: nothing in it is ever picked. */}
      <Tree label="Contents" expanded={expanded} onExpandedChange={setExpanded}>
        <TreeItem id="records" label="Records">
          <TreeItem id="minutes" label="Minutes" href="#minutes" />
          <TreeItem id="budget" label="Budget" />
        </TreeItem>
        <TreeItem id="handbook" label="Handbook" href="#handbook" />
      </Tree>
      {/* Runs a moment later, so focus can be put in the folder first. */}
      <Button onClick={() => window.setTimeout(() => setExpanded([]), 600)}>Close Records Soon</Button>
      {/* A folder in a folder, with a control at its row's end: a press on it closes the folder, as one on the row does. */}
      <Tree label="Archive" defaultExpanded={['years', 'last-year']}>
        <TreeItem id="years" label="Years">
          <TreeItem id="last-year" label="Last Year" end={<button type="button">Fold</button>}>
            <TreeItem id="agenda" label="Agenda" />
          </TreeItem>
        </TreeItem>
      </Tree>

      <Tabs>
        <TabsList overflowLabel="More tabs">
          <TabsTab value="map">Map</TabsTab>
          <TabsTab value="notes">Notes</TabsTab>
        </TabsList>
        <TabsPanel value="map">The map.</TabsPanel>
        <TabsPanel value="notes">The notes.</TabsPanel>
      </Tabs>
      {/* Tabs with no panels: the app draws what is picked. */}
      <Tabs value={span} onValueChange={(next) => setSpan(String(next))}>
        <TabsList overflowLabel="More spans">
          <TabsTab value="week">Week</TabsTab>
          <TabsTab value="month">Month</TabsTab>
        </TabsList>
      </Tabs>
      <p>{`One ${span} at a time.`}</p>

      <SourceCases />
      <FoldCases />
    </main>
  )
}
