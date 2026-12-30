# Syntax Tree Builder

A web-based syntax tree editor for teaching and learning linguistics.

Developed by **Timur Akishev** (KIMEP University), 2026.

[Open Syntax Tree Builder](https://timurakishev.github.io/syntax-tree-builder-web/) · [Excel worksheet template](examples/worksheet_template.xlsx)

![Syntax Tree Builder interface](assets/screenshot.png)

## Overview

- **Free Mode** lets you build and edit a tree from scratch without a worksheet.
- **Practice/Exam Mode** gives you a separate tree for each sentence or phrase in an Excel worksheet. Use **Duplicate** to try a different analysis of the same exercise while keeping your original tree.

You can use built-in or custom category labels, add branches, attach words and grammatical features, mark coindexation, and add comments. You can also represent phrases with triangles, show head and phrasal movement with arrows and traces, and circle a phrase to indicate pied-piping.

## Getting Started

No installation or account is required.

In **Free Mode**, double-click the `?` at the root and choose a phrase label such as `TP`. Select **Expand tree** to add branches.

In **Practice/Exam Mode**, select **Load Excel worksheet** and choose an `.xlsx` file. Use **Previous**, **Next**, or **Go to** (when available) to switch exercises.

### Preparing a Worksheet

Use the Excel template linked above or enter `Text` in cell A1 of the first sheet. Starting in A2, enter one sentence or phrase per row in column A. You can import up to 200 exercises per worksheet.

## Saving and Exporting

| Option | Free Mode | Practice/Exam Mode |
| --- | --- | --- |
| Automatic browser backup | Unavailable | Available when browser storage is enabled |
| Editable progress file (`.stb.json`) | Unavailable | The worksheet and all your trees |
| Export PNG | Current tree | Current tree |
| Export PDF | Current tree | All started exercises, including duplicates, in worksheet order |

To continue editing later in **Practice/Exam Mode**, open **Progress File** and select **Download progress**. Keep a copy before switching devices or clearing browser data. To resume, select **Open progress** from the same menu and choose your `.stb.json` file.

You can include your full name and student ID in a PDF. PNG and PDF files cannot be reopened for editing in the app.

## Help and Citation

Select **Instructions** for guidance. To cite the application, open **About** and select **Copy APA reference**.

## Development

The application is built with HTML, CSS, and JavaScript and is hosted on GitHub Pages.

## License

Syntax Tree Builder is distributed under the [MIT License](LICENSE).

Copyright © 2026 Timur Akishev.
