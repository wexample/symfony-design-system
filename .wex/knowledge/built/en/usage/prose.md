A text read at length — an article, a page of documentation — is written in
markdown and drawn by `markdown_ds` inside `.content`: the conversion every
markdown gets, with what the design system adds to it — standard markdown and
GitHub's alerts, nothing of an application's own.

## The text

Paragraphs, `##` for a section — its title large, room before it —, `###` for
a sub-section, `####` and below for a small heading set in the text's face,
lists, links, bold, a table (drawn by `data_table()`), a picture.

A quotation is a plain quote, set apart by the accent's bar:

```markdown
> A quotation set apart, which stops the eye in the middle of the reading.
```

A rule (`---`) is a thin line across the text.

## Asides

GitHub's alerts, drawn as the design system's message — the rest of the first
line its title, what follows its body:

| Markdown | Drawn as |
|---|---|
| `> [!NOTE] Title` | an aside in the tone of information |
| `> [!TIP] Title` | a tip, in the tone of success |
| `> [!IMPORTANT] Title` | what a part comes down to |
| `> [!WARNING] Title` | a point to watch |
| `> [!CAUTION] Title` | a risk, in the tone of error |

```markdown
> [!NOTE] What to keep
> What follows the first line is its body: paragraphs, a list.
```

## An application's own words

What is particular to one application — a kind of aside it alone writes, a
band of its own — is no word of the system's. The application extends the
service (`DesignSystemMarkdownService`), registers its renderer above the
system's in `configureEnvironment()` — returning nothing for what it leaves,
which the system then draws —, and gives its templates a filter of its own.

## The theme

`.content` is the system's own unsaid; a theme reading at length sets its
measure, sizes, room, links, bullets and quotes by tokens (see the layout's
page, *A lead*), the media's skin for one.
