import rehypeHighlight, { type Options } from 'rehype-highlight'
import { common } from 'lowlight'
import dockerfile from 'highlight.js/lib/languages/dockerfile'
import http from 'highlight.js/lib/languages/http'
import nginx from 'highlight.js/lib/languages/nginx'
import powershell from 'highlight.js/lib/languages/powershell'

// Respect the language declared in Markdown. Unlabelled snippets, command
// output and diagrams must not be misclassified by automatic detection.
export const codeHighlightPlugin: [typeof rehypeHighlight, Options] = [
  rehypeHighlight,
  {
    languages: { ...common, dockerfile, http, nginx, powershell },
    detect: false,
    plainText: ['text', 'txt', 'plaintext', 'output', 'console-output', 'mermaid', 'math'],
  },
]
