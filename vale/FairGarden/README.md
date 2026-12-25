# FairGarden's writing style for Vale

[Vale](https://vale.sh) finds what departs from a style guide. This package has two styles for it:

- **`GPO`**: the rules of the U.S. Government's [GPO Style Manual](https://www.govinfo.gov/gpo-style-manual) of 2016 that a program can check. Each names the rule of the manual it holds, such as 8.46 for the comma before "and".
- **`FairGarden`**: what the design system adds: its [Voice](https://design.fairgarden.org/system/voice), and where it differs from the manual.

What the rules ask for, in words, is on [Writing style](https://design.fairgarden.org/system/writing).

## Install

Install Vale 3.33 or later and `@fairgarden/design`, and write a `.vale.ini` at the root of the repository:

```ini
StylesPath = .vale
Packages = node_modules/@fairgarden/design/vale/FairGarden
```

Then run `vale sync` once, and again when the package is updated. Keep `.vale` out of Git. `vale docs` checks the Markdown, the MDX, and the English Fluent messages in a folder.

The package's own `.vale.ini` says which rules are on. Yours is read after it, so these lines at its end turn a rule off:

```ini
[*.{md,mdx}]
GPO.Percent = NO
```

## Type with plain keys

Pages in Markdown are typed with the keys of a keyboard: `"`, `'`, `3-5`, `--`, `...`, `4 x 4`, and a plain space before a unit. `remark-punctuation.mjs`, beside this folder, turns them into what the manual prints while a page is built:

```js
import remarkPunctuation from '@fairgarden/design/vale/remark-punctuation.mjs'
```

It is a remark plug-in with no settings, and `punctuate` from the same file does it to one string. Never run it over somebody else's words.

- **It turns** the text and the headings of a page, the alt text and the title of a picture or a link, the `title`, `description`, and `alt` of a component, and the title and description in the page's `metadata`. A heading keeps the address that its typed words give it.
- **It leaves** code, `<kbd>`, `<samp>`, and `<var>`, web and email addresses, and everything else in the braces and attributes of a component.
- **It leaves what it can't tell**: a hyphen between two measures in different units, such as `2 weeks - 1 month`, stays a hyphen, and `UnsureDashes` finds it. Type `--` for a break and `–` with no spaces for a range.
- **A backslash keeps a key as it is**: `3\-5`, `\"`.

A plug-in such as `remark-smartypants` or `remark-typography` won't do in its place: `"3 of 8"` gets the mark for inches, and a quotation that begins with code or bold text gets a mark that faces the wrong way.

The checks agree with it. What the plug-in puts right is off for Markdown, and `StraightMarks` and `PlainSpaces` ask for the plain keys. Nothing turns the marks of a message in Fluent, so there `CurlyMarks`, `UnitSpaces`, `FairGarden.Ellipsis`, `ValueDashes`, `RangeDashes`, `UnitRanges`, `Dashes`, `Signs`, `SignCharacters`, `ChemicalFormulas`, and `NestedMarkSpaces` are on, and those two are off. If your pages are built without the plug-in, turn them round for `[*.{md,mdx}]` too.

## What is checked

Of each chapter's numbered rules, how many a check holds. The others are listed under what is left to a reader.

| Chapter | Checked | By |
| --- | --- | --- |
| 3 and 4. Capitalization | 42 of 60 | `Acts`, `AfterColon`, `ArticlesInNames`, `Bearings`, `Bodies`, `Calendar`, `CelestialBodies`, `CityOf`, `Closings`, `CommonTerms`, `Derivatives`, `EarthNames`, `Events`, `GeographicNames`, `Government`, `Headings`, `HeadingWords`, `Highways`, `Holidays`, `KnownNames`, `Members`, `PaperNames`, `PersonTitles`, `PluralNames`, `ProperNames`, `QuotedFragments`, `Regions`, `Resolutions`, `Seasons`, `SecondPerson`, `Sequence`, `SpeciesNames`, `TitleCase`, `Waterworks` |
| 5. Spelling | 23 of 26 | `Accents`, `Articles`, `Endings`, `Misspellings`, `Peoples`, `PlaceNames`, `PluralCompounds`, `Plurals`, `Spelling` |
| 6 and 7. Compounds | 44 of 52 | `Adverbs`, `CivilTitles`, `ColorTerms`, `Comparatives`, `CompassPoints`, `Compounds`, `FigurativePossessives`, `ForeignPhrases`, `Indefinites`, `LetterModifiers`, `Modifiers`, `OpenCompounds`, `Predicates`, `Prefixes`, `ScientificTerms`, `SetPhrases`, `SolidCompounds`, `Suffixes`, `Suspended`, `UnitModifiers` |
| 8. Punctuation | 92 of 153 | `AcronymPlurals`, `AdjacentNumbers`, `Amendments`, `ColonAfterClause`, `CommonPossessives`, `CompoundPossessives`, `CompoundSentence`, `Contractions`, `Dashes`, `DashMarks`, `DescriptivePlurals`, `DirectAddress`, `DoubtMarks`, `EndMarks`, `Footnotes`, `FootnoteSeries`, `Gerunds`, `IndirectQuestions`, `Interjections`, `IntroductoryComma`, `Legends`, `NameCommas`, `NameNumerals`, `NestedMarkSpaces`, `NestedQuotes`, `OmittedCommas`, `OuterQuotes`, `Parentheses`, `PlaceCommas`, `PlaceSeries`, `Possessives`, `Pronouns`, `QuoteComma`, `QuotedMarks`, `Quotes`, `RangeDashes`, `Ranges`, `Salutation`, `ScriptureCitations`, `SerialComma`, `SeriesMarks`, `SinglePunctuation`, `SoCalled`, `TagQuestions`, `TimePossessives`, `UnitRanges`, `WordPlurals`, `YesAndNo` |
| 9. Abbreviations | 51 of 64 | `AbbreviationPoints`, `Abbreviations`, `AcronymWords`, `AddressForms`, `AgencyPoints`, `Ampersands`, `ComputerAbbreviations`, `Coordinates`, `Countries`, `Degrees`, `FederalUnits`, `Honorifics`, `Initials`, `LandDescriptions`, `LegislativeCitations`, `Legislators`, `Months`, `PartAbbreviations`, `PublicationParts`, `SectionLetters`, `States`, `Streets`, `TimeZones`, `Units`, `UnitSymbols` |
| 10. Signs | 5 of 18 | `Percent`, `PercentSeries`, `SignCharacters`, `Signs`, `SymbolRange`, `Temperature` |
| 11. Italic | 8 of 16 | `EmphasisNotes`, `SpeciesNames` |
| 12. Numerals | 23 of 29 | `ChemicalFormulas`, `Dates`, `Decades`, `Decimals`, `Fractions`, `IndefiniteNumbers`, `Magnitudes`, `Measures`, `Money`, `NumberWords`, `NumberedStreets`, `Numbers`, `Ordinals`, `RelatedNumbers`, `RepeatedNumber`, `RomanNumerals`, `SentenceStart`, `SerialNumbers`, `Thousands`, `Time`, `TwoNumbers` |
| 13 and 15. Tables and footnotes | 20 of 154 | `FootnoteSeries`, `Footnotes`, `IndexNames`, `TableAbbreviations`, `TableAmounts`, `TableMonths`, `TableNumbers`, `TableRanges`, `TableUnits` |

`Words` adds words the manual's own text settles by use. The spelling and compound lists of chapters 5 and 7 are checked word by word. A word that is right in one sense and wrong in another, such as "any one" and "anyone", is left out.

`FairGarden` has the rules of [Voice](https://design.fairgarden.org/system/voice) and what we add to the manual:

| About | By |
| --- | --- |
| Words | `Alt`, `Brand`, `Idioms`, `Latin`, `Missing`, `People`, `PlainWords` |
| Buttons, links, and directions | `Actions`, `Directions`, `Gestures`, `Links` |
| Messages | `Capitals`, `Confirm`, `Empty`, `Errors`, `Pressure`, `Status`, `Waiting` |
| Marks | `CurlyMarks`, `DateDashes`, `Ellipsis`, `PlainSpaces`, `StraightMarks`, `UnitSpaces`, `UnsureDashes`, `ValueDashes` |

## What is left to a reader

- **The sense of a sentence.** Whether a comma is needed to make it clear, whether two adjectives belong together, and whether a word is meant as a name (3.7, 3.8, 3.28, 6.16, 6.22, 6.28).
- **What the writer has to look up.** The right form of a foreign name, of a transliterated word, or of an organization's own title (3.14 to 3.17, 3.43, 5.21, 5.25, 5.26, 9.24).
- **The Government's own papers.** How land is described beyond its points and halves, how statutes are laid out, and testimony (9.22, 9.39, 12.17).
- **The printer's work.** Chapters 1 and 2, most of 13 to 16, and what is said about type, spacing, and small capitals. The design system's components do that.

## Where a check is off

Three rules of the manual are written and tested but turned off, because the design system decided differently: `GPO.Ellipsis`, `GPO.Combinations`, and `GPO.OrdinalForms`. So are `GPO.LatinAbbreviations`, where `FairGarden.Latin` writes the words out, and `GPO.Italic`. In messages, `GPO.Numbers` and `GPO.SentenceStart` are off too, as a count on a screen is a figure. To follow the manual to the letter, turn them on in the same way: `GPO.OrdinalForms = YES`.

## Change a rule

Each file under `styles/` is one rule, with its own `tests`: text it finds, and text it leaves alone. In the design system's repository, `pnpm test:style` runs them all. Text may be wrapped anywhere, so write `\s` where a pattern has a space, and `\A` for the start of a sentence, not `^`.
